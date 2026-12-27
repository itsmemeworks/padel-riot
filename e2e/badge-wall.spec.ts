import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { targets } from '../shared/stats'
import { fits, players } from './match-players'

test('the wall has all seven families, all 70 stable routes and no golden targets', async ({ page }) => {
  const { group, now } = makeDemo()
  const goals = targets(group, 'p0', now)
  await page.goto('/#demo/achievements/p0')
  const family = page.locator('.wall-shelf')
  await expect(family).toHaveCount(7)
  const keys = await page.locator('.wall-medal').evaluateAll((nodes) =>
    nodes.map((n) => ({
      id: n.getAttribute('data-key'),
      got: n.querySelector('.club-medal')?.getAttribute('data-want') === 'false',
    })),
  )
  expect(keys).toHaveLength(goals.length)
  for (const goal of goals) expect(keys).toContainEqual({ id: goal.key, got: goal.earned })
  const earned = goals.filter((x) => x.earned)
  await page.getByRole('group', { name: 'Show badges' }).getByRole('button', { name: 'Earned' }).click()
  await expect(page.locator('.wall-medal')).toHaveCount(earned.length)
  await page.locator('.wall-medal').last().click()
  const detail = page.locator('.medal-detail')
  await expect(detail.locator('.q-result')).toHaveCount(1)
  await detail.locator('.q-result button').click()
  await expect(page).toHaveURL(/match\//)
  await page.goBack()
  await expect(detail).toBeVisible()
  await fits(page)
})
test('pinning replaces a target, Undo restores the previous pin and close keeps the exact filter, scroll and focus', async ({
  page,
  isMobile,
}) => {
  await page.goto('/#demo/achievements/p0')
  await page.getByRole('button', { name: 'To get', exact: true }).click()
  const list = page.locator('.wall-medal')
  await list.last().scrollIntoViewIfNeeded()
  await list.last().click()
  const d = page.locator('.medal-detail')
  const next = await d.getAttribute('data-key')
  await d.getByRole('button', { name: 'Chase this one' }).click()
  await expect(d.getByRole('button', { name: 'Stop chasing it' })).toBeVisible()
  await d.getByRole('button', { name: 'Undo' }).click()
  await expect(d.getByRole('button', { name: 'Chase this one' })).toBeVisible()
  await d.getByRole('button', { name: 'Chase this one' }).click()
  await expect(d.getByRole('button', { name: 'Stop chasing it' })).toBeVisible()
  if (isMobile) {
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(list.last()).toBeInViewport()
    await expect(list.last()).toBeFocused()
  }
  await page.locator('.tab-bar button').first().click()
  await expect(page.locator('.home-target')).toHaveAttribute('data-key', next!)
  await expect(page.locator('.home-target .club-medal')).toHaveAttribute('data-want', 'true')
  await page.locator('.home-target').click()
  await expect(d).toHaveAttribute('data-key', next!)
})
test('someone else’s medal shows my progress without offering to pin theirs', async ({ page }) => {
  await page.goto('/#demo/achievements/p1/69')
  const d = page.locator('.medal-detail')
  await expect(d).toBeVisible()
  await expect(d.getByRole('button', { name: 'Chase this one' })).toHaveCount(0)
  await d.getByRole('button', { name: 'See how close you are' }).click()
  await expect(page).toHaveURL(/achievements\/p0\/69/)
  await fits(page)
})
test('a new squad has an empty filter, clear controls, and no owners yet', async ({ page, browser }) => {
  const s = await players(browser, page, 1)
  try {
    await s.via(0, 'achievements/' + s.roster[0])
    await page
      .getByRole('group', { name: 'Show badges' })
      .getByRole('button', { name: 'Earned' })
      .click()
    await expect(page.locator('.wall-medal')).toHaveCount(0)
    await page.getByRole('button', { name: 'Show all 70' }).click()
    await expect(page.locator('.wall-medal')).toHaveCount(70)
    await page.locator('.wall-medal').first().click()
    await expect(page.locator('.medal-detail')).toContainText('Nobody yet')
    await fits(page)
  } finally {
    await s.cleanup()
  }
})
test('a batch of new badges celebrates once, rarest first and with a reduced-motion alternative', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const k = 'riot:earned:sample:p0'
  const { group, now } = makeDemo()
  const own = targets(group, 'p0', now).filter((x) => x.earned)
  const counts = group.players.map((p) => targets(group, p.id, now))
  const holders = (i: number) => counts.filter((goals) => goals[i].earned).length
  const missing = [...own].sort((a, b) => holders(a.art) - holders(b.art))
  await page.goto('/#demo/home')
  await expect
    .poll(() => page.evaluate((k) => localStorage.getItem(k), k))
    .toBe(own.map((t) => t.key).join(','))
  await page.evaluate(
    ([key, seen]) => localStorage.setItem(key, seen),
    [
      k,
      missing
        .slice(1, -1)
        .map((q) => q.key)
        .join(','),
    ],
  )
  await page.reload()
  const moment = page.locator('dialog.medal-moment')
  await expect(moment).toBeVisible()
  await expect(moment.getByRole('heading')).toHaveText(missing[0].title)
  await expect(moment.locator('.club-medal')).toHaveCSS('animation-name', 'none')
  await expect(moment).toContainText('See the other 1')
  await page.keyboard.press('Escape')
  await expect(moment).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.home-target')).toBeVisible()
  await expect(moment).toHaveCount(0)
})
