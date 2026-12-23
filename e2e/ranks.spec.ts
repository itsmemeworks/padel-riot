import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { leaderboard } from '../shared/stats'
test('ranking chart follows players, honours debut dates and exports the exact selected frame', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const g = makeDemo().group
  const games = history(g)
  await page.goto('/?lang=en#demo/stats')
  const panel = page.getByRole('region', { name: 'Ranking replay' })
  const places = panel.locator('.rank-faces button')
  const slider = panel.getByRole('slider', { name: 'Ranking history' })
  const chart = panel.locator('.rank-trails')
  const star = panel.locator('.spotlight')
  const mobile = info.project.name === 'mobile'
  await expect(slider).toHaveValue('96')
  await expect(places).toHaveCount(g.players.length)
  await panel
    .locator('.sprint')
    .evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await (mobile ? star : panel.locator('.sprint')).screenshot({
    path: info.outputPath('rank-frame.png'),
  })
  await slider.press('Home')
  await expect(places).toHaveCount(4)
  const before = g.players.find((p) => !games.at(-1)!.slots.includes(p.id))!
  await panel.getByRole('button', { name: 'Follow ' + before.name, exact: true }).click()
  await expect(chart).toContainText('before first match')
  await expect(panel.locator('.stat-share')).toHaveCount(0)
  await slider.press('End')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveValue('95')
  await expect(panel.getByRole('slider', { name: 'Rankings after match' })).toHaveValue('95')
  const rows = leaderboard(g.players, games.slice(1))
  const target = rows[2]
  const name = g.players.find((p) => p.id === target.id)!.name
  const positions = Array.from(
    { length: 95 },
    (_, k) =>
      leaderboard(g.players, games.slice(-k - 1))
        .filter((p) => p.total)
        .findIndex((p) => p.id === target.id) + 1,
  )
  await panel.getByRole('button', { name: name + ' · #3', exact: true }).click()
  await expect(panel.locator('.spot-rank')).toHaveText('#3')
  const best = Math.min(...positions.filter(Boolean))
  const leads = positions.filter((p) => p === 1).length
  const held = 94 - positions.findLastIndex((p) => p !== 3)
  await expect(panel.locator('.rank-readout b')).toHaveText(['#' + best, '' + leads, '' + held])
  await panel.getByRole('button', { name: 'Share card', exact: true }).click()
  const img = panel.locator('.poster-image img')
  await expect(img).toHaveAttribute('alt', /Match 95 of 96/)
  expect(await img.getAttribute('alt')).toContain(name)
  await panel.locator('.rank-switch button').last().click()
  await expect(panel.locator('.spot-chart > svg[role="img"]')).toBeVisible()
  await expect(panel.locator('.spot-rank')).toHaveText('#3')
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBeTruthy()
})
