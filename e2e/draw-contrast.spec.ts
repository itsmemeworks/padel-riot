import { expect, test, type Locator } from '@playwright/test'
import { contrast, picture } from './readability'

async function control(item: Locator, opaque: boolean, edged: boolean) {
  await expect(item).toBeInViewport({ ratio: 1 })
  const paint = await item.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.fillStyle = style.backgroundColor
    ctx.fillRect(0, 0, 1, 1)
    return {
      opacity: ctx.getImageData(0, 0, 1, 1).data[3],
      border: parseFloat(style.borderTopWidth),
      background: style.backgroundColor,
      ink: style.color,
      size: Math.min(r.width, r.height),
      hit: el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)),
    }
  })
  const ratio = await contrast(item)
  console.log('Draw control', await item.getAttribute('aria-label'), JSON.stringify({ ...paint, ratio }))
  expect.soft(paint.hit).toBe(true)
  expect.soft(paint.size).toBeGreaterThanOrEqual(44)
  expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
  if (opaque) expect.soft(paint.opacity).toBe(255)
  if (edged) expect.soft(paint.border).toBeGreaterThanOrEqual(1)
}

for (const mode of ['normal', 'less transparency', 'higher contrast', 'system colours']) {
  test('Saved draw controls in both themes with ' + mode, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'This check uses Chromium media emulation.')
    const cdp = await page.context().newCDPSession(page)
    const opaque = mode !== 'normal'
    const edged = mode === 'higher contrast' || mode === 'system colours'
    for (const value of ['light', 'dark']) {
      const features = [
        { name: 'prefers-color-scheme', value },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ]
      if (mode === 'less transparency')
        features.push({ name: 'prefers-reduced-transparency', value: 'reduce' })
      if (mode === 'higher contrast') features.push({ name: 'prefers-contrast', value: 'more' })
      if (mode === 'system colours') features.push({ name: 'forced-colors', value: 'active' })
      await cdp.send('Emulation.setEmulatedMedia', { features })
      await page.goto('/#demo/receipts/score')
      const active = await page.evaluate(
        (values) =>
          values.every(({ name, value }) => matchMedia('(' + name + ': ' + value + ')').matches),
        features,
      )
      expect(active).toBe(true)
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        value === 'light' ? 'day' : 'night',
      )
      const watches = page.locator('.pick-line').getByRole('button', { name: 'Watch', exact: true })
      await expect(watches).toHaveCount(2)
      for (const [index, kind] of ['work', 'draw'].entries()) {
        await watches.nth(index).click()
        const dialog = page.locator('dialog.stage-draw')
        await expect(dialog).toHaveAttribute('data-moment', kind)
        const close = dialog.getByRole('button', { name: 'Close draw' })
        await page.mouse.move(5, 5)
        await control(close, opaque, edged)
        await control(dialog.getByRole('button', { name: /^Sound (on|off)$/ }), opaque, edged)
        await close.hover()
        await control(close, opaque, edged)
        await picture(page, 'saved-' + kind + '-' + mode.replaceAll(' ', '-') + '-' + value)
        await close.click()
        await expect(dialog).toHaveCount(0)
      }
    }
  })
}

test('The same control edge stays with pause, resume and replay', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not emulate forced colours.')
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'no-preference' })
  await page.goto('/#demo/receipts/score')
  await page.locator('.pick-line').getByRole('button', { name: 'Watch', exact: true }).first().click()
  const dialog = page.locator('dialog.stage-draw')
  const button = (name: string) => dialog.getByRole('button', { name, exact: true })
  await control(button('Pause draw'), true, true)
  await button('Pause draw').click()
  await control(button('Resume draw'), true, true)
  await button('Resume draw').click()
  await button('Skip to the end').click()
  await control(button('Watch it again'), true, true)
  await picture(page, 'saved-replay')
  await button('Watch it again').click()
  await expect(button('Pause draw')).toBeVisible()
  await button('Close draw').click()
  await expect(dialog).toHaveCount(0)
})

// Forced colours can paint a text backdrop outside the heading line box.
// Check the composited ring separately from the icon and its hit area.
async function headerRings(header: Locator, forced: boolean) {
  const image = await header.screenshot({ scale: 'css', animations: 'disabled' })
  return header.evaluate(
    async (row, { png, forced }) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const pixels = ctx.getImageData(0, 0, img.width, img.height).data
      const origin = row.getBoundingClientRect()
      return Array.from(row.querySelectorAll('button'), (button) => {
        const r = button.getBoundingClientRect()
        const radius = r.width / 2
        const black = getComputedStyle(button).borderTopColor === 'rgb(0, 0, 0)'
        const arcs = Array<number>(48).fill(0)
        const hit = (x: number, y: number) =>
          button.contains(document.elementFromPoint(r.left + x, r.top + y))
        let misses = 0
        let points = 0
        for (let y = 0; y < r.height; y++) {
          for (let x = 0; x < r.width; x++) {
            const dx = x + 0.5 - radius
            const dy = y + 0.5 - radius
            const distance = Math.hypot(dx, dy)
            if (distance <= radius - 1) {
              points++
              if (!hit(x + 0.5, y + 0.5)) misses++
            }
            if (distance < radius - 1.5 || distance > radius + 0.5) continue
            const sector = Math.floor((Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * arcs.length)
            const px = Math.round(r.left - origin.left) + x
            const py = Math.round(r.top - origin.top) + y
            const ink = pixels[(py * img.width + px) * 4]
            arcs[sector] = Math.max(arcs[sector], black ? 255 - ink : ink)
          }
        }
        return {
          name: button.getAttribute('aria-label'),
          size: Math.min(r.width, r.height),
          bottom: hit(radius, r.height - 0.5),
          points,
          misses,
          // A one-pixel curved edge can straddle two adjacent pixels.
          gaps: forced ? arcs.filter((ink) => ink < 96).length : undefined,
        }
      })
    },
    { png: image.toString('base64'), forced },
  )
}

for (const forced of [false, true]) {
  test(
    forced
      ? 'Each system colour ring surrounds the full replay control'
      : 'The lower edge of each ordinary replay button stays tappable',
    async ({ page, browserName }) => {
      test.skip(
        forced && browserName !== 'chromium',
        'This check uses the two Chromium system palettes.',
      )
      const sizes = [
        [320, 568],
        [390, 844],
      ]
      if (page.viewportSize()!.width >= 660) sizes.push([1440, 900])
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        for (const colorScheme of ['light', 'dark'] as const) {
          await page.emulateMedia({
            colorScheme,
            forcedColors: forced ? 'active' : 'none',
            reducedMotion: 'no-preference',
          })
          await page.goto('/#demo/receipts/score')
          await page
            .locator('.pick-line')
            .getByRole('button', { name: 'Watch', exact: true })
            .first()
            .click()
          const dialog = page.locator('dialog.stage-draw')
          await dialog.getByRole('button', { name: 'Skip to the end' }).click()
          await expect(dialog.getByRole('button', { name: 'Watch it again' })).toBeVisible()
          await dialog.evaluate(async (el) => {
            await document.fonts.ready
            el.scrollTop = 0
          })
          await page.mouse.move(5, 5)
          const rings = await headerRings(dialog.locator('header'), forced)
          console.log(
            forced ? 'Draw header' : 'Ordinary draw header',
            width,
            colorScheme,
            JSON.stringify(rings),
          )
          await picture(
            page,
            (forced ? 'replay-control-' : 'replay-natural-') + width + '-' + colorScheme,
          )
          expect(rings).toHaveLength(3)
          for (const ring of rings) {
            expect.soft(ring.size).toBeGreaterThanOrEqual(44)
            expect.soft(ring, ring.name ?? '').toMatchObject({ bottom: true, misses: 0 })
            if (forced) expect.soft(ring.gaps, ring.name ?? '').toBe(0)
          }
          const close = dialog.getByRole('button', { name: 'Close draw' })
          if (!forced && rings.every((r) => r.bottom && !r.misses)) {
            const sound = dialog.getByRole('button', { name: /^Sound (off|on)$/ })
            const position = { x: 22, y: 41 }
            const wasOn = await sound.getAttribute('aria-pressed')
            await sound.click({ position })
            await expect(sound).toHaveAttribute('aria-pressed', wasOn === 'true' ? 'false' : 'true')
            await sound.click({ position })
            await expect(sound).toHaveAttribute('aria-pressed', wasOn!)
            await dialog.getByRole('button', { name: 'Watch it again' }).click({ position })
            await expect(dialog.getByRole('button', { name: 'Pause draw' })).toBeVisible()
            await dialog.getByRole('button', { name: 'Skip to the end' }).click()
            await expect(dialog.getByRole('button', { name: 'Back to the match' })).toBeVisible()
            await close.click({ position })
          } else await close.click()
          await expect(dialog).toHaveCount(0)
        }
      }
    },
  )
}
