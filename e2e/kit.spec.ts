import { expect, test } from '@playwright/test'
import { execPath } from 'node:process'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs'
import { resolve, join, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { spawn, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { unzipSync, strFromU8 } from 'fflate'

test('the offline installer makes a unique ZIP, boots on Pages and protects the original squad', async ({
  page,
  request,
}, info) => {
  test.setTimeout(105000)
  page.setDefaultTimeout(12500)
  const temp = mkdtempSync(join(tmpdir(), 'riot-pack-')),
    site = join(temp, 'upload'),
    db = join(temp, 'persist')
  const cli = resolve('node_modules/wrangler/bin/wrangler.js')
  let dev: ChildProcess | undefined
  const stop = async () => {
    if (dev && dev.exitCode === null && dev.signalCode === null) {
      const exited = once(dev, 'exit')
      dev.kill('SIGTERM')
      await exited
    }
  }
  const makeServer = async (binding: boolean) => {
    await stop()
    const net = createServer()
    net.listen(0, '127.0.0.1')
    await once(net, 'listening')
    const address = net.address()
    if (!address || typeof address === 'string') throw Error('No port')
    await new Promise<void>((resolve) => net.close(() => resolve()))
    const root = 'http://127.0.0.1:' + address.port
    dev = spawn(
      execPath,
      [
        cli,
        'pages',
        'dev',
        site,
        '--ip',
        '127.0.0.1',
        '--port',
        String(address.port),
        '--inspector-port',
        '0',
        '--compatibility-date',
        '2026-05-15',
        '--persist-to',
        db,
        ...(binding ? ['--d1', 'DB'] : []),
      ],
      {
        cwd: temp,
        env: {
          ...process.env,
          WRANGLER_SEND_METRICS: 'false',
          CLOUDFLARE_API_TOKEN: '',
          CLOUDFLARE_API_KEY: '',
        },
        stdio: 'ignore',
      },
    )
    await expect
      .poll(
        async () => {
          if (dev?.exitCode != null || dev?.signalCode) {
            throw Error(
              'Local Pages stopped before serving the installer (' +
                (dev.exitCode ?? dev.signalCode) +
                ')',
            )
          }
          // Give a cold CI runner time to start workerd. Bound each attempt
          // so one stalled connection never consumes the whole readiness check.
          const reply = await fetch(root, { signal: AbortSignal.timeout(2500) }).catch(() => null)
          await reply?.body?.cancel()
          return reply?.ok ?? false
        },
        { timeout: 30000, message: 'Waiting for the local Pages installer to serve its first page' },
      )
      .toBe(true)
    return root
  }
  try {
    const outgoing: string[] = [],
      failures: string[] = []
    page.on('request', (r) => {
      if (r.url().startsWith('http')) outgoing.push(r.url())
    })
    page.on('pageerror', (e) => failures.push(e.message.slice(0, 100)))
    await page.goto(pathToFileURL(resolve('build/installer/cloudflare.html')).href)
    const code = await page.getByLabel('Your private setup code').inputValue()
    expect(code.length).toBe(29)
    await page.getByRole('button', { name: 'Show code' }).click()
    const revealed = page.getByLabel('Your private setup code')
    await expect(revealed).toHaveValue(code)
    expect(
      await revealed.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
      ),
    ).toBe(true)
    await page.getByRole('button', { name: 'Hide code' }).click()
    const digest = createHash('sha256').update(code).digest('base64')
    const fits = async () =>
      expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
    await fits()
    const saving = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download my app' }).click()
    const file = await saving
    expect(file.suggestedFilename()).toMatch(/^Padel-Riot-[a-f0-9]{6}\.zip$/)
    await expect(page.getByText('Tick this to see the upload steps.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Show upload steps' })).toBeDisabled()
    await page.getByRole('checkbox').check()
    const downloaded = await file.path()
    expect(downloaded).toBeTruthy()
    const files = unzipSync(readFileSync(downloaded!))
    for (const [path, bytes] of Object.entries(files)) {
      if (path.includes('..') || path.startsWith('/') || path.includes('\\'))
        throw Error('Invalid archive path')
      const dest = join(site, path)
      mkdirSync(dirname(dest), { recursive: true })
      writeFileSync(dest, bytes)
      const body = Buffer.from(bytes)
      expect(body.includes(code)).toBe(false)
      expect(body.includes(digest)).toBe(path === '_worker.js')
    }
    expect(strFromU8(files['_worker.js']).includes('DIGEST_PLACEHOLDER')).toBe(false)
    expect(strFromU8(files['index.html'])).toContain(
      'data-riot-upload="' + file.suggestedFilename() + '"',
    )
    for (const name of ['Show upload steps', 'I’ve uploaded the ZIP', 'I’ve connected the database']) {
      await page.getByRole('button', { name }).click()
      await fits()
    }
    expect(outgoing).toEqual([])
    expect(failures).toEqual([])
    await page.reload()
    expect(await page.getByLabel('Your private setup code').inputValue()).not.toBe(code)
    await page.getByRole('button', { name: 'I already have a ZIP and code' }).click()
    await expect(page.getByLabel('Your private setup code')).toHaveCount(0)
    for (const name of ['I’ve uploaded the ZIP', 'I’ve connected the database']) {
      await page.getByRole('button', { name }).click()
      await fits()
    }
    await expect(page.getByText(/Use the code you saved with the original ZIP/)).toBeVisible()
    await expect(page.getByRole('button', { name: /Copy.*code/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'I need a new ZIP and code' }).click()
    await expect(page.getByLabel('Your private setup code')).toBeVisible()
    expect(outgoing).toEqual([])
    const empty = await makeServer(false)
    await page.goto(empty)
    await expect(page.getByRole('heading', { name: 'Connect your database.' })).toBeVisible()
    const root = await makeServer(true)
    const first = await Promise.all([request.get(root + '/api/riot'), request.get(root + '/api/riot')])
    for (const response of first) expect((await response.json()).lobby.installation).toBe('ready')
    await page.goto(root)
    await page.getByRole('link', { name: 'Set up the first squad' }).click()
    await expect(page.getByText(file.suggestedFilename(), { exact: true })).toBeVisible()
    await page.getByText('Lost the code?').click()
    await expect(page.getByText('same Pages project', { exact: true })).toBeVisible()
    await page.getByText('Lost the code?').click()
    await page.getByLabel('Setup code', { exact: true }).fill(code)
    await page.getByRole('button', { name: 'Unlock setup' }).click()
    await page.getByLabel('Squad name').fill('My Cloud Club')
    await page.locator('.two-names input').first().fill('Cleo')
    await page.getByRole('button', { name: 'Start the squad' }).click()
    await expect(page).toHaveURL(/\/first\/mates$/)
    await page.getByRole('button', { name: 'Skip it' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    const home = new URL(page.url())
    const id = home.hash.split('/')[1]
    home.hash = 's/' + id + '/save-link'
    await page.goto(home.href)
    await expect(page.getByRole('button', { name: /Private link for Cleo/ })).toBeVisible()
    await page.getByRole('button', { name: 'Remind me tomorrow' }).click()
    home.hash = 's/' + id + '/invite'
    await page.goto(home.href)
    await expect(page.getByRole('button', { name: 'Make an invite' })).toBeVisible()
    const artwork = Object.entries(files).filter(
      ([name]) => name.startsWith('assets/') && name.endsWith('.webp'),
    )
    expect(artwork.length).toBeGreaterThanOrEqual(70)
    const court = artwork.find(([name]) => name.startsWith('assets/side-blue-day-'))!
    const response = await request.get(root + '/' + court[0])
    expect((await response.body()).equals(Buffer.from(court[1]))).toBeTruthy()
    await page.goto('about:blank')
    const another = await makeServer(true)
    const lobby = (await (await request.get(another + '/api/riot')).json()).lobby
    expect(lobby).toEqual({ operator: false, groups: [], installation: 'claimed' })
    expect(failures).toEqual([])
    await stop()
    if (info.project.name === 'desktop') {
      const sqlite = readdirSync(db, { recursive: true, encoding: 'utf8' }).find(
        (path) => path.split(/[\\/]/).includes('d1') && /[a-f0-9]{64}\.sqlite$/.test(path),
      )
      expect(sqlite).toBeTruthy()
      const database = new DatabaseSync(join(db, sqlite!))
      database.exec('DROP TABLE riot_browser_install')
      database.close()
      const unknown = await makeServer(true)
      await page.goto(unknown)
      await expect(page.getByRole('heading', { name: 'Choose an empty database.' })).toBeVisible()
    }
  } finally {
    await stop()
    rmSync(temp, { recursive: true, force: true })
  }
})
