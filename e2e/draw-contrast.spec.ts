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
