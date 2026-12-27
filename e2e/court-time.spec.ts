import { test, expect } from '@playwright/test'
import { players, fits } from './match-players'
import { picture } from './readability'

for (const timezoneId of ['Europe/London', 'America/New_York']) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId })
    test('the court zone is only in the detail or a visiting player’s caption', async ({
      browser,
      page,
    }) => {
      const s = await players(browser, page, 4)
      const away = timezoneId !== 'Europe/London'
      try {
        const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
        await s.via(0, '')
        const story = page.locator('.first-story')
        await expect(story.locator('h1')).toContainText('14:00')
        await picture(page, 'home')
        await expect.soft(story.locator('h1')).not.toContainText(/UK time|London/i)
        expect
          .soft(await story.locator('.night-lead').textContent())
          .toMatch(away ? /UK time/ : /Harbour/)
        if (!away) await expect.soft(story).not.toContainText('UK time')
        await s.via(0, 'match/' + game)
        const hook = page.locator('.night-hook')
        await expect(hook).toBeVisible()
        await picture(page, 'match')
        await expect.soft(hook.locator('h1')).not.toContainText(/UK time|London/i)
        if (away) {
          await expect.soft(hook.locator('.night-lead')).toContainText('UK time')
          await expect.soft(hook.locator('.your-time')).toContainText('New York')
        } else {
          expect.soft((await hook.innerText()).includes('UK time')).toBe(false)
          await expect(page.locator('.your-time')).toHaveCount(0)
        }
        await fits(page)
        await s.via(0, 'match/' + game + '/details')
        await expect(page.locator('.match-details')).toContainText('UK time')
        await picture(page, 'details')
        for (let i = 0; i < 4; i++) await s.act(i, { type: 'answer', game, yes: true })
        await s.via(0, 'match/' + game + '/pick')
        await expect(page.locator('.night-sheet, .night-panel, .pick-page').first()).toBeVisible()
        await picture(page, 'pick')
        await expect.soft(page.locator('h1:visible').first()).not.toContainText(/UK time|London/i)
        await fits(page)
      } finally {
        await s.cleanup()
      }
    })
  })
}
