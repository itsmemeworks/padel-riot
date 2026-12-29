import { type Locator, type Page, test, expect } from '@playwright/test'

// Count visible lines for each expected phrase, including text split across inline elements.
export async function lineCounts(label: Locator, phrases: string[]) {
  return label.evaluate(async (el, phrases) => {
    await document.fonts.ready
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const letters: [Node, number][] = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (let i = 0; i < (node.textContent?.length ?? 0); i++) letters.push([node, i])
    }
    const text = (el.textContent ?? '').replace(/[\u00a0\u202f]/g, ' ')
    let start = 0
    return phrases.map((phrase) => {
      const at = text.indexOf(phrase, start)
      if (at < 0) throw new Error('Missing phrase: ' + phrase)
      start = at + phrase.length
      const range = document.createRange()
      range.setStart(...letters[at])
      const [last, offset] = letters[start - 1]
      range.setEnd(last, offset + 1)
      const boxes = Array.from(range.getClientRects()).filter((r) => r.width > 0)
      return new Set(boxes.map((r) => Math.round(r.top))).size
    })
  }, phrases)
}

// Resolve CSS variables, colour mixes and alpha over the real surfaces behind
// a label. Read the browser’s composited sRGB rather than assuming opaque RGB.
export async function contrast(
  label: Locator,
  layer: 'text' | 'fill' | 'knob' | 'outline' | 'inset' = 'text',
) {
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
    for (
      let p: Element | null = layer === 'fill' || layer === 'outline' ? node.parentElement : node;
      p;
      p = p.parentElement
    )
      surfaces.unshift(getComputedStyle(p).backgroundColor)
    paint('white')
    surfaces.forEach(paint)
    const bg = luminance()
    paint(
      layer === 'text'
        ? getComputedStyle(node).color
        : layer === 'outline' || layer === 'inset'
          ? getComputedStyle(node).outlineColor
          : getComputedStyle(node, layer === 'knob' ? '::before' : null).backgroundColor,
    )
    const fg = luminance()
    return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05)
  }, layer)
}

// A solid colour check cannot see the grain. Remove only the ink while
// capturing the label and measure the pixels behind its actual text.
export async function contrastOverGrain(label: Locator) {
  const png = await label.screenshot({
    scale: 'css',
    animations: 'disabled',
    style: `
      * {
        -webkit-text-fill-color: transparent !important;
        text-decoration-color: transparent !important;
      }
      :is(.medal-actions, .season-line, .draw-inner footer) svg { visibility: hidden !important }
    `,
  })
  return label.evaluate(async (node, data) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')!
    const light = (pixels: Uint8ClampedArray, offset = 0) => {
      const channel = (index: number) => {
        const n = pixels[offset + index] / 255
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2) + 0.05
    }
    ctx.fillStyle = getComputedStyle(node).color
    ctx.fillRect(0, 0, 1, 1)
    const ink = light(ctx.getImageData(0, 0, 1, 1).data)
    ctx.drawImage(image, 0, 0)
    const range = document.createRange()
    const box = node.getBoundingClientRect()
    // A button can include a replay icon or an organiser badge beside the text.
    const words = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    const lines: DOMRect[] = []
    for (let text = words.nextNode(); text; text = words.nextNode()) {
      if (!text.textContent?.trim()) continue
      range.selectNodeContents(text)
      lines.push(...range.getClientRects())
    }
    let min = Infinity
    for (const r of lines) {
      const x = Math.ceil(r.left - box.left),
        y = Math.ceil(r.top - box.top)
      const w = Math.floor(r.right - box.left) - x,
        h = Math.floor(r.bottom - box.top) - y
      if (w <= 0 || h <= 0) continue
      const pixels = ctx.getImageData(x, y, w, h).data
      for (let i = 0; i < pixels.length; i += 4) {
        const bg = light(pixels, i)
        min = Math.min(min, Math.max(ink, bg) / Math.min(ink, bg))
      }
    }
    return Number.isFinite(min) ? min : 0
  }, png.toString('base64'))
}

export async function buttonTab(page: Page, browserName: string) {
  // A Mac can reserve plain Tab for text fields. Determine the button
  // gesture on native controls before the app or its handlers exist.
  let tab = 'Tab'
  if (browserName === 'webkit' && process.platform === 'darwin') {
    await page.setContent('<button>First</button><button>Next</button><input>')
    const start = page.getByRole('button', { name: 'First' })
    const next = page.getByRole('button', { name: 'Next' })
    await start.focus()
    await expect(start).toBeFocused()
    await page.keyboard.press(tab)
    if (!(await next.evaluate((el) => el === document.activeElement))) {
      await expect(page.getByRole('textbox')).toBeFocused()
      tab = 'Alt+Tab'
      await start.focus()
      await page.keyboard.press(tab)
    }
    await expect(next).toBeFocused()
  }
  return tab
}

export async function checkLabel(label: Locator, name: string) {
  await expect(label).toBeVisible()
  const ratio = await contrastOverGrain(label)
  console.log(name, ratio.toFixed(3))
  expect.soft(ratio, name).toBeGreaterThanOrEqual(4.5)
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
