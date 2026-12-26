import { expect, test } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { active, history, localTime } from '../shared/model'
import { record } from '../shared/stats'
import { fits } from './match-players'

test('the team picture is a keyboard route to one member, their season and back', async ({ page }) => {
  const g = makeDemo().group
  const n = Math.min(active(g).length, 10)
  await page.goto('/#demo/squad')
  const photo = page.locator('.club-photo')
  const coins = photo.getByRole('button')
  await expect(coins).toHaveCount(n, { timeout: 6000 })
  await expect(coins.first()).toBeVisible()
  const order = await coins.evaluateAll((b) => b.map((t) => t.getAttribute('data-seat')!))
  await coins.first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(coins.nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp('/squad/' + order[1] + '$'))
  const pane = page.locator('.club-person:visible')
  const who = g.players.find((p) => p.id === order[1])!
  await expect(pane.locator('h2')).toHaveText(who.courtName ?? who.name)
  await expect(pane).toContainText(who.name)
  const season = record(history(g), who.id)
  await expect(pane.locator('.club-victories strong')).toHaveText(String(season.wins))
  await pane.getByRole('button', { name: /See .*season/ }).click()
  await expect(page.locator('.pass-card')).toBeVisible()
  await page.goBack()
  await expect(pane).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/squad$/)
  await expect(coins.nth(1)).toBeVisible()
  await fits(page)
})

test('a full court has clear faces, working buttons and a readable key at large type', async ({
  page,
}) => {
  await page.goto('/#demo/squad')
  const coins = page.locator('.club-photo .court-aim')
  await expect(coins.first()).toBeVisible({ timeout: 6000 })
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    await expect
      .poll(() =>
        coins.evaluateAll((els) => {
          const boxes = els.map((b) => b.getBoundingClientRect())
          return boxes.every(
            ({ left, right, top, bottom, width, height }, i) =>
              width >= 43.9 &&
              height >= 43.9 &&
              left >= 0 &&
              right <= innerWidth &&
              boxes.every(
                (b, j) =>
                  i === j || b.left >= right || b.right <= left || b.top >= bottom || b.bottom <= top,
              ),
          )
        }),
      )
      .toBeTruthy()
    await fits(page)
  }
})

test('a crowd is in recent play order, eight at a time on a phone, with no imaginary form on a new card', async ({
  page,
}) => {
  const board = makeDemo(Date.now(), 10, 'Europe/London')
  const g = board.group
  g.name = 'M'.repeat(42)
  g.players = g.players.map((p, i) => ({
    ...p,
    name: 'X'.repeat(21) + String.fromCharCode(65 + i),
    courtName: 'Wwwww' + String.fromCharCode(97 + i),
  }))
  for (let i = 10; i < 24; i++) {
    const id = 'p' + i
    g.players.push({
      id,
      name: 'M'.repeat(21) + String.fromCharCode(65 + i),
      courtName: 'Samba' + String.fromCharCode(97 + i),
      colour: i % 16,
    })
    g.order.push(id)
  }
  const date = localTime(Date.now(), g.settings.timeZone).day
  await page.addInitScript(
    (data) => localStorage.setItem('riot:demo-v1', data),
    JSON.stringify({ board, day: date }),
  )
  await page.goto('/#demo/squad')
  const first = page.locator('.club-photo .court-aim')
  await expect(first).toHaveCount(10)
  const entry = page.locator('.club-extra [data-seat]')
  const narrow = (page.viewportSize()?.width ?? 390) < 768
  await expect(entry).toHaveCount(narrow ? 8 : 14)
  const last = (id: string) => history(g).find((m) => m.slots.includes(id))?.starts ?? -Infinity
  const line = await first.evaluateAll((els) => els.map((b) => (b as HTMLElement).dataset.seat!))
  expect(line).toEqual(
    g.players
      .slice()
      .sort((a, b) => last(b.id) - last(a.id))
      .slice(0, 10)
      .map((p) => p.id),
  )
  if (narrow) await page.getByRole('button', { name: 'Show everyone', exact: true }).click()
  await expect(entry).toHaveCount(14)
  await entry.last().click()
  const card = page.locator('.club-person:visible')
  await expect(card).toContainText('No matches yet')
  await expect(card.locator('.club-victories,.form-dots,.club-graph')).toHaveCount(0)
  await expect(card.locator('.club-identity')).toContainText(g.players[23].name)
  await fits(page)
})
