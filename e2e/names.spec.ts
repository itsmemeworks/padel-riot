import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import type { Reply } from '../shared/protocol'
const origin = () => test.info().project.use.baseURL!
async function submit(c: BrowserContext, data: object) {
  const r = await c.request.post(origin() + '/api/riot', {
    data,
    headers: { origin: origin(), 'X-Riot': '1' },
  })
  const payload = (await r.json()) as Reply
  expect(r.ok(), payload.error).toBe(true)
  return payload
}
const form = (p: Page) => ({
  full: p.locator('.two-names input').first(),
  court: p.locator('.two-names input').last(),
  save: p.locator('.door-dock button.primary'),
})
const fits = async (p: Page) =>
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
    0,
  )
async function current(c: BrowserContext, id: string) {
  const r = await c.request.get(origin() + '/api/riot?group=' + id)
  const { board } = (await r.json()) as Reply
  return board!.group.players[0]
}
test('a long full name and personal court name save separately, then remain editable', async ({
  page,
}) => {
  await page.goto('/#create')
  const { full, court, save } = form(page)
  await page.getByLabel('Squad name').fill('The First Four')
  await full.fill('Fran')
  await expect(court).toHaveValue('Fran')
  await full.fill('Christopher')
  await expect(court).toHaveValue('')
  await page.getByRole('button', { name: 'Chris', exact: true }).click()
  const player = 'Christopher Valle Norte'.slice(0, 22)
  await full.fill(player)
  await expect(court).toHaveValue('Chris')
  await court.fill('Racer👨‍👧‍👧⚡️')
  await expect(page.getByRole('alert')).toContainText('1 too many')
  await expect(save).toBeDisabled()
  await expect(court).toHaveValue('Racer👨‍👧‍👧⚡️')
  await court.fill('RaCe\u0301ß👨‍👧‍👧')
  await fits(page)
  await save.click()
  await expect(page).toHaveURL(/#s\/[^/]+\/(welcome|.+)/)
  const id = new URL(page.url()).hash.split('/')[1]
  expect(await current(page.context(), id)).toMatchObject({ name: player, courtName: 'RaCéß👨‍👧‍👧' })
  await page.getByRole('button', { name: 'Skip it' }).click()
  await expect(page).toHaveURL(/first\/send/)
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.goto('/#s/' + id + '/account/profile')
  await expect(full).toHaveValue(player)
  await expect(court).toHaveValue('RaCéß👨‍👧‍👧')
  await court.fill('Rush')
  await page.getByRole('button', { name: 'Save your card' }).click()
  await expect.poll(() => current(page.context(), id)).toMatchObject({ name: player, courtName: 'Rush' })
  await page.reload()
  await expect(court).toHaveValue('Rush')
  await fits(page)
})
test('two friends request the same name without losing the second form', async ({ browser, page }) => {
  const organiser = await browser.newContext(),
    first = await browser.newContext()
  try {
    const data = {
      admin: 'Raquel',
      courtName: 'Raq',
      name: 'After Hours',
      settings: { capacity: 6, chat: true, history: false, photos: true, venue: '' },
    }
    const group = (await submit(organiser, { op: 'create', data })).board!.group.id
    const token = (await submit(organiser, { op: 'issue', kind: 'invite', group })).token!.value
    await page.goto('/#join/' + group + '/' + token)
    await expect(page.getByRole('heading')).toContainText('wants you in')
    const { full, court, save } = form(page)
    await full.fill('Finn Blake')
    await expect(court).toHaveValue('Finn')
    await submit(first, { op: 'join', group, token, name: 'Finn Silva', courtName: 'fINN' })
    await save.click()
    await expect(page.getByRole('alert')).toContainText('already a Finn')
    await expect(full).toHaveValue('Finn Blake')
    await expect(court).toHaveValue('Finn')
    await expect(save).toBeDisabled()
    await expect(page.locator('.name-picks button').first()).toHaveText('That’s me')
    await page.getByRole('button', { name: 'Finn B', exact: true }).click()
    await fits(page)
    await save.click()
    await expect(page).toHaveURL(/#s\//)
    const reply = (await (
      await organiser.request.get(origin() + '/api/riot?group=' + group)
    ).json()) as Reply
    expect(reply.board!.pending).toContainEqual(
      expect.objectContaining({ name: 'Finn Blake', courtName: 'Finn B' }),
    )
  } finally {
    await organiser.close()
    await first.close()
  }
})
test('an older client gets one confirmation without losing the full name', async ({ page }) => {
  const data = {
    admin: 'Lumi Fenn',
    name: 'After Hours',
    settings: { capacity: 6, chat: true, history: false, photos: true, venue: '' },
  }
  const group = (await submit(page.context(), { op: 'create', data })).board!.group.id
  await page.goto('/#s/' + group)
  const { court, full, save } = form(page)
  await expect(court).toHaveValue('Lumi')
  await expect(full).toHaveValue(data.admin)
  await court.fill('Lulu')
  await save.click()
  await expect(page).toHaveURL(origin() + '/#s/' + group)
  await page.reload()
  await expect(page.locator('.club')).toBeVisible()
  expect(await current(page.context(), group)).toMatchObject({ name: data.admin, courtName: 'Lulu' })
  await expect(court).toHaveCount(0)
})
for (const l of ['de', 'fi'])
  test('the two names fit at 200% in ' + l, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 690 })
    await page.goto('/?lang=' + l + '#create')
    const { full, court, save } = form(page)
    await full.waitFor()
    await page.addStyleTag({ content: 'html {font-size:200%!important}' })
    await page.locator('.door-field input').first().fill('W'.repeat(42))
    await full.fill('M'.repeat(22))
    await court.fill('WWWWWW')
    await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + l))
    await expect(save).toBeEnabled()
    await fits(page)
  })

test('the organiser private link can be saved without exposing it, then can only be replaced', async ({
  page,
}) => {
  await page.goto('/#create')
  await page.getByLabel('Squad name').fill('The First Four')
  await form(page).full.fill('Nell')
  await form(page).save.click()
  await expect(page).toHaveURL(/\/first\/mates/)
  const id = new URL(page.url()).hash.split('/')[1]
  const root = '/#s/' + id
  await page.goto(root + '/welcome')
  const dialog = page.getByRole('dialog')
  const press = async (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.getByRole('button', { name: /Save your way back in/ }).click()
  await expect(dialog).toContainText('Private link for Nell')
  await expect(page.locator('body')).not.toContainText('#recover/')
  expect(await page.evaluate(() => JSON.stringify(localStorage).includes('#recover/'))).toBe(false)
  await press('Remind me tomorrow')
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: /Save your way back in/ })).toHaveCount(0)
  await page.goto(root + '/save-link')
  await expect(dialog).toContainText('That link only shows once')
  await press('Make a new link')
  // Native file chooser isn't controllable by WebDriver. Exercise the download path.
  await page.evaluate(() => Object.defineProperty(window, 'showSaveFilePicker', { value: undefined }))
  const file = page.waitForEvent('download')
  await press('Download the file')
  const retrieved = await file
  expect(retrieved.suggestedFilename()).toBe('padel-riot.txt')
  await retrieved.delete()
  if (await dialog.getByRole('button', { name: 'I’ve saved it' }).isVisible())
    await press('I’ve saved it')
  await expect(dialog).toContainText('We’ll stop reminding you')
  await fits(page)
  await press('Done')
  await expect
    .poll(
      async () =>
        ((await (await page.context().request.get(origin() + '/api/riot?group=' + id)).json()) as Reply)
          .board!.recoveryReminder,
    )
    .toBeFalsy()
})
test('house rules keep an unfinished draft and protect everyone’s photos', async ({ page }) => {
  const { board } = await submit(page.context(), {
    op: 'create',
    data: {
      name: 'Half Volley',
      admin: 'Nell',
      settings: { capacity: 6, photos: true, chat: true, history: false, venue: '' },
    },
  })
  const id = board!.group.id
  await page.goto('/#s/' + id + '/start/finish')
  const where = page.getByLabel('Where do you usually play?')
  await where.fill('Four Walls')
  const switcher = page.getByRole('switch', { name: /Photos on coins/ })
  await switcher.click()
  await page.getByRole('button', { name: 'Keep photos' }).click()
  await expect(switcher).toHaveAttribute('aria-checked', 'true')
  await expect(where).toHaveValue('Four Walls')
  await page.getByRole('button', { name: 'Save the house rules' }).click()
  await expect(page).not.toHaveURL(/finish/)
  const saved = await (await page.context().request.get(origin() + '/api/riot?group=' + id)).json()
  expect(saved.board.group.settings).toMatchObject({ photos: true, venue: 'Four Walls', capacity: 6 })
})

test('the portrait tablet keeps the court above the three names with space for large labels', async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1090 })
  await page.goto('/#create')
  const title = page.getByLabel('Squad name')
  const { full, court } = form(page)
  const art = page.locator('.door-court')
  await expect(art).toBeVisible()
  await expect(art.locator('.inscription')).toHaveClass(/corner/)
  await expect(art.locator('.court-disc .avatar')).toHaveText('?')
  await title.fill('T'.repeat(42))
  await full.fill('M'.repeat(22))
  await court.fill('Rocket')
  await expect.poll(async () => (await art.boundingBox())!.width).toBeGreaterThan(640)
  const top = (await title.boundingBox())!.y
  expect(top).toBeGreaterThan((await art.boundingBox())!.y)
  for (const field of [full, court]) {
    expect(Math.abs((await field.boundingBox())!.y - top)).toBeLessThan(8)
  }
  await fits(page)
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await fits(page)
  for (const field of [title, full, court]) {
    expect((await field.boundingBox())!.width).toBeGreaterThan(205)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await fits(page)
  expect((await art.boundingBox())!.x).toBeGreaterThan((await title.boundingBox())!.x)
})
