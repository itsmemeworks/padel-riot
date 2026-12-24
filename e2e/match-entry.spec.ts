import { expect, test } from '@playwright/test'
import { fits, players } from './match-players'

test('a friend joins, gets approval and reconnects once on a new device', async ({ browser, page }) => {
  const s = await players(browser, page, 1)
  const context = { viewport: page.viewportSize(), locale: 'en-GB', reducedMotion: 'reduce' } as const
  const friend = await browser.newPage(context)
  const fresh = await browser.newPage(context)
  try {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
    )
    await friend.goto(s.invitation)
    await expect(friend.getByRole('heading', { name: /Maya wants you in Nine Lobs/ })).toBeVisible()
    await expect(friend.locator('body')).not.toContainText(s.booking.venue)
    await friend.locator('input[autocomplete=nickname]').fill('Zoe')
    await friend.getByRole('button', { name: 'Join Nine Lobs', exact: true }).click()
    await expect(friend.getByText('Show my code')).toBeVisible()
    await friend.reload()
    await expect(friend.getByText('Show my code')).toBeVisible()
    await expect(friend.locator('.big-code')).toBeHidden()
    await fits(friend)

    await s.via(0, 'admin')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Approve').click()
    await expect(friend.getByRole('heading', { name: /You’re in, Zoe/ })).toBeVisible({
      timeout: 15000,
    })
    const origin = new URL(s.paths).origin
    const board = origin + '/api/riot?group=' + s.group
    expect((await friend.request.get(board)).status()).toBe(200)
    await button('Reconnect Zoe').click()
    await button('Create private link').click()
    await button('Copy link').click()
    const link = await page.getByLabel('Text to share').inputValue()
    expect(new URL(link).origin).toBe(origin)

    await fresh.goto(link)
    await expect(fresh.getByRole('heading', { name: 'Recover access' })).toBeVisible()
    await fresh.locator('form button.primary').first().click()
    await expect(fresh.getByRole('heading', { name: 'Save your private link.' })).toBeVisible()
    await fits(fresh)
    expect((await fresh.request.get(board)).status()).toBe(200)
    expect((await friend.request.get(board)).status()).toBe(403)
    const replay = await friend.request.post(origin + '/api/riot', {
      headers: { 'X-Riot': '1', origin },
      data: { op: 'recover', group: s.group, token: link.split('/').pop() },
    })
    expect(replay.status()).toBe(403)
    expect((await s.get()).group.players.filter((p) => p.name === 'Zoe')).toHaveLength(1)
  } finally {
    await Promise.allSettled([fresh.close(), friend.close()])
    await s.cleanup()
  }
})
