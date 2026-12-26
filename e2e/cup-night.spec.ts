import { expect, test, type Page } from '@playwright/test'
import { players, fits } from './match-players'

type Squad = Awaited<ReturnType<typeof players>>
const tap = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function prepare(s: Squad, hour = '14:00') {
  const game = (await s.act(1, { type: 'book', booking: { ...s.booking, time: hour } })).game!
  for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game, yes: true })
  return game
}
test('organiser shortcut makes a single booking, then a player picks the four that count', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'cup', format: 'mini', title: 'Winter Cup' })
    const cup = (await s.get()).group.cups[0]
    await s.via(0, 'cups')
    await expect(tap(page, 'Add a Cup night')).toBeVisible()
    await tap(page, 'Add a Cup night').click()
    await expect(page).toHaveURL(s.paths + 'cups/' + cup.id + '/book')
    await expect(page.getByText('It counts towards the Cup when the four are picked.')).toBeVisible()
    const places = page.locator('.cup-places')
    await expect(places.locator('button')).toHaveCount(5)
    await expect(places.getByLabel('0 played, 0 booked, 4 left')).toHaveCount(5)
    await expect(page.getByRole('switch', { name: /second court/i })).toHaveCount(0)
    await fits(page)
    const other = await s.via(1, 'cups/' + cup.id + '/book')
    await expect(other.locator('.main-body')).toBeVisible()
    await expect(tap(other, 'Add a Cup night')).toHaveCount(0)
    await expect(other.locator('.booking-edit')).toHaveCount(0)
    await tap(page, 'Add a Cup night').click()
    await expect(tap(page, 'See the match')).toBeVisible()
    const m = (await s.get()).group.games[0]
    expect(m.cup).toBeFalsy()
    expect(m.secondCourt).toBeFalsy()
    expect(m.slots).toHaveLength(0)
    for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game: m.id, yes: true })
    await other.goto(s.paths + 'match/' + m.id + '/pick')
    await tap(other, 'Lock the four').click()
    await expect.poll(async () => (await s.get()).group.games[0].cup).toBe(cup.id)
  } finally {
    await s.cleanup()
  }
})
test('moving a long Cup night keeps all twelve places accounted for and its original draw', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'cup', format: 'full', title: 'Harbour Cup' })
    const game = await prepare(s)
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: false })
    const before = (await s.get()).group.games[0]
    expect(before.cup).toBeTruthy()
    await s.via(0, 'edit/' + game)
    await expect(page.getByRole('heading', { name: 'New time. Same teams.' })).toBeVisible()
    await expect(page.getByLabel('0 played, 1 booked, 11 left')).toHaveCount(4)
    await expect(page.getByLabel('0 played, 0 booked, 12 left')).toHaveCount(1)
    await fits(page)
    await tap(page, 'Half an hour later').click()
    await tap(page, 'Move it, keep the teams').click()
    await expect.poll(async () => (await s.get()).group.games[0].time).toBe('14:30')
    expect((await s.get()).group.games[0]).toMatchObject({
      answers: before.answers,
      slots: before.slots,
      records: before.records,
      cup: before.cup,
    })
  } finally {
    await s.cleanup()
  }
})
test('an impossible Cup draw lets the squad check replies or explicitly lock a friendly', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    await s.act(0, { type: 'cup', format: 'mini', title: 'Harbour Cup' })
    const first = await prepare(s)
    await s.act(0, { type: 'lock', game: first, mode: 'rotation', friendly: false })
    const second = await prepare(s, '19:00')
    const match = s.paths + 'match/' + second
    await s.via(0, 'match/' + second + '/pick')
    await expect(page.getByRole('heading', { name: 'That four can’t count.' })).toBeVisible()
    await fits(page)
    await page.getByRole('button', { name: /Check who’s in/ }).click()
    await expect(page).toHaveURL(match)
    const read = async () => (await s.get()).group.games.find((m) => m.id === second)!
    expect((await read()).slots).toHaveLength(0)
    await page.goto(match + '/pick')
    await tap(page, 'Play it as a friendly').click()
    expect((await read()).slots).toHaveLength(0)
    await tap(page, 'Lock the four').click()
    await expect.poll(async () => (await read()).slots.length).toBe(4)
    expect((await read()).cup).toBeFalsy()
  } finally {
    await s.cleanup()
  }
})
