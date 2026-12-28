import { expect, test, type Locator } from '@playwright/test'
import { picture } from './readability'

async function trend(chart: Locator) {
  await expect(chart).toBeVisible()
  const colours = await chart.locator('svg').evaluate((node) => {
    const style = (selector: string) => getComputedStyle(node.querySelector(selector)!)
    return {
      text: getComputedStyle(node).color,
      curve: style('path').stroke,
      results: [
        ...new Set(Array.from(node.querySelectorAll('rect'), (mark) => getComputedStyle(mark).fill)),
      ],
      point: style('circle').fill,
      rim: style('circle').stroke,
    }
  })
  expect.soft(colours.curve).toBe(colours.text)
  expect.soft(colours.results).toEqual([colours.text])
  expect.soft(colours.point).toBe(colours.text)
  expect.soft(colours.rim).not.toBe(colours.point)
  const match = chart.getByRole('slider')
  await match.press('Home')
  await expect(match).toHaveAttribute('aria-valuetext', /Match 1 of \d+.*%/)
  await match.press('ArrowRight')
  await expect(match).toHaveAttribute('aria-valuetext', /Match 2 of \d+.*%/)
}

for (const scheme of ['light', 'dark'] as const) {
  test(
    'player trends and the chosen lane follow the ' + scheme + ' system palette',
    async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'Forced colours are checked in Chromium and Firefox.')
      await page.emulateMedia({
        forcedColors: 'active',
        colorScheme: scheme,
        reducedMotion: 'reduce',
      })
      await page.setViewportSize({ width: 1180, height: 900 })
      await page.goto('/?lang=en#demo/stats')
      await expect(page.locator('.lanes')).toBeVisible()
      expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
      const row = page.locator('.lane').filter({ hasText: 'Zoe' })
      await row.press('Enter')
      await expect(row).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.q-report h2')).toHaveText('Zoe')
      await row.press('Tab')
      await expect(row).not.toBeFocused()
      await expect.soft(row).toHaveCSS('outline-style', 'solid', { timeout: 1000 })
      await expect
        .soft(row.locator('.lane-meter b'))
        .toHaveCSS('text-decoration-line', 'underline', { timeout: 1000 })
      await picture(page, 'league-selection-' + scheme)
      const scrub = page.locator('.q-drag')
      await scrub.scrollIntoViewIfNeeded()
      await expect
        .soft(scrub.locator('.q-ribbon'))
        .toHaveCSS('border-top-style', 'solid', { timeout: 1000 })
      await picture(page, 'replay-track-' + scheme)
      await trend(page.locator('.q-report .q-chart'))
      await picture(page, 'league-trend-' + scheme)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/?lang=en#demo/player/p0')
      await trend(page.locator('.player-form .q-chart'))
      await picture(page, 'player-trend-' + scheme)
    },
  )
}
