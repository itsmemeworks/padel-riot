import { playAs } from './demo-size'
import { test, expect, type Page, type BrowserContext } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { blankStyle, kitRule, squadKit, sampleRate, samples } from '../shared/identity.js'
import type { Reply } from '../shared/protocol.js'

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const switcher = (page: Page, name: RegExp) => page.getByRole('switch', { name })
const header = (page: Page) => page.locator('.club-header .squad-mark b')
async function send(ctx: BrowserContext, body: object) {
  const base = test.info().project.use.baseURL!
  const r = await ctx.request.post(base + '/api/riot', {
    data: body,
    headers: { 'X-Riot': '1', origin: base },
  })
  const reply = (await r.json()) as Reply
  expect(r.ok(), reply.error).toBe(true)
  return reply
}
async function make(ctx: BrowserContext, name: string) {
  const created = await send(ctx, {
    op: 'create',
    data: {
      name,
      admin: 'Jules',
      courtName: 'Jules',
      settings: {
        timeZone: 'Europe/Rome',
        capacity: 6,
        venue: 'Home',
        chat: true,
        photos: true,
        history: false,
      },
    },
  })
  return created.board!.group.id
}
const tone = () => {
  const length = sampleRate * 4
  const data = Buffer.alloc(length * 2 + 44)
  data.write('RIFF', 0)
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(sampleRate, 24)
  data.writeUInt32LE(sampleRate * 2, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(length * 2, 40)
  for (let i = 0; i < length; i++) data.writeInt16LE(Math.round(1000 * Math.sin(i * 0.25)), 44 + 2 * i)
  return { name: 'Great return.wav', mimeType: 'audio/wav', buffer: data }
}
const packFile = (obj: unknown) => ({
  name: 'squad.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify(obj)),
})

test('style travels between installations while members and permission choices stay put', async ({
  page,
  browser,
  baseURL,
}) => {
  const other = await browser.newContext({ viewport: { width: 340, height: 700 }, locale: 'en-GB' })
  const owner = page.context()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  try {
    const first = await make(owner, 'Local five')
    const second = await make(owner, 'New court')
    await page.goto('/#s/' + first + '/admin')
    await page.locator('[data-admin=style]:visible').first().click()
    await btn(page, 'Pack').click()
    await page.getByLabel('Squad name').fill('Lob Club')
    await btn(page, 'Look').click()
    await btn(page, 'Mint').click()
    await page.locator('.badge-upload input').setInputFiles('public/ball.webp')
    await expect(page.locator('.badge-upload img')).toBeVisible()
    await btn(page, 'Banter').click()
    await page.getByLabel('Greetings').fill('There you are, {name}!')
    await page.getByLabel('One-liners').fill('The glass sends its regards.')
    await btn(page, 'Add').click()
    const call = page.getByLabel('Squad reactions', { exact: true })
    await call.fill('Way too')
    await call.fill('a b c')
    await expect(btn(page, 'Add')).toBeDisabled()
    await expect(btn(page, 'Save for everyone')).toBeDisabled()
    for (const phrase of ['Mine!', 'Lob it']) {
      await call.fill(phrase)
      await btn(page, 'Add').click()
      if (phrase === 'Mine!') await btn(page, 'Add').click()
    }
    await expect(page.locator('.kit-preview')).toContainText('There you are, Jules!')
    await expect(header(page)).toHaveText('Local five')
    await btn(page, 'Sounds').click()
    await page.getByLabel('What you call them').fill('Call outs')
    await page.locator('.style-lab input[type=file]').setInputFiles(tone())
    await expect(page.getByLabel('Call it')).toHaveValue('Great return')
    await expect(btn(page, 'Add this clip')).toBeDisabled()
    const ends = page.getByRole('slider', { name: 'Ends at' })
    await ends.press('PageDown')
    await ends.press('ArrowLeft')
    await ends.press('Shift+ArrowRight')
    await expect(ends).toHaveAttribute('aria-valuenow', '1.91')
    await ends.press('Shift+ArrowLeft')
    await btn(page, 'Lasts, a bit less').click()
    await expect(ends).toHaveAttribute('aria-valuenow', '1.8')
    await btn(page, 'Starts at, a bit more').click()
    await page.getByRole('slider', { name: 'Starts at' }).press('Home')
    await expect(ends).toHaveAttribute('aria-valuenow', '1.9')
    await btn(page, 'Match reactions').click()
    await btn(page, 'Add this clip').click()
    await expect(page.locator('.clip-entry')).toContainText('1.9 s')
    await btn(page, 'Save for everyone').click()
    // The live header can update before the editor returns to the admin page.
    await expect(header(page)).toHaveText('Lob Club')
    await expect(page).toHaveURL('/#s/' + first + '/admin')
    await page.locator('[data-admin=storage]:visible').first().click()
    await expect(page.locator('.archive-storage')).toBeVisible()
    await page.reload()
    await expect(header(page)).toHaveText('Lob Club')
    await expect(
      page
        .locator('.archive-storage .setting-line')
        .filter({ hasText: 'Squad style' })
        .locator('.setting-value'),
    ).toHaveText(/^[1-9]/)
    await page.goto('/#s/' + first + '/admin')
    await page.locator('[data-admin=style]:visible').first().click()
    await btn(page, 'Pack').click()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: /Save your pack/ }).click()
    const exported = await download
    const body = readFileSync(await exported.path(), 'utf8')
    const kit = kitRule.parse(JSON.parse(body))
    expect(kit.style.badge.startsWith('data:image/jpeg;base64,')).toBeTruthy()
    expect(kit.style.calls).toEqual(['Mine!', 'Lob it'])
    expect(samples(kit.audio[0])).toBe(sampleRate * 1.9)
    expect(body).not.toMatch(/session|owner|invite|Jules|Europe\/Rome|privateKey/)
    await page.goto('/#s/' + second + '/kickoff')
    const setStyle = async () => {
      await page.getByRole('button', { name: /Where do you play/ }).click()
      await page.getByRole('button', { name: /Squad colours and badge/ }).click()
    }
    await setStyle()
    await btn(page, 'Cancel').click()
    await expect(btn(page, 'Put your mates on it')).toBeVisible()
    await setStyle()
    await btn(page, 'Pack').click()
    await page.locator('input[type=file]').setInputFiles(packFile({ ...kit, owner: 'admin' }))
    await expect(page.getByRole('alert')).toContainText('damaged')
    await page.locator('input[type=file]').setInputFiles(packFile(kit))
    await expect(page.locator('.kit-preview')).toContainText('Lob Club')
    await btn(page, 'Save for everyone').click()
    await expect(btn(page, 'Put your mates on it')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'One in. Three to go.' })).toBeVisible()
    await btn(page, 'Later').click()
    await expect(header(page)).toHaveText('Lob Club')
    await page.goto('/#s/' + second + '/admin')
    const view = await owner.request.get(baseURL + '/api/riot?group=' + second)
    const { group } = ((await view.json()) as Reply).board!
    expect(group.settings).toMatchObject({ history: false, timeZone: 'Europe/Rome' })
    expect(group.games.length).toBe(0)
    expect(group.players.length).toBe(1)
    const invite = await send(owner, { op: 'issue', kind: 'invite', group: second })
    await send(other, {
      op: 'join',
      group: second,
      token: invite.token!.value,
      name: 'Kai',
      courtName: 'Kai',
    })
    await page.goto('/#s/' + second + '/invite')
    await page.getByRole('button', { name: /Kai wants in/ }).click()
    await btn(page, 'Let Kai in').click()
    await page.goto('/#s/' + second + '/admin')
    const guest = await other.newPage()
    guest.on('pageerror', (e) => errors.push(e.message))
    const fetches: string[] = []
    guest.on('request', (r) => {
      if (r.url().includes('&audio=')) fetches.push(r.url())
    })
    await guest.goto(baseURL + '/#s/' + second)
    await expect(guest.locator('.squad-greeting')).toContainText('There you are, Kai!')
    await expect(header(guest)).toHaveText('Lob Club')
    await guest.goto(baseURL + '/#s/' + second + '/style')
    await expect(guest.locator('.studio')).toHaveCount(0)
    await guest.goto(baseURL + '/#s/' + second + '/account/sound')
    await expect(switcher(guest, /Use them on this device/)).toHaveCount(0)
    await switcher(guest, /Sounds in the app/).click()
    await expect(switcher(guest, /Use them on this device/)).not.toBeChecked()
    expect(fetches.length).toBe(0)
    await switcher(guest, /Use them on this device/).click()
    await expect(guest.getByRole('button', { name: /Great return/ })).toBeVisible()
    await guest.getByRole('button', { name: /Great return/ }).click()
    expect(fetches.length).toBe(1)
    await page.locator('[data-admin=style]:visible').first().click()
    await btn(page, 'Pack').click()
    await page.getByRole('button', { name: /Reset to plain Padel Riot/ }).click()
    await page
      .getByRole('alertdialog', { name: 'Reset the style' })
      .getByRole('button', { name: 'Reset the style', exact: true })
      .click()
    await expect(header(page)).toHaveText('Lob Club')
    await expect(header(guest)).toHaveText('Lob Club')
    await expect(switcher(guest, /Use them on this device/)).toHaveCount(0)
    const undo = page.getByRole('button', { name: 'Undo', exact: true })
    await expect(undo).toBeVisible()
    await undo.click()
    await expect(switcher(guest, /Use them on this device/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
    await page.locator('[data-admin=style]:visible').first().click()
    await btn(page, 'Pack').click()
    await page.getByRole('button', { name: /Reset to plain Padel Riot/ }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reset the style' }).click()
    await page.locator('.undo-notice').getByRole('button', { name: 'Close' }).click()
    await expect(page.locator('.undo-notice, .toast')).toHaveCount(0, { timeout: 500 })
    await page.goto('/#s/' + first)
    await expect(header(page)).toHaveText('Lob Club')
    expect(errors).toEqual([])
  } finally {
    await other.close()
  }
})
test('demo imports a pack without a server and keeps style controls organiser-only', async ({
  page,
}) => {
  const unexpected: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/api/riot')) unexpected.push(r.url())
  })
  await page.goto('/#demo/style')
  await btn(page, 'Pack').click()
  const kit = squadKit(
    'Practice club',
    { ...blankStyle(), palette: 'clay', calls: ['Yes!'], greetings: ['Welcome, {name}'] },
    [],
  )
  await page.locator('input[type=file]').setInputFiles(packFile(kit))
  await btn(page, 'Forget the pack').click()
  await expect(btn(page, 'Forget the pack')).toHaveCount(0)
  await expect(page.locator('input[value="Practice club"]')).toHaveCount(0)
  await btn(page, 'Pack').click()
  await page.locator('input[type=file]').setInputFiles(packFile(kit))
  await btn(page, 'Try it in the demo').click()
  await expect(header(page)).toHaveText('Practice club')
  await playAs(page, 2)
  await expect(page.locator('.style-link')).toHaveCount(0)
  await page.goto('/#demo/match/next')
  await btn(page, 'Match reactions').click()
  await page.locator('.call-reaction').filter({ hasText: 'Yes!' }).click()
  await expect(page.locator('.call-reaction').filter({ hasText: 'Yes!' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.reload()
  await expect(header(page)).toHaveText('Practice club')
  expect(unexpected).toEqual([])
})
