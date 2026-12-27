import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { leaderboard } from '../shared/stats'
test('the self-hosted replay follows the selected player and honours debut dates', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const g = makeDemo().group
  const games = history(g)
  await page.goto('/?lang=en#replay')
  const panel = page.locator('#replay')
  await panel.getByRole('button', { name: 'Ranking history', exact: true }).click()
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
  await panel.locator('.rank-switch button').last().click()
  await expect(panel.locator('.spot-chart > svg[role="img"]')).toBeVisible()
  await expect(panel.locator('.spot-rank')).toHaveText('#3')
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBeTruthy()
})

test('a shared league frame identifies the selected match and follows its standings', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=en#demo/stats')
  const slider = page.getByRole('slider', { name: 'Rankings after match' })
  await expect(slider).toHaveValue('96')
  const g = makeDemo().group
  const past = history(g)
  await slider.press('ArrowLeft')
  for (const n of [95, 94]) {
    await expect(slider).toHaveValue(String(n))
    await page.getByRole('button', { name: 'Share', exact: true }).click()
    const sheet = page.getByRole('dialog')
    const img = sheet.locator('.q-print img')
    await expect(img).toHaveAttribute('alt', new RegExp('Match ' + n + ' of 96'))
    const alt = await img.getAttribute('alt')
    const order = leaderboard(g.players, past.slice(-n)).filter((row) => row.total)
    let ix = -1
    for (const row of order) {
      const person = g.players.find((p) => p.id === row.id)!
      const pos = alt!.indexOf((person.courtName || person.name) + ' · ', ix + 1)
      expect(pos).toBeGreaterThan(ix)
      ix = pos
    }
    await sheet.getByRole('switch', { name: /Names/ }).click()
    await expect(img).toHaveAttribute('alt', /Player 1/)
    await expect(img).toHaveAttribute('alt', new RegExp('Match ' + n + ' of 96'))
    await sheet.getByRole('switch', { name: /Names/ }).click()
    await page.keyboard.press('Escape')
    await slider.press('ArrowLeft')
  }
})
