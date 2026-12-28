import { expect, test, type Locator } from '@playwright/test'
import { picture } from './readability'

// An SVG in an image keeps its own ink when the browser remaps the rail.
// Read both inks in the composited picture and the paint between the letters.
async function brandPaint(logo: Locator) {
  const png = await logo.screenshot({ scale: 'css', animations: 'disabled' })
  return logo.evaluate(async (node, data) => {
    const picture = new Image()
    picture.src = 'data:image/png;base64,' + data
    await picture.decode()
    const canvas = document.createElement('canvas')
    canvas.width = picture.width
    canvas.height = picture.height
    const context = canvas.getContext('2d')!
    context.drawImage(picture, 0, 0)
    const pixels = context.getImageData(0, 0, picture.width, picture.height).data
    const count = new Map<number, number>()
    for (let i = 0; i < pixels.length; i += 4) {
      const paint = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
      count.set(paint, (count.get(paint) ?? 0) + 1)
    }
    const [plate] = [...count].sort((a, b) => b[1] - a[1])[0]
    function luminance(rgb: number) {
      const [r, g, b] = [16, 8, 0].map((shift) => {
        const n = ((rgb >> shift) & 255) / 255
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
    }
    function sample(rgb: number) {
      const ratio = luminance(rgb) / luminance(plate)
      return { ink: rgb.toString(16), pixels: count.get(rgb) ?? 0, ratio: Math.max(ratio, 1 / ratio) }
    }
    return {
      rail: getComputedStyle(node.closest('.tab-dock')!).backgroundColor,
      plate: plate.toString(16).padStart(6, '0'),
      name: sample(0xf5f6ff),
      mark: sample(0xd8ff3e),
    }
  }, png.toString('base64'))
}

test('Desktop home mark stays readable with both system palettes', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not emulate forced colours.')
  await page.setViewportSize({ width: 1180, height: 900 })
  await page.goto('/#demo/stats')
  const link = page.getByRole('link', { name: 'Padel Riot home' })
  const logo = link.locator('img')
  await expect(logo).toBeInViewport()
  await logo.evaluate((node) => (node as HTMLImageElement).decode())
  for (const forcedColors of ['none', 'active'] as const) {
    for (const colorScheme of ['light', 'dark'] as const) {
      const width = colorScheme === 'light' ? 1180 : 1440
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ forcedColors, colorScheme, reducedMotion: 'reduce' })
      await expect
        .poll(() => page.evaluate(() => matchMedia('(forced-colors: active)').matches))
        .toBe(forcedColors === 'active')
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        colorScheme === 'light' ? 'day' : 'night',
      )
      await link.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      await expect(link).toBeFocused()
      await expect(link).toHaveCSS('forced-color-adjust', 'auto')
      await expect(link).not.toHaveCSS('outline-style', 'none')
      const paint = await brandPaint(logo)
      console.log('Home mark', width, forcedColors, colorScheme, JSON.stringify(paint))
      await picture(page, 'rail-' + forcedColors + '-' + colorScheme)
      expect.soft(paint.name.pixels).toBeGreaterThan(10)
      expect.soft(paint.mark.pixels).toBeGreaterThan(10)
      expect.soft(paint.name.ratio).toBeGreaterThanOrEqual(4.5)
      expect.soft(paint.mark.ratio).toBeGreaterThanOrEqual(3)
    }
  }
  await page.keyboard.press('Enter')
  const home = page.locator('.tab-dock').getByRole('button', { name: 'Home', exact: true })
  await expect(home).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Borrow our mates.' })).toBeVisible()
})
