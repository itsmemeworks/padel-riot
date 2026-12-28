import { test, expect } from '@playwright/test'
import { players } from './match-players'
import { picture } from './readability'

test('switching motion back on keeps the welcome ready for a first reply', async ({ page, browser }) => {
  const s = await players(browser, page, 5)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    const replies = async () => (await s.get()).group.games.find((m) => m.id === game)!.answers
    const initial = await replies()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(s.paths + 'start', { waitUntil: 'domcontentloaded' })
    const flow = page.locator('.gate-arrival .door-flow')
    await page.waitForFunction(
      () => document.querySelector('.gate-arrival .door-flow')?.getAttribute('data-stage') === '1',
      undefined,
      { timeout: 9000 },
    )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(flow).toHaveAttribute('data-stage', '3')
    const button = flow.getByRole('button', { name: /^I’m in for/ })
    await button.focus()
    await expect(button).toBeFocused()
    await flow.evaluate((el) => {
      new MutationObserver(() => {
        if (el.getAttribute('data-stage') !== '3') el.setAttribute('data-replayed', 'true')
      }).observe(el, { attributeFilter: ['data-stage'] })
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        }),
    )
    await picture(page, 'motion-restored')
    expect(await flow.getAttribute('data-replayed'), 'the welcome must stay open').toBeNull()
    expect(await flow.getAttribute('data-stage')).toBe('3')
    await expect(button).toBeFocused()
    await expect(flow.locator('.door-court button:enabled')).toHaveCount(5)
    expect(await replies()).toEqual(initial)
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await replies())[s.roster[0]]).toBe(true)
    await expect(page.getByRole('dialog')).toBeVisible()
  } finally {
    await s.cleanup()
  }
})
