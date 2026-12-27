import { test, expect, type Page } from '@playwright/test'
import { backup, privateCopy, sandboxClipboard, clipboard } from './entry'
import { randomBytes } from 'node:crypto'
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'

const press = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
async function fits(p: Page) {
  await expect
    .poll(() => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true)
}
test('an organiser rehearses every step with long names, optional settings and no live requests', async ({
  page,
}) => {
  const live: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/api/riot')) live.push(r.method())
  })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/#demo/admin')
  const open = page.getByRole('link', { name: 'Try organiser setup' })
  // Both forms have a Squad name field. Check what a keyboard user sees *in the
  // same event*, before a delayed render could remove the previous form.
  await open.evaluate(() => {
    document.addEventListener(
      'click',
      () => {
        document.body.dataset.visibleForm = document.querySelector('form.door-flow') ? 'wizard' : 'admin'
      },
      { once: true },
    )
  })
  await open.click()
  expect(await page.locator('body').getAttribute('data-visible-form')).toBe('wizard')
  await expect(page.getByRole('heading', { name: /What do you lot|Now that’s a club/ })).toBeVisible()
  const name = page.getByLabel('Squad name')
  const nickname = page.locator('.two-names input').first()
  await name.fill('W'.repeat(42))
  await nickname.fill('A'.repeat(22))
  await expect(name).toHaveValue('W'.repeat(42))
  await expect(nickname).toHaveValue('A'.repeat(22))
  await expect(page.locator('.two-names input').last()).toHaveValue('')
  await page.locator('.two-names input').last().fill('AAAAAA')
  await expect(page.locator('.two-names input').last()).toHaveValue('AAAAAA')
  await fits(page)
  const action = page.getByRole('button', { name: 'Start the squad' })
  // The old desktop hover fill was lime, like the new foreground.
  await action.hover()
  await action.evaluate((el) => Promise.allSettled(el.getAnimations().map((a) => a.finished)))
  expect(
    await action.evaluate((el) => {
      const style = getComputedStyle(el)
      const luma = (colour: string) => {
        const values = colour
          .match(/[0-9.]+/g)!
          .slice(0, 3)
          .map((v) => Number(v) / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722
      }
      const a = luma(style.color),
        b = luma(style.backgroundColor)
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }),
  ).toBeGreaterThanOrEqual(4.5)
  await action.click()
  await fits(page)
  await press(page, 'Pretend it’s saved')
  const more = page.getByText('Finish setting up', { exact: true })
  await more.click()
  const size = page.getByLabel('Squad size')
  await size.selectOption('4')
  await expect(page.getByRole('button', { name: 'Remove one place' })).toBeDisabled()
  await expect(page.getByText(/Four in, four on court/)).toBeVisible()
  await press(page, 'Add one place')
  await expect(page.getByText(/1 player sits out/)).toBeVisible()
  await size.selectOption('16')
  await expect(page.getByRole('button', { name: 'Add one place' })).toBeDisabled()
  await expect(page.getByText(/12 players sit out/)).toBeVisible()
  await page.getByLabel('Usual venue').fill('M'.repeat(80))
  await fits(page)
  await expect(page.getByRole('switch', { name: /past results/ })).not.toBeChecked()
  const chat = page.getByRole('switch', { name: /Match chat/ })
  await expect(chat).toBeChecked()
  await chat.click()
  await expect(chat).not.toBeChecked()
  await chat.click()
  await fits(page)
  await more.click()
  await more.click()
  await expect(size).toHaveValue('16')
  await expect(chat).toBeChecked()
  await press(page, 'Save settings')
  await expect(page.getByText('Squad settings saved')).toBeVisible()
  await more.click()
  await press(page, 'Pretend to send the invite')
  await fits(page)
  await press(page, 'Let Finn in')
  await expect(page.getByText(/Finn’s in/)).toBeVisible()
  await page.waitForTimeout(400)
  await fits(page)
  await page.getByRole('link', { name: 'Try a booking' }).click()
  await expect(page.getByRole('button', { name: /Type it in/ })).toBeVisible()
  expect(live).toEqual([])
})

test('switching install methods keeps one local secret and warns if it might be lost', async ({
  page,
}) => {
  await sandboxClipboard(page)
  await page.goto('/#install')
  if (!(process.env.VITE_RIOT_DEPLOY_REPO ?? 'default').trim()) {
    await expect(page.locator('#private-code')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Download the installer' })).toBeVisible()
    return
  }
  const method = page.getByRole('group', { name: 'How to install' })
  await expect(method.getByRole('button', { name: 'In this browser' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const code = page.locator('#private-code')
  const value = await code.inputValue()
  await press(page, 'Show code')
  const guarded = () =>
    page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  expect(await guarded()).toBe(true)
  await method.getByRole('button', { name: 'On my computer' }).click()
  await expect(code).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Download the installer' })).toBeVisible()
  await method.getByRole('button', { name: 'In this browser' }).click()
  await expect(code).toHaveAttribute('type', 'password')
  await page.getByRole('link', { name: 'Practise first' }).click()
  await expect(page.getByText('Practice, step 1 of 4. None of it’s real.')).toBeVisible()
  await page.getByRole('link', { name: 'Leave', exact: true }).click()
  await expect(code).toBeVisible()
  expect((await code.inputValue()) === value).toBe(true)
  await page.getByRole('link', { name: 'Back to site' }).click()
  await expect(page.getByRole('dialog')).toContainText('Leave without saving?')
  await press(page, 'Stay here')
  await press(page, 'Copy setup code')
  await expect(page.getByRole('button', { name: 'Code copied' })).toBeVisible()
  expect((await clipboard(page)) === value).toBe(true)
  expect(await guarded()).toBe(false)
  expect(
    await page.evaluate(
      (secret) =>
        ![location.href, JSON.stringify(localStorage), JSON.stringify(sessionStorage)].some((s) =>
          s.includes(secret),
        ),
      value,
    ),
  ).toBe(true)
})

test('practice gives a fictional friend a place without issuing, storing or sending a link', async ({
  page,
}) => {
  await sandboxClipboard(page)
  let sent = 0
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/') && r.method() === 'POST') sent++
  })
  await page.goto('/#install/practice')
  const step = (n: number) => page.getByText('Practice, step ' + n + ' of 4. None of it’s real.').first()
  await expect(step(1)).toBeVisible()
  const privateDraft = 'Unsent Practice Club'
  await page.getByLabel('Squad name').fill(privateDraft)
  await press(page, 'Start the squad')
  await expect(step(2)).toBeVisible()
  await press(page, 'Pretend it’s saved')
  await expect(step(3)).toBeVisible()
  await press(page, 'Pretend to send the invite')
  await expect(step(4)).toBeVisible()
  await press(page, 'Let Finn in')
  await expect(page.getByRole('heading', { name: 'Finn’s in. That’s two.' })).toBeVisible()
  await press(page, 'Practise again')
  await expect(step(1)).toBeVisible()
  expect(
    await page.evaluate(
      (d) =>
        [location.href, JSON.stringify(localStorage), JSON.stringify(sessionStorage)].some((v) =>
          v.includes(d),
        ),
      privateDraft,
    ),
  ).toBe(false)
  expect(await clipboard(page)).toBe('')
  expect(sent).toBe(0)
})

test('self-hosting keeps the code local and offers a rehearsal and alternative installers', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/#install')
  await expect(page.getByRole('heading', { name: 'Your own clubhouse.' })).toBeVisible()
  const project = process.env.VITE_RIOT_DEPLOY_REPO ?? 'https://github.com/itsmemeworks/padel-riot'
  const deploy = page.getByRole('link', { name: 'Open Cloudflare' })
  if (project.trim()) {
    const code = page.getByLabel('Your private setup code')
    await expect(code).toHaveAttribute('type', 'password')
    await expect(code).toHaveValue(/^(?:[A-Z2-9]{4}-){5}[A-Z2-9]{4}$/)
    const first = await code.inputValue()
    await press(page, 'Show code')
    await expect(code).toHaveValue(first)
    await expect(code).toHaveAttribute('wrap', 'soft')
    expect(
      await code.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
      ),
    ).toBe(true)
    await press(page, 'Hide code')
    await expect(code).toHaveAttribute('type', 'password')
    await expect(deploy).toHaveAttribute('href', 'https://deploy.workers.cloudflare.com/?url=' + project)
    await expect(deploy).toHaveAttribute('rel', 'noreferrer')
    expect(
      await page.evaluate(
        (value) =>
          [
            location.href,
            JSON.stringify(localStorage),
            JSON.stringify(sessionStorage),
            ...Array.from(document.links, (a) => a.href),
          ].some((s) => s.includes(value)),
        first,
      ),
    ).toBe(false)
    await page.reload()
    await expect(code).not.toHaveValue(first)
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }),
    )
    await press(page, 'Copy setup code')
    await expect(page.getByText(/Copy the selected code/)).toBeVisible()
    await expect
      .poll(() =>
        code.evaluate(
          (el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
        ),
      )
      .toBe(true)
    await page.getByText('How it works', { exact: true }).click()
    await expect(page.getByText(/Create private Git repository/)).toBeVisible()
    await expect(page.getByText(/Enable Preview builds/)).toBeVisible()
    await page.getByRole('button', { name: 'On my computer' }).click()
  } else {
    await expect(deploy).toHaveCount(0)
  }
  await expect(page.getByRole('link', { name: 'Download the installer' })).toHaveAttribute(
    'href',
    'https://github.com/itsmemeworks/padel-riot/archive/refs/heads/main.zip',
  )
  await fits(page)
  await page.getByRole('link', { name: 'Practise first' }).click()
  await expect(
    page.getByText('Practice, step 1 of 4. None of it’s real.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back · Start a squad', exact: true })).toHaveAttribute(
    'href',
    '#install',
  )
  await page.evaluate(() => {
    document.documentElement.dataset.riotKit = 'on'
    location.hash = '#install'
  })
  await expect(page.getByRole('button', { name: 'On my computer' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'In this browser' }).click()
  await expect(page.getByRole('link', { name: 'Start browser setup' })).toHaveAttribute(
    'href',
    '/cloudflare.html',
  )
  await expect(deploy).toHaveCount(0)
  await page.getByRole('button', { name: 'On my computer' }).click()
  await expect(page.getByRole('link', { name: 'Download the installer' })).toBeVisible()
  await fits(page)
})

test('fresh Cloudflare installation, recovery after refresh, first booking and private return', async ({
  page,
  browser,
}) => {
  test.setTimeout(70000)
  page.setDefaultTimeout(9500)
  const folder = mkdtempSync(join(tmpdir(), 'riot-install-'))
  const workerCLI = resolve('node_modules/wrangler/bin/wrangler.js')
  const env = {
    ...process.env,
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_HIDE_BANNER: 'true',
    CLOUDFLARE_API_TOKEN: '',
    CLOUDFLARE_API_KEY: '',
  }
  let dev: ChildProcess | undefined
  try {
    const server = createServer()
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const addr = server.address()
    if (typeof addr !== 'object' || !addr) throw Error('No port')
    const root = 'http://127.0.0.1:' + addr.port
    await new Promise<void>((resolve) => server.close(() => resolve()))
    const setup = randomBytes(32).toString('base64url')
    const vars = join(folder, '.env')
    writeFileSync(vars, 'RIOT_SETUP_CODE=' + setup + '\n', { mode: 0o600 })
    execFileSync(
      process.execPath,
      [workerCLI, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', folder],
      { env, stdio: 'pipe' },
    )
    dev = spawn(
      process.execPath,
      [
        workerCLI,
        'dev',
        '--ip',
        '127.0.0.1',
        '--port',
        String(addr.port),
        '--local',
        '--inspector-port',
        '0',
        '--env-file',
        vars,
        '--persist-to',
        folder,
      ],
      { env, stdio: 'ignore' },
    )
    await expect
      .poll(
        async () =>
          fetch(root)
            .then((r) => r.ok)
            .catch(() => false),
        { timeout: 22000 },
      )
      .toBe(true)
    await sandboxClipboard(page)
    await page.goto(root)
    await page.getByRole('link', { name: 'Set up the first squad' }).click()
    await expect(page.getByRole('heading', { name: 'Prove it’s your server.' })).toBeVisible()
    await page.getByLabel('Setup code', { exact: true }).fill('wrong')
    await press(page, 'Unlock setup')
    await expect(page.getByRole('alert')).toContainText('Check for a missing character at either end.')
    const entry = page.getByLabel('Setup code', { exact: true })
    await entry.fill(setup)
    await press(page, 'Show it')
    await expect(entry).toHaveValue(setup)
    expect(
      await entry.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
      ),
    ).toBe(true)
    await entry.press('Enter')
    await page.getByLabel('Squad name').fill('Extra time')
    await page.locator('.two-names input').first().fill('Rae')
    await press(page, 'Start the squad')
    await expect(page).toHaveURL(/\/first\/mates$/)
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, location.href])),
    ).not.toContain(setup)
    const path = root + '/#s/' + new URL(page.url()).hash.split('/')[1]
    await page.goto(path + '/kickoff')
    await backup(page).click()
    await expect(privateCopy(page)).toBeVisible()
    await page.reload()
    await expect(page.getByText('That link only shows once')).toBeVisible()
    await press(page, 'Make a new link')
    await privateCopy(page).click()
    const restored = await clipboard(page)
    expect(restored.includes('#recover/') && !restored.includes(setup)).toBe(true)
    await press(page, 'I’ve saved it')
    await press(page, 'Done')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.goto(path + '/invite')
    await press(page, 'Make an invite')
    await press(page, 'Copy link')
    const invite = await clipboard(page)
    expect(invite.includes('#join/') && !invite.includes(setup)).toBe(true)
    await page.goto(path + '/kickoff')
    await page.getByRole('button', { name: /Where do you play/ }).click()
    await page.getByLabel('Player limit').selectOption('5')
    await page.getByLabel('Where do you usually play?').fill('Riverside')
    const counts = page.getByRole('switch', { name: /Share usage counts/ })
    await expect(counts).toHaveAttribute('aria-checked', 'false')
    await counts.click()
    await expect(counts).toHaveAttribute('aria-checked', 'true')
    await fits(page)
    await counts.click()
    await expect(counts).toHaveAttribute('aria-checked', 'false')
    await press(page, 'Save the house rules')
    await expect(page).toHaveURL(path)
    await page.goto(path + '/book')
    await page.getByRole('button', { name: /Type it in/ }).click()
    await expect(page.locator('.when-place')).toContainText('Riverside')
    await page.goto(root)
    await expect(page.locator('.squad-mark[title="Extra time"]').first()).toBeAttached()
    const guest = await browser.newPage()
    guest.setDefaultTimeout(9500)
    try {
      await guest.goto(root)
      await expect(guest.getByRole('heading', { name: 'This court’s taken.' })).toBeVisible()
      await expect(guest.getByText('Extra time', { exact: true })).toHaveCount(0)
      await expect(guest.getByRole('button', { name: 'Unlock setup' })).toHaveCount(0)
      await guest.goto(invite)
      await expect(guest.getByRole('heading', { name: 'Rae wants you in.' })).toBeVisible()
      await guest.locator('input[autocomplete=name]').fill('Kim')
      await press(guest, 'Ask to join')
      await expect(guest.getByText('You’ve got a check number for that')).toBeVisible()
      await expect(guest.locator('.big-code')).toBeHidden()
    } finally {
      await guest.close()
    }
  } finally {
    if (dev && dev.exitCode === null && dev.signalCode === null) {
      const exit = once(dev, 'exit')
      dev.kill('SIGTERM')
      await exit
    }
    rmSync(folder, { force: true, recursive: true })
  }
})

test('opening private links in an existing tab keeps the correct screen and clears the secret', async ({
  page,
}) => {
  const [key, group] = [randomBytes(32).toString('base64url'), '12345678-1010-4010-8010-123456781010']
  await page.goto('/#app')
  for (const [type, heading] of [
    ['device', 'Add this browser?'],
    ['recover', 'That link’s out of date.'],
    ['setup', 'What do you lot call yourselves?'],
  ]) {
    await page.goto('/#' + type + '/' + (type === 'setup' ? '' : group + '/') + key)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await expect(page).toHaveURL(/#access$/)
    expect(
      await page.evaluate(() => JSON.stringify([history.state, sessionStorage, localStorage])),
    ).not.toContain(key)
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Good mates. Bad losers.' })).toBeVisible()
  }
})

test('a join fragment survives reload without being stored or sent to the server', async ({ page }) => {
  const key = randomBytes(32).toString('base64url')
  const path = '/#join/12345678-1010-4010-8010-123456781010/' + key
  let leaked = false
  page.on('request', (request) => {
    if (
      JSON.stringify([request.url().split('#')[0], request.headers(), request.postData()]).includes(key)
    )
      leaked = true
  })
  await page.addInitScript(() => {
    function observe() {
      if (document.querySelector('.lead')) document.documentElement.dataset.marketing = 'shown'
      if (document.querySelector('.app-loader, .entry-card, .join-check')) {
        document.documentElement.dataset.privateEntry =
          location.hash === '#access' ? 'masked' : 'visible'
        return
      }
      requestAnimationFrame(observe)
    }
    requestAnimationFrame(observe)
  })
  await page.goto(path)
  await expect(page.getByRole('heading', { name: 'This invite’s finished.' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-private-entry', 'visible')
  await expect(page.locator('html')).not.toHaveAttribute('data-marketing', 'shown')
  expect(leaked).toBe(false)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Ask for a new link' })).toBeVisible()
  expect(page.url()).toContain(key)
  expect(leaked).toBe(false)
  expect(
    await page.evaluate(() => JSON.stringify([history.state, localStorage, sessionStorage])),
  ).not.toContain(key)
})

test('a squad named on the website arrives in the form and leaves the address', async ({ page }) => {
  await page.goto('/?lang=en&squad=The%20Net%20Cords#create')
  await expect(page.getByLabel('Squad name', { exact: true })).toHaveValue('The Net Cords')
  await expect(page).toHaveURL(/\/\?lang=en#create$/)
  // Too long for a squad, so it's left for them to type.
  await page.goto('about:blank')
  await page.goto('/?squad=' + 'x'.repeat(43) + '#create')
  await expect(page.getByLabel('Squad name', { exact: true })).toHaveValue('')
})
