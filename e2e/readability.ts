import { type Locator, type Page, test, expect } from '@playwright/test'

// Resolve CSS variables, colour mixes and alpha over the real surfaces behind
// a label. Read the browser’s composited sRGB rather than assuming opaque RGB.
export async function contrast(label: Locator, layer: 'text' | 'fill' | 'knob' = 'text') {
  return label.evaluate((node, layer) => {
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
    for (let p: Element | null = layer === 'fill' ? node.parentElement : node; p; p = p.parentElement)
      surfaces.unshift(getComputedStyle(p).backgroundColor)
    paint('white')
    surfaces.forEach(paint)
    const bg = luminance()
    paint(
      layer === 'text'
        ? getComputedStyle(node).color
        : getComputedStyle(node, layer === 'knob' ? '::before' : null).backgroundColor,
    )
    const fg = luminance()
    return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05)
  }, layer)
}

export async function picture(page: Page, name: string) {
  if (!test.info().config.metadata.screenshots) return
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.screenshot({ path: test.info().outputPath(name + '.png'), animations: 'disabled' })
}

export async function sheetInset(page: Page, name: string) {
  const sheet = page.locator('dialog.night-sheet[open]')
  await expect(sheet).toBeVisible()
  const width = page.viewportSize()!.width
  const target = width >= 1100 ? 28 : width >= 600 ? 24 : 16
  const box = await sheet.evaluate((node) => {
    const css = getComputedStyle(node)
    return [css.paddingTop, css.paddingInlineStart, css.paddingInlineEnd, css.paddingBottom].map((n) =>
      parseFloat(n),
    )
  })
  console.log(name, width, box)
  await picture(page, name + '-' + width)
  expect.soft(box.slice(0, 3)).toEqual([target, target, target])
  expect.soft(box[3]).toBeGreaterThanOrEqual(target)
  expect.soft(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy()
}

export async function sentence(page: Page, parent: Locator, label: string) {
  await expect(parent).toBeVisible()
  const content = await parent.textContent()
  expect.soft(content).not.toMatch(/\s{2}|\s[.,]/)
  const links = parent.locator('.person-link')
  const geometry = await links.evaluateAll((nodes) =>
    nodes.map((node) => {
      const names = Array.from(node.querySelectorAll('.player-label,.person-separator'))
      const rect = node.getBoundingClientRect()
      const total = names.reduce((sum, name) => sum + name.getBoundingClientRect().width, 0)
      return Math.abs(rect.width - total)
    }),
  )
  console.log(label, content, geometry)
  expect.soft(geometry.length).toBeGreaterThan(0)
  expect.soft(Math.max(...geometry)).toBeLessThan(1)
  await picture(page, label + '-' + page.viewportSize()!.width)
}
