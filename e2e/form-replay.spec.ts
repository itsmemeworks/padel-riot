import { expect, test } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { history } from '../shared/model'
import { connections } from '../shared/season'
import { record } from '../shared/stats'

test('the chart and head-to-head results follow exactly the matches already played', async ({
  page,
}) => {
  // The wider race shows the player sheet next to the lanes.
  await page.setViewportSize({ width: 1120, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=en#demo/stats')
  const g = makeDemo().group
  const all = history(g)
  const replay = page.getByRole('slider', { name: 'Rankings after match' })
  const sheet = page.locator('.q-report')
  const chart = sheet.locator('.q-chart')
  const form = chart.getByRole('slider')
  const ribbon = page.locator('.q-scrub .q-ribbon')
  await page.locator('.lane').filter({ hasText: 'Jay' }).click()
  await expect(sheet.locator('h2')).toHaveText('Jay')
  const raceColours = await ribbon.innerHTML()
  const check = async (count: number) => {
    await expect(replay).toHaveValue(String(count))
    const games = all.slice(-count)
    const played = record(games, 'p2').played
    const meet = record(games, 'p0', 'p2', 'against')
    const against = sheet.locator('.q-line.spread').filter({ hasText: 'You against Jay' })
    if (meet.total) await expect(against).toContainText(meet.wins + '–' + meet.losses)
    else await expect(against).toHaveCount(0)
    const cards = [true, false].flatMap((paired) => {
      const other = connections(games, g.players, 'p2', paired).highlight
      return other ? [g.players.find((p) => p.id === other.other)!.name] : []
    })
    await expect(sheet.locator('.q-twins .player-label')).toHaveText(cards)
    await expect(chart.locator('rect')).toHaveCount(played.length)
    if (played.length) await expect(form).toHaveAttribute('max', String(played.length))
    else await expect(form).toHaveCount(0)
    expect(await ribbon.innerHTML()).toBe(raceColours)
  }
  await replay.press('Home')
  await check(1)
  const first =
    all
      .slice()
      .reverse()
      .findIndex((m) => m.slots.includes('p2')) + 1
  for (let i = 1; i < first; i++) await replay.press('ArrowRight')
  await check(first)
  await expect(chart.locator('circle')).toHaveAttribute('cx', '196')
  await replay.press('End')
  await check(all.length)
  const path = await chart.locator('path').getAttribute('d')
  await form.press('Home')
  await expect(chart.locator('circle')).toHaveAttribute('cx', '6')
  await form.press('ArrowRight')
  const pinned = await form.getAttribute('aria-valuetext')
  expect(pinned).toContain('Match 2 of')
  expect(await chart.locator('path').getAttribute('d')).toBe(path)
  await replay.press('ArrowLeft')
  await replay.press('ArrowLeft')
  await check(all.length - 2)
  await replay.press('End')
  await expect(form).toHaveAttribute('aria-valuetext', pinned!)
  expect(await chart.locator('path').getAttribute('d')).toBe(path)
})
