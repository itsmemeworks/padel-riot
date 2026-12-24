import { test, expect } from '@playwright/test'
import { players, fits } from './match-players'

test('the court and both teams survive an offline reload without alerts, and disappear on sign-out', async ({
  page,
  browser,
  context,
}) => {
  const s = await players(browser, page, 4)
  try {
    const game = (
      await s.act(0, {
        type: 'book',
        booking: { ...s.booking, link: 'https://app.playtomic.com/t/NoCache1' },
      })
    ).game!
    for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game, yes: true })
    await s.act(0, { type: 'lock', game, mode: 'rotation', friendly: true })
    await s.act(0, { type: 'pair', game })
    await page.addInitScript(() => {
      if ('Notification' in window)
        Object.defineProperty(Notification, 'requestPermission', {
          value: async () => {
            Reflect.set(window, 'asked', true)
            return 'denied'
          },
        })
    })
    await s.via(0, 'match/' + game)
    await expect(page.getByText(/Harbour/).first()).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(async () => Boolean((await navigator.serviceWorker?.getRegistration())?.active)),
      )
      .toBeTruthy()
    await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/')))).toBeTruthy()
    expect(await page.evaluate(() => Reflect.get(window, 'asked'))).toBeFalsy()
    const saved = await page.evaluate(async () => ({
      urls: await Promise.all(
        (await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)),
      ),
      view: localStorage.getItem('riot:offline'),
    }))
    expect(
      saved.urls.flat().some((u) => u.includes('/api/') || u.includes('#') || u.includes('NoCache1')),
    ).toBeFalsy()
    expect(saved.view).toContain('Harbour')
    expect(saved.view).not.toMatch(
      /NoCache1|requests|devices|notification|recovery|invite|predictions|message|photo|alias/i,
    )
    await context.setOffline(true)
    await page.reload()
    const schedule = page.locator('.offline-schedule')
    await expect(schedule).toBeVisible()
    for (const word of [
      'Nine Lobs',
      '14:00',
      'West',
      'Harbour',
      'Maya',
      'Mate 1',
      'Mate 2',
      'Mate 3',
      'Last updated',
    ])
      await expect(schedule).toContainText(word)
    await expect(schedule.getByRole('button', { name: 'Retry connection' })).toBeVisible()
    await expect(page.locator('form')).toHaveCount(0)
    await fits(page)
    const other = new URL('/#s/00000000-1111-2222-3333-444444444444/', s.paths).href
    await page.goto(other)
    await expect(schedule).toContainText('No matches saved')
    await expect(schedule).not.toContainText('Nine Lobs')
    const entry = new URL('/#app', s.paths).href
    await page.goto(entry)
    await page.reload()
    await expect(schedule).toContainText('Harbour')
    await context.setOffline(false)
    await expect(schedule).toHaveCount(0)
    await page.goto(s.paths + 'devices')
    await page.getByRole('button', { name: 'Sign out here', exact: true }).click()
    await page
      .getByRole('alertdialog', { name: 'Sign out here' })
      .getByRole('button', { name: 'Sign out here', exact: true })
      .click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('riot:offline'))).toBeNull()
    await context.setOffline(true)
    await page.reload()
    await expect(schedule).toContainText('No matches saved')
    await expect(page.locator('body')).not.toContainText('Harbour')
    await expect(page.locator('body')).not.toContainText('Nine Lobs')
  } finally {
    await context.setOffline(false)
    await s.cleanup()
  }
})
