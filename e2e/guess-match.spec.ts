import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { predictPoints } from '../shared/stats'
import { players, fits } from './match-players'

test('the four and the bench can change their own call. Only the names leave each seal.', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 0; i < 5; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(0, { type: 'lock', mode: 'rotation', game, friendly: true })
    await s.act(0, { type: 'pair', game })
    const current = (await s.get()).group.games.find((q) => q.id === game)!
    const rested = s.roster.indexOf(current.rested[0])
    const mate = s.roster.indexOf(current.slots[0])
    await s.act(mate, { type: 'predict', game, sets: [3, 0] })
    const p = await s.via(rested, 'match/' + game + '/call')
    const skip = p.getByRole('button', { name: 'Just tell me', exact: true })
    await expect(skip).toBeVisible()
    await expect(p.locator('.call-sheet')).toHaveCount(0)
    await skip.click()
    await expect(p.locator('.call-sheet h1')).toHaveText('Bench duty. How’s it going?')
    await expect(p.locator('.call-secret')).toContainText('called it')
    await expect(p.locator('.call-secret')).not.toContainText('3–0')
    await p.getByRole('button', { name: '2 sets to 0' }).click()
    await expect(p.locator('.call-sheet h1')).toHaveText('Sealed.')
    // The court lays out the far pair first, then the pair nearest you.
    await expect(p.locator('.court-print [data-side="0"] b')).toHaveText('2')
    await expect(p.locator('.court-print [data-side="1"] b')).toHaveText('0')
    await p.getByRole('button', { name: 'Something else' }).click()
    const draw = p.getByRole('button', { name: '1 set to 1', exact: true })
    await draw.click()
    await expect(draw).toHaveAttribute('aria-pressed', 'true')
    const own = (await s.get(rested)).group.games.find((g) => g.id === game)!
    expect(own.predictions).toEqual({ [s.roster[rested]]: { sets: [1, 1], winner: 2 } })
    expect(own.picked).toHaveLength(2)
    expect(Object.keys((await s.get(mate)).group.games.find((g) => g.id === game)!.predictions)).toEqual(
      [s.roster[mate]],
    )
    await p.reload()
    await expect(skip).toHaveCount(0)
    await expect(draw).toHaveAttribute('aria-pressed', 'true')
    await fits(p)
    await p.getByRole('button', { name: 'Back to the match' }).click()
    await expect(p).toHaveURL(new RegExp('/match/' + game + '$'))
  } finally {
    await s.cleanup()
  }
})
test('after the start the picks are visible and cannot be rewritten. Points wait for agreement.', async ({
  page,
}) => {
  for (const id of ['score', 'review']) {
    await page.goto('/#demo/match/' + id + '/call')
    await expect(page.locator('.calls-read .person-link')).toHaveCount(3)
    await expect(page.locator('.call-choices')).toHaveCount(0)
    await expect(page.locator('.calls-read [data-points]')).toHaveCount(0)
    await fits(page)
  }
})
test('the calls stay usable at large text and the long Finnish labels keep their space', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 690 })
  await page.goto('/?lang=fi#demo/match/predict/call')
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  const skip = page.getByRole('button', { name: 'Kerro heti', exact: true })
  await expect(skip).toBeVisible()
  await expect(page.locator('.call-choices')).toHaveCount(0)
  await fits(page)
  await skip.click()
  await page.locator('.call-extra').click()
  await expect(page.locator('.call-choices button')).toHaveCount(9)
  await page.locator('.call-choices button').last().click()
  await expect(page.locator('.court-print [data-side="0"] b')).toHaveText('0')
  await expect(page.locator('.court-print [data-side="1"] b')).toHaveText('3')
  await fits(page)
})

test('a finished match hands out points once and links to the same prediction league', async ({
  page,
}) => {
  const match = makeDemo().group.games.find((q) => q.id === 'demo-95')!
  await page.goto('/#demo/match/demo-95/call')
  const prizes = page.locator('.calls-read [data-points]')
  const points = Object.values(match.predictions)
    .map((c) => predictPoints(match, c))
    .sort()
  await expect(prizes).toHaveCount(points.length)
  expect(
    await prizes.evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute('data-points'))).sort()),
  ).toEqual(points)
  await page.getByRole('button', { name: /Prediction league/ }).click()
  await expect(page.locator('.prediction-lines')).toBeVisible()
})
