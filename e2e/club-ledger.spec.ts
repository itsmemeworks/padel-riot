import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { leaderboard, tips } from '../shared/stats'
import { matchRecords, months } from '../shared/season'
const g = makeDemo().group
const games = history(g)
test('the record book credits all holders and opens every matching scorecard', async ({ page }) => {
  await page.goto('/?lang=en#demo/stats/records')
  const list = page.locator('.record-holder')
  await expect(list).toHaveCount(8)
  const rows = leaderboard(g.players, games)
  const keys = [
    'peak',
    'worst',
    'comebacks',
    'deciders',
    'clean',
    'tiebreaks',
    'bagels',
    'minutes',
  ] as const
  for (const [i, key] of keys.entries()) {
    const max = Math.max(...rows.map((r) => r[key]))
    const best = rows.filter((r) => r[key] === max && max > 0)
    const row = list.nth(i)
    await expect(row.locator('button.person-link')).toHaveCount(best.length)
    if (key !== 'minutes') await expect(row.locator('.night-number')).toHaveText(max ? String(max) : '–')
  }
  const long = matchRecords(games).longest
  const proof = page.locator('.record-case').first()
  await proof.getByRole('button').first().click()
  await expect(proof.locator('.q-result')).toHaveCount(Math.min(long.leaders.length, 2))
  await proof.locator('.q-result').first().getByRole('button').click()
  await expect(page).toHaveURL(/match\//)
})
test('months track real standings from the first to the last table and keep their own player selection', async ({
  page,
}) => {
  await page.goto('/?lang=en#demo/stats/months')
  const weeks = months(games, g.players)
  const list = page.locator('.months-grid button[data-month]')
  await expect(list).toHaveCount(weeks.length)
  await expect(list.last()).toHaveAttribute('aria-pressed', 'true')
  await list.first().focus()
  await list.first().press('Enter')
  const earliest = weeks.at(-1)!
  await expect(list.first()).toHaveAttribute('data-month', earliest.month)
  await expect(list.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.month-row').first()).toContainText(earliest.rows[0].rate + '%')
  await list.first().press('ArrowRight')
  await expect(list.nth(1)).toBeFocused()
})
test('prediction points are from closed calls, with an independent sitting-out league', async ({
  page,
}) => {
  await page.goto('/?lang=en#demo/stats/guess')
  const list = page.locator('.prediction-lines >button')
  for (const only of [false, true]) {
    const rows = tips(g.players, games, only).filter((r) => r.total)
    if (only) await page.getByRole('button', { name: 'Sitting out' }).click()
    await expect(list).toHaveCount(rows.length)
    if (!rows.length) continue
    await expect(list.first().locator('.night-number').last()).toHaveText(String(rows[0].points))
    await list.first().click()
    await expect(page.locator('.q-tips-chart')).toBeVisible()
    await expect(page.locator('.q-tips-chart i')).toHaveCount(Math.min(40, rows[0].total))
  }
})
