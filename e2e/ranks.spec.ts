import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { leaderboard, leaguePlaces } from '../shared/stats'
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
  await expect(slider).toHaveValue('1')
  await expect(places).toHaveCount(0)
  const race = panel.getByRole('slider', { name: 'Rankings after match' })
  const follow = (name: string) => panel.getByRole('button', { name: 'Follow ' + name, exact: true })
  const first = g.players.find((p) => p.id === games.at(-1)!.slots[0])!
  await follow(first.name).click()
  await expect.soft(star.locator('.spot-rank')).toHaveText('–')
  await expect.soft(follow(first.name)).toHaveAccessibleDescription('1 match played')
  await expect.soft(chart).toContainText('A place means nothing until you’ve played five.')
  await expect.soft(slider).toHaveAttribute('aria-valuetext', /1 match played/)
  await expect.soft(race).not.toHaveAttribute('aria-valuetext', /leads/)
  await expect.soft(panel.locator('.sprint-row.ahead, .rank-change .lucide-crown')).toHaveCount(0)
  await star.screenshot({ path: info.outputPath('before-qualification.png') })
  const before = g.players.find((p) => !games.at(-1)!.slots.includes(p.id))!
  await follow(before.name).click()
  await expect(follow(before.name)).toHaveAccessibleDescription('before first match')
  await expect(chart).toContainText('before first match')
  await expect(panel.locator('.stat-share')).toHaveCount(0)
  const table = (n: number) => leaderboard(g.players, games.slice(-n))
  const after = (n: number) => leaguePlaces(g.players, table(n))
  const fifthGame = games.filter((m) => m.slots.includes(first.id)).at(-5)!
  const fifth = games.length - games.indexOf(fifthGame)
  await follow(first.name).click()
  for (let n = 2; n < fifth; n++) await slider.press('ArrowRight')
  await expect(slider).toHaveValue(String(fifth - 1))
  await expect(star.locator('.spot-rank')).toHaveText('–')
  await expect(follow(first.name)).toHaveAccessibleDescription('4 played')
  await slider.press('ArrowRight')
  await expect(slider).toHaveValue(String(fifth))
  const debut = after(fifth).get(first.id)!
  expect(debut).toBeGreaterThan(0)
  await expect(star.locator('.spot-rank')).toHaveText('#' + debut)
  await expect(follow(first.name)).toHaveAccessibleDescription(new RegExp('^Rank ' + debut + ','))
  await expect(places).toHaveCount(after(fifth).size)
  await star.screenshot({ path: info.outputPath('after-qualification.png') })
  await slider.press('End')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveValue('95')
  await expect(race).toHaveValue('95')
  const rows = table(95)
  const target = rows[2]
  const name = g.players.find((p) => p.id === target.id)!.name
  const positions = Array.from({ length: 95 }, (_, k) => after(k + 1).get(target.id) ?? 0)
  const rank = positions.at(-1)!
  expect(rank).toBeGreaterThan(0)
  await panel.getByRole('button', { name: name + ' · #' + rank, exact: true }).click()
  await expect(panel.locator('.spot-rank')).toHaveText('#' + rank)
  const best = Math.min(...positions.filter(Boolean))
  const leads = positions.filter((p) => p === 1).length
  const held = 94 - positions.findLastIndex((p) => p !== rank)
  await expect(panel.locator('.rank-readout b')).toHaveText(['#' + best, '' + leads, '' + held])
  await panel.locator('.rank-switch button').last().click()
  await expect(panel.locator('.spot-chart > svg[role="img"]')).toBeVisible()
  await expect(panel.locator('.spot-rank')).toHaveText('#' + rank)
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
