import { test, expect, type Locator } from '@playwright/test'
import { shift } from '../shared/model'
import { players } from './match-players'
import { contrast, picture } from './readability'

async function readable(button: Locator, label: string) {
  const ratio = await contrast(button)
  const ink = await button.evaluate((el) => {
    const { color, backgroundColor } = getComputedStyle(el)
    return [color, backgroundColor]
  })
  console.log('Booking controls', label, ratio, ...ink)
  expect.soft(ratio, label).toBeGreaterThanOrEqual(4.5)
}

async function hover(button: Locator, label: string) {
  await button.hover()
  await button.evaluate(async (el) => {
    await Promise.allSettled(el.getAnimations().map((animation) => animation.finished))
  })
  expect(await button.evaluate((el) => el.matches(':hover'))).toBe(true)
  await readable(button, label)
}

// The incoming and outgoing selections must change ink and fill together.
async function switchLength(row: Locator, label: string) {
  const ninety = row.getByRole('button', { name: '90 min', exact: true })
  const hour = row.getByRole('button', { name: '1 hour', exact: true })
  await expect(ninety).toHaveAttribute('aria-pressed', 'true')
  await row.evaluate((el) => {
    const observer = new MutationObserver(() => {
      for (const animation of el.getAnimations({ subtree: true })) {
        if ('transitionProperty' in animation && animation.transitionProperty === 'background-color') {
          animation.pause()
          animation.currentTime = 0
        }
      }
      observer.disconnect()
    })
    observer.observe(el, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] })
  })
  await hour.press('Space')
  await expect(hour).toHaveAttribute('aria-pressed', 'true')
  await expect(hour).toBeFocused()
  await readable(hour, label + ' selected')
  await readable(ninety, label + ' deselected')
  await row.evaluate((el) => el.getAnimations({ subtree: true }).forEach((a) => a.finish()))
  await hover(hour, label + ' selected hover')
  await hover(ninety, label + ' deselected hover')
  await ninety.press('Space')
  await expect(ninety).toHaveAttribute('aria-pressed', 'true')
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(
    'Booking choices stay readable under a pointer and on selection in ' + colorScheme,
    async ({ browser, page }) => {
      test.skip(test.info().project.name !== 'desktop', 'Requires a hover-capable pointer.')
      const s = await players(browser, page, 5)
      try {
        const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
        const enter = async (route: string) => {
          await s.via(0, route)
          await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' })
          await expect(page.locator('html')).toHaveAttribute(
            'data-theme',
            colorScheme === 'light' ? 'day' : 'night',
          )
        }
        const venue = page.getByRole('button', { name: 'Somewhere else', exact: true })
        const rows = async (label: string) => {
          await hover(
            page.locator('.ask-dates button:enabled[aria-pressed=false]').first(),
            label + ' calendar',
          )
          await hover(page.locator('.big-clock button').first(), label + ' earlier')
          await hover(page.locator('.big-clock button').last(), label + ' later')
          await hover(page.locator('.when-finish'), label + ' finish')
          await hover(page.locator('.when-zone summary'), label + ' zone')
          await hover(
            page.locator('.time-picks button[aria-pressed=false]').first(),
            label + ' duration',
          )
          await hover(
            page
              .locator('.when-place .when-picks')
              .getByRole('button', { name: '1', exact: true })
              .first(),
            label + ' court',
          )
          await hover(venue, label + ' venue')
          await picture(page, label + '-venue')
        }
        await s.act(0, {
          type: 'ask',
          booking: { ...s.booking, day: shift(s.booking.day, 1), court: '' },
        })
        const poll = (await s.get()).group.polls![0]
        await enter('ask/detail/' + poll.id)
        await hover(page.locator('.when-reply button').first(), 'available')
        await hover(page.locator('.when-reply button').last(), 'unavailable')
        await picture(page, 'replies')
        await enter('edit/' + game)
        await rows('edit')
        await switchLength(page.locator('.time-picks'), 'edit')
        await page.setViewportSize({ width: 650, height: 900 })
        await hover(page.locator('.date-strip button[aria-pressed=false]').first(), 'date strip')
        await hover(page.locator('.date-strip button[aria-expanded]'), 'more dates')
        await picture(page, 'date-strip')
        await page.setViewportSize({ width: 1440, height: 900 })
        await enter('book')
        await page.getByRole('button', { name: /^Type it in/ }).click()
        await rows('new')
        await switchLength(page.locator('.time-picks'), 'new')
      } finally {
        await s.cleanup()
      }
    },
  )
}
