import { expect, test, type Locator } from '@playwright/test'
import { picture } from './readability'

// Sample the track and thumb after the browser has applied the system palette.
async function switchPaint(toggle: Locator, on: boolean) {
  const track = toggle.locator('.switch')
  await expect(track).toHaveCSS('forced-color-adjust', 'auto')
  await expect(track).toHaveCSS('width', '46px')
  await expect(track).toHaveCSS('height', '27px')
  const png = await track.screenshot({ scale: 'css', animations: 'disabled' })
  return track.evaluate(
    async (_, { data, on }) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      function light(x: number, y: number) {
        const [r, g, b] = Array.from(ctx.getImageData(x, y, 1, 1).data, (v) => {
          const n = v / 255
          return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
      }
      // A reversed or missing thumb must fail even if the outer ring is visible.
      return [11, 13, 15].map((y) => {
        const clear = light(on ? 13 : 32, y)
        const ratio = (x: number) => Math.max(light(x, y) / clear, clear / light(x, y))
        return { left: ratio(1), right: ratio(45), thumb: ratio(on ? 32 : 13) }
      })
    },
    { data: png.toString('base64'), on },
  )
}

test('System colours show the review switch and its position in both palettes', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'WebKit does not emulate forced colours.')
  await page.goto('/#demo/stats')
  const review = page.getByRole('switch', { name: /Count results still in review/ })
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, forcedColors: 'active', reducedMotion: 'reduce' })
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      colorScheme === 'light' ? 'day' : 'night',
    )
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
    await review.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    for (const on of [false, true]) {
      await expect(review).toBeFocused()
      await expect(review).toHaveAttribute('aria-checked', String(on))
      await expect(review).not.toHaveCSS('outline-style', 'none')
      const samples = await switchPaint(review, on)
      console.log('Review switch', colorScheme, on, JSON.stringify(samples))
      await picture(page, 'review-' + colorScheme + (on ? '-on' : '-off'))
      for (const point of samples) {
        expect.soft(Math.min(point.left, point.right, point.thumb)).toBeGreaterThanOrEqual(3)
      }
      await page.keyboard.press('Space')
    }
    await expect(review).toHaveAttribute('aria-checked', 'false')
  }
})
