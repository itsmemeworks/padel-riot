import { test, expect, type Page } from '@playwright/test'
import { fits } from './match-players'
import { checkLabel, contrastOverGrain, picture } from './readability'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function season(p: Page, hold = false) {
  await p.goto('/#demo/cups/start')
  await button(p, 'Start a Mini Cup').click()
  await button(p, 'Start it and tell everyone').click()
  if (hold) await p.clock.pauseAt(new Date(2028, 0, 10, 10, 1))
  await button(p, 'Finish season').click()
  await expect(p.locator('.season-board')).toContainText('8 of 8 played')
  if (hold) await expect(p.locator('.one-message .toast')).toHaveText('Demo results updated')
  await button(p, 'Champions').click()
}
test('the trophy opens once, always has a skip, and the honours follow the winner', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await season(page)
  await expect(button(page, 'Skip')).toBeVisible()
  await button(page, 'Skip').click()
  await expect(button(page, 'Watch it again')).toBeVisible()
  await expect(page.locator('.champion-room .court-scene img.court-plate')).toBeVisible()
  await expect(page.locator('.champion-room .champion-rain')).toHaveCount(0)
  await expect(page.locator('.champion-deck .person-link').first()).toBeVisible()
  await button(page, 'Close').first().click()
  await button(page, 'Champions').click()
  await expect(button(page, 'Watch it again')).toBeVisible()
  await expect(button(page, 'Skip')).toHaveCount(0)
  await button(page, 'Watch it again').click()
  await expect(button(page, 'Skip')).toBeVisible()
  await expect(page.locator('.champion-room[data-phase="winner"]')).toBeVisible({ timeout: 3500 })
  await expect(page.locator('.champion-rain img').first()).toBeAttached({ timeout: 2600 })
  await expect(button(page, 'Now the awards')).toBeVisible()
  await button(page, 'Now the awards').click()
  await expect(page.locator('.prize-focus')).toContainText('Cup champion')
  await page.keyboard.press('Space')
  await expect(button(page, 'Play')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.prize-track [aria-current]')).toHaveAttribute('data-at', '1')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/champions$/)
  await fits(page)
})
test('reduced motion starts paused, can choose the spoon, and a player opens without losing that award', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await season(page)
  await expect(button(page, 'Skip')).toHaveCount(0)
  await expect(page.locator('.champion-rain')).toHaveCount(0)
  const places = await page.locator('.champion-deck > div').evaluateAll((rows) =>
    rows.map((row) => ({
      place: row.firstElementChild?.textContent,
      bg: getComputedStyle(row).backgroundColor,
      name: row.querySelector('.player-label b')!.getBoundingClientRect().bottom,
      caption: row.querySelector('small')!.getBoundingClientRect().top,
    })),
  )
  for (const row of places) {
    expect.soft(row.bg === places[0].bg).toBe(row.place === '1')
    expect.soft(row.name).toBeLessThanOrEqual(row.caption + 1)
  }
  const awards = button(page, 'Now the awards')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const name of ['The whole table', 'Watch it again']) {
      await checkLabel(button(page, name), 'Cup link ' + colorScheme + ' ' + name)
    }
    const ratio = await contrastOverGrain(awards)
    console.log('Cup awards', colorScheme, ratio.toFixed(3))
    expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
  }
  await awards.click()
  await expect(button(page, 'Play')).toBeVisible()
  if (await button(page, 'See them all').isVisible()) await button(page, 'See them all').click()
  const current = page.locator('.prize-list button[aria-pressed=true]')
  await expect(current).toBeVisible()
  expect(await current.locator('small').evaluate((e) => getComputedStyle(e).color)).toBe(
    await current.evaluate((e) => getComputedStyle(e).color),
  )
  await page.locator('.prize-list button').last().click()
  await expect(page.locator('.prize-focus')).toContainText(/spoon/i)
  await fits(page)
  await page.locator('.prize-focus .person-link').first().click()
  await expect(page).toHaveURL(/\/player\//)
  await button(page, 'Back').first().click()
  await expect(page.locator('.prize-focus')).toContainText(/spoon/i)
  await expect(page.locator('button button')).toHaveCount(0)
  await fits(page)
})
test('a Cup export defaults to the top five, offers all eight, and never copies private squad details', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (s: string) => {
          document.documentElement.dataset.testCopy = s
          return Promise.resolve()
        },
      },
    })
  })
  await season(page)
  await button(page, 'Send the proof').click()
  const card = page.locator('.league-card img')
  await expect(card).toHaveJSProperty('naturalWidth', 1080)
  await expect(card).toHaveJSProperty('naturalHeight', 1080)
  const first = await card.getAttribute('alt')
  expect(first?.split('\n')).toHaveLength(7)
  await button(page, 'Tall, everyone').click()
  await expect(card).toHaveJSProperty('naturalHeight', 1920)
  const tall = await card.getAttribute('alt')
  expect(tall?.split('\n')).toHaveLength(10)
  expect(tall).not.toMatch(/Thursday Club|https?:|court 3|19:00|season 1/i)
  await page.getByRole('switch', { name: /names and faces/i }).click()
  await expect(card).toHaveJSProperty('naturalHeight', 1920)
  const secret = await card.getAttribute('alt')
  expect(secret).not.toMatch(/Maya|Jay|Zoe|Lumi|Finn|Max|Ruby|Liv|http|club/i)
  await button(page, 'Copy it as text').click()
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.testCopy)).toBe(secret)
  await fits(page)
  await button(page, 'Close').first().click()
  await expect(button(page, 'Watch it again')).toBeVisible()
})

test('a quick visit to Champions cannot put the previous success notice over Skip', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // Keep the simulation receipt alive on the table until we open Champions.
  await page.clock.install({ time: new Date(2028, 0, 10, 10) })
  await season(page, true)
  const skip = button(page, 'Skip')
  await expect(skip).toBeVisible()
  const accessible = await skip.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })
  expect(accessible).toBe(true)
  await skip.click({ timeout: 3500 })
  await expect(button(page, 'Watch it again')).toBeVisible()
  await expect(page.locator('.one-message .toast')).toHaveCount(0)
  await picture(page, 'skip-clear')
})

test('opening Champions retires the practice update before the spoon is shown', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: new Date(2028, 0, 10, 10) })
  await season(page, true)
  const message = page.locator('.one-message .toast')
  const spoon = page.locator('.champion-spoon')
  await expect(button(page, 'Watch it again')).toBeVisible()
  await expect(spoon).toContainText(/spoon/)
  await expect(message).toHaveCount(0)
  await picture(page, 'quiet-clear')
  await spoon.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(spoon).toBeInViewport({ ratio: 1 })
  await spoon.locator('.person-link').first().click()
  await expect(page).toHaveURL(/\/player\//)
  await button(page, 'Back').first().click()
  await expect(spoon).toBeVisible()
  await button(page, 'Close').first().click()
  await expect(page.locator('.season-board')).toContainText('8 of 8 played')
  await expect(message).toHaveCount(0)
})

test('changing motion back keeps the Cup settled until someone asks for a replay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install({ time: new Date(2028, 0, 10, 10) })
  await season(page, true)
  const room = page.locator('.champion-room')
  const replay = button(page, 'Watch it again')
  await expect(button(page, 'Skip')).toBeVisible()
  await page.clock.runFor(800)
  await expect(room).toHaveAttribute('data-phase', 'land')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(room).toHaveAttribute('data-short', 'true')
  await expect(replay).toBeVisible()
  await expect(room).toHaveAttribute('data-phase', 'done')
  await expect(room.locator('.champion-rain')).toHaveCount(0)
  await picture(page, 'trophy-quiet')

  // Remember every transition. A replay that finishes between two reads
  // would otherwise look identical to a ceremony that stayed still.
  await room.evaluate((el) => {
    const phases = [el.getAttribute('data-phase')]
    Reflect.set(el, 'cupPhases', phases)
    new MutationObserver(() => phases.push(el.getAttribute('data-phase'))).observe(el, {
      attributes: true,
      attributeFilter: ['data-phase'],
    })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(room).not.toHaveAttribute('data-short', 'true')
  await page.clock.runFor(2100)
  await picture(page, 'trophy-restored')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await expect(page.locator('[aria-describedby="riot-form-hint"]')).toHaveCount(0)
  const phases = await room.evaluate((el) => Reflect.get(el, 'cupPhases') as string[])
  expect(phases, 'only an explicit replay can restart the Cup').toEqual(['done'])
  await expect(button(page, 'Skip')).toHaveCount(0)
  await replay.click()
  await expect(button(page, 'Skip')).toBeVisible()
  await page.clock.runFor(2100)
  await expect(room).toHaveAttribute('data-phase', 'winner')
  await picture(page, 'trophy-again')
  await page.clock.runFor(1000)
  await expect(room.locator('.champion-rain img').first()).toBeAttached()
  await button(page, 'Skip').click()
  await expect(replay).toBeVisible()
  await expect(room.locator('.champion-rain')).toHaveCount(0)
})
