import { expect, test } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { record } from '../shared/stats'
import { series } from '../shared/season'
const g = makeDemo().group
const games = history(g)
const ids = g.players.map((p) => p.id)
const players = g.players.map((p) => p.courtName || p.name)
const rows = (a: number, b: number, together = false) =>
  record(games, ids[a], ids[b], together ? 'with' : 'against')
test('opponents read across the row, arrows skip the diagonal and a meeting rewinds by one match', async ({
  page,
}) => {
  await page.goto('/?lang=en#demo/stats/rivals')
  if (page.viewportSize()!.width < 700)
    await page.getByRole('button', { name: 'Everybody', exact: true }).click()
  const grid = page.getByRole('group', { name: 'Win rate of the row against the column' })
  const homeCell = grid.locator('[data-cell="0/1"]')
  await expect(homeCell).toBeVisible()
  for (const [a, b] of [
    [0, 1],
    [1, 0],
    [5, 7],
    [2, 3],
  ]) {
    // The 44px grid paginates by column on small screens. Exercise both arrows.
    const pager = page.locator('.matrix-wrap')
    if (!(await grid.locator('[data-cell="' + a + '/' + b + '"]').count())) {
      const at = await grid.locator('[data-cell]').first().getAttribute('data-cell')
      const dir = Number(at!.split('/')[1]) < b ? 'Next' : 'Previous'
      await pager.getByRole('button', { name: dir, exact: true }).click()
    }
    const row = rows(a, b)
    const button = grid.getByRole('button', {
      name:
        players[a] +
        ' against ' +
        players[b] +
        ': ' +
        row.rate +
        '%, ' +
        row.total +
        (row.total === 1 ? ' match' : ' matches'),
      exact: true,
    })
    await expect(button).toBeVisible()
  }
  if (!(await homeCell.isVisible()))
    await page.locator('.matrix-wrap').getByRole('button', { name: 'Previous' }).click()
  const one = homeCell
  await one.focus()
  await one.press('ArrowDown')
  await expect(grid.locator('[data-cell="2/1"]')).toBeFocused()
  await page.keyboard.press('Enter')
  const row = rows(2, 1)
  const slider = page.getByRole('slider', { name: 'Go through the meetings' })
  await expect(slider).toHaveValue(String(row.total))
  await slider.press('Home')
  await expect(page.getByText('Meeting 1 of ' + row.total, { exact: true })).toBeVisible()
  await expect(page.locator('.stand-off .pile-drop')).toHaveCount(1)
  await slider.press('End')
  await expect(page.locator('.stand-off .pile-drop')).toHaveCount(row.total)
  await page
    .getByRole('button', { name: /Together/ })
    .last()
    .click()
  await expect(page).toHaveURL(/stats\/pair\//)
})
test('partner grid is symmetric, a real opponent narrows the matches, lift and carry use real records', async ({
  page,
}) => {
  await page.goto('/?lang=en#demo/stats/pairs')
  const grid = page.getByRole('group', { name: 'Win rate together' })
  const row = rows(1, 0, true)
  for (const id of ['0/1', '1/0']) {
    const btn = grid.locator('[data-cell="' + id + '"]')
    await expect(btn).toHaveAttribute(
      'aria-label',
      new RegExp(row.rate + '%, ' + row.total + (row.total === 1 ? ' match' : ' matches')),
    )
  }
  await grid.locator('[data-cell="1/0"]').click()
  await expect(
    page.getByText(row.wins + ' wins from ' + row.total + ' on the same side.', { exact: true }),
  ).toBeVisible()
  const select = page.getByRole('group', { name: 'Against which pair?' })
  const foe = select.getByRole('button').nth(1)
  await foe.click()
  await expect(foe).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.pair-lift')).toBeVisible()
  await page.getByRole('button', { name: 'Opposite', exact: true }).click()
  await expect(select.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/?lang=en#demo/stats/carry')
  await expect(page.locator('.lift-plot')).toBeVisible()
  const carrier = page.locator('.lift-scale .person-link').last()
  await expect(carrier).toBeVisible()
  await expect.poll(async () => (await carrier.boundingBox())?.width ?? 0).toBeGreaterThan(32)
  await carrier.click()
  await expect(page).toHaveURL(/player\//)
  await page.goBack()
  await page.getByRole('button', { name: 'Full report' }).click()
  await expect(page).toHaveURL(/stats\/pair\//)
})
test('team sort keeps the correct four, swapping ends flips the history, including sets and games', async ({
  page,
}) => {
  await page.goto('/?lang=en#demo/stats/teams')
  const first = series(games)[0]
  const blocks = page.locator('.team-counts')
  await expect(blocks).toBeVisible()
  const before = await blocks.locator('[data-total]').allTextContents()
  expect(before.length).toBe(4)
  expect(before.slice(0, 2).sort()).toEqual(
    [String(first.line.setsFor), String(first.line.setsAgainst)].sort(),
  )
  await blocks.getByRole('button', { name: 'Swap sides' }).click()
  expect(await blocks.locator('[data-total]').allTextContents()).toEqual([
    before[1],
    before[0],
    before[3],
    before[2],
  ])
  await page.getByRole('button', { name: 'Closest', exact: true }).click()
  await page.getByRole('button', { name: 'Latest', exact: true }).click()
  await page
    .getByRole('group', { name: 'Whose numbers?' })
    .getByRole('button', { name: players[3], exact: true })
    .click()
  for (const row of await page.locator('.lineups button[data-team]').allTextContents())
    expect(row).toContain(players[3])
})
