import { sandboxClipboard, clipboard } from './entry'
import { expect, test } from '@playwright/test'
import { fits, players } from './match-players'

test('a friend joins, gets approval and reconnects once on a new device', async ({ browser, page }) => {
  const s = await players(browser, page, 1)
  const context = { viewport: page.viewportSize(), locale: 'en-GB', reducedMotion: 'reduce' } as const
  const friend = await browser.newPage(context)
  const fresh = await browser.newPage(context)
  try {
    await sandboxClipboard(page)
    await friend.goto(s.invitation)
    await expect(friend.getByRole('heading', { name: /Maya wants you in\./ })).toBeVisible()
    await expect(friend.locator('body')).not.toContainText(s.booking.venue)
    await friend.locator('input[autocomplete=name]').fill('Zoe')
    await friend.getByRole('button', { name: 'Ask to join', exact: true }).click()
    await expect(friend.getByRole('button', { name: /Maya not sure/ })).toBeVisible()
    await friend.reload()
    await expect(friend.getByRole('button', { name: /Maya not sure/ })).toBeVisible()
    await expect(friend.locator('.big-code')).toBeHidden()
    await fits(friend)

    await s.via(0, 'requests')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('Let Zoe in').click()
    await expect(friend.getByRole('heading', { name: /You’re in, Zoe/ })).toBeVisible({
      timeout: 15000,
    })
    const origin = new URL(s.paths).origin
    const board = origin + '/api/riot?group=' + s.group
    expect((await friend.request.get(board)).status()).toBe(200)
    await s.via(0, 'admin/members')
    await page.locator('.member-controls .member-choice').filter({ hasText: 'Zoe' }).click()
    await page.locator('[data-member=reconnect]').click()
    await button('Make a private link').click()
    await button('Copy link').click()
    const link = await clipboard(page)
    expect(new URL(link).origin).toBe(origin)

    await fresh.goto(link)
    await expect(fresh.getByRole('heading', { name: 'Is this you?' })).toBeVisible()
    await expect(fresh.getByRole('button', { name: 'Bring my profile back' })).toBeDisabled()
    await fresh.getByRole('checkbox', { name: 'This is my profile' }).check()
    await fresh.locator('form button.primary').first().click()
    await expect(fresh.getByRole('heading', { name: 'Welcome back, Zoe.' })).toBeVisible()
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
