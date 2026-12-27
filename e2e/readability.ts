import { type Locator, type Page, test } from '@playwright/test'

// Resolve CSS variables, colour mixes and alpha over the real surfaces behind
// a label. Read the browser’s composited sRGB rather than assuming opaque RGB.
export async function contrast(label: Locator) {
  return label.evaluate((node) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')!
    function paint(color: string) {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
    }
    function luminance() {
      const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (v) => {
        const n = v / 255
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const surfaces: string[] = []
    for (let p: Element | null = node; p; p = p.parentElement)
      surfaces.unshift(getComputedStyle(p).backgroundColor)
    paint('white')
    surfaces.forEach(paint)
    const bg = luminance()
    paint(getComputedStyle(node).color)
    const fg = luminance()
    return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05)
  })
}

export async function picture(page: Page, name: string) {
  if (!test.info().config.metadata.screenshots) return
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.screenshot({ path: test.info().outputPath(name + '.png'), animations: 'disabled' })
}
