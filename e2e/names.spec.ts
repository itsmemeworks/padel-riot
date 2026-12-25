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
  await page.goto('/#s/' + id + '/settings')
  await expect(full).toHaveValue(player)
  await expect(court).toHaveValue('RaCéß👨‍👧‍👧')
  await court.fill('Rush')
  await page.getByRole('button', { name: 'Save profile' }).click()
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
