import { expect, test, type Locator } from '@playwright/test'
import { players, fits } from './match-players'
import { contrast, picture } from './readability'

async function selectedEdge(control: Locator) {
  await expect(control).toBeVisible()
  const edge = await control.evaluate((node) => {
    const css = getComputedStyle(node)
    return [css.outlineStyle, parseFloat(css.outlineWidth), css.textDecorationLine]
  })
  expect.soft(edge).toEqual(['solid', 2, 'underline'])
}

test('System colours preserve the active route, the selected league view and action edges', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'Forced colours are checked in Chromium and Firefox.')
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  await page.goto('/#demo/stats')
  const stats = page.locator('.tab-bar:visible [aria-current=page]')
  const views = page.getByRole('group', { name: 'Show as' })
  await expect(views).toBeVisible()
  await expect(stats).toContainText('Stats')
  await picture(page, 'race-contrast')
  await selectedEdge(stats)
  const race = views.getByRole('button', { name: 'Race' })
  await expect(race).toHaveAttribute('aria-pressed', 'true')
  await selectedEdge(race)
  const table = views.getByRole('button', { name: 'Table' })
  await table.click()
  await expect(table).toHaveAttribute('aria-pressed', 'true')
  await expect(race).toHaveAttribute('aria-pressed', 'false')
  await selectedEdge(table)
  await picture(page, 'table-contrast')
  await page.goto('/#demo/admin')
  const action = page.getByRole('button', { name: 'Add ten years of results' })
  await action.scrollIntoViewIfNeeded()
  await picture(page, 'action-contrast')
  expect
    .soft(await action.evaluate((el) => parseFloat(getComputedStyle(el).borderLeftWidth)))
    .toBeGreaterThanOrEqual(2)
  await fits(page)
})

test('Try a decade has a readable, enabled action in both themes', async ({ page }) => {
  await page.goto('/#demo/admin')
  const action = page.getByRole('button', { name: 'Add ten years of results' })
  await expect(action).toBeEnabled()
  await action.scrollIntoViewIfNeeded()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await expect(page.locator('.app').first()).toHaveClass(
      colorScheme === 'light' ? /\bday\b/ : /^(?!.*\bday\b)/,
    )
    await picture(page, 'decade-' + colorScheme)
    const ratio = await contrast(action)
    console.log('Decade', colorScheme, ratio)
    expect.soft(ratio).toBeGreaterThanOrEqual(4.5)
  }
})

test('Desktop squad names wrap in place, including a long unbroken club name', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 3)
  try {
    const config = (await s.get()).group.settings
    for (const name of ['The Thursday Club', 'Thursday Padel Night', 'W'.repeat(42)]) {
      await s.act(0, { type: 'prefs', name, settings: config })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('about:blank')
      await s.via(0, '')
      await expect(page.locator('.first-scene')).toBeVisible()
      const home = page.locator('.tab-dock').getByRole('button', { name: 'Home', exact: true })
      await expect(home).toHaveAttribute('aria-current', 'page')
      const label = page.locator('.tab-dock .rail-person a[aria-current] span')
      await expect(label).toHaveText(name)
      for (const width of [1440, 1180]) {
        await page.setViewportSize({ width, height: 900 })
        await picture(page, 'squad-' + name.length + '-' + width)
        const size = await label.evaluate((el) => ({
          hidden: el.scrollWidth - el.clientWidth,
          lines: Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)),
          cut: el.scrollHeight - el.clientHeight,
        }))
        console.log('Sidebar', name.length, width, size)
        expect.soft(size.hidden).toBeLessThanOrEqual(1)
        expect.soft(size.cut).toBeLessThanOrEqual(1)
        if (name.length <= 20) expect.soft(size.lines).toBeLessThanOrEqual(2)
      }
    }
  } finally {
    await s.cleanup()
  }
})

async function solid(item: Locator, strong = false) {
  await expect(item).toBeVisible()
  const paint = await item.evaluate((node) => {
    const style = getComputedStyle(node)
    const ctx = document.createElement('canvas').getContext('2d')!
    const alpha = (colour: string) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = colour
      ctx.fillRect(0, 0, 1, 1)
      return ctx.getImageData(0, 0, 1, 1).data[3]
    }
    return {
      filter: style.backdropFilter,
      opacity: alpha(style.backgroundColor),
      edge: alpha(style.borderBottomColor),
      size: parseFloat(style.borderBottomWidth),
    }
  })
  expect.soft(paint.filter).toBe('none')
  expect.soft(paint.opacity).toBe(255)
  if (strong) {
    expect.soft(paint.edge).toBeGreaterThanOrEqual(178)
    expect.soft(paint.size).toBeGreaterThanOrEqual(1)
  }
}

test('less transparency keeps the tabs and draw controls solid in both themes', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'The transparency preference is emulated through Chromium.')
  const cdp = await page.context().newCDPSession(page)
  for (const value of ['light', 'dark']) {
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-reduced-transparency', value: 'reduce' },
        { name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-color-scheme', value },
      ],
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#demo/stats')
    const theme = value === 'light' ? /\bday\b/ : /^(?!.*\bday\b)/
    await expect(page.locator('.app').first()).toHaveClass(theme)
    const preference = await page.evaluate(
      () => matchMedia('(prefers-reduced-transparency: reduce)').matches,
    )
    expect(preference).toBe(true)
    const bar = page.locator('.tab-bar:visible')
    await bar.locator('[aria-current=page]').waitFor()
    await page.locator('.q-suggestions').scrollIntoViewIfNeeded()
    await solid(bar)
    await picture(page, 'solid-tabs-' + value)
    for (const tab of await bar.locator('button').all()) {
      expect.soft(await contrast(tab)).toBeGreaterThanOrEqual(4.5)
    }
    await page.setViewportSize({ width: 820, height: 1000 })
    await solid(bar)
    await page.setViewportSize({ width: 1200, height: 840 })
    await page.goto('/#draw')
    await page.getByRole('button', { name: 'Play the draw', exact: true }).click()
    const close = page.getByRole('button', { name: 'Close draw' })
    await solid(close)
    const sound = page.getByRole('button', { name: /^Sound (on|off)$/ })
    await solid(sound)
    expect.soft(await contrast(sound)).toBeGreaterThanOrEqual(4.5)
    await close.hover()
    await solid(close)
    expect.soft(await contrast(close)).toBeGreaterThanOrEqual(4.5)
    await picture(page, 'solid-draw-' + value)
    await close.click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})

for (const forced of [false, true]) {
  test(
    forced
      ? 'system colours make each phone tab and draw control solid with a visible edge'
      : 'more contrast strengthens the tabs, draw controls and secondary labels in both themes',
    async ({ page, browserName }) => {
      test.skip(forced && browserName === 'webkit', 'WebKit does not emulate forced colours.')
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({
          colorScheme,
          reducedMotion: 'reduce',
          ...(forced ? { forcedColors: 'active' as const } : { contrast: 'more' as const }),
        })
        await page.setViewportSize({ width: 390, height: 844 })
        await page.goto('/#demo/stats')
        const query = forced ? '(forced-colors: active)' : '(prefers-contrast: more)'
        expect(await page.evaluate((q) => matchMedia(q).matches, query)).toBe(true)
        const bar = page.locator('.tab-bar:visible')
        await expect(bar.locator('[aria-current=page]')).toContainText('Stats')
        await page.locator('.q-suggestions').scrollIntoViewIfNeeded()
        const tag = (forced ? 'system-' : 'contrast-') + colorScheme
        await solid(bar, true)
        const tabs = bar.getByRole('button')
        await expect(tabs).toHaveCount(5)
        for (const tab of await tabs.all()) {
          if (forced) await expect(tab).toHaveCSS('border-bottom-style', 'solid')
          else expect.soft(await contrast(tab)).toBeGreaterThanOrEqual(4.5)
        }
        if (forced) await selectedEdge(bar.locator('[aria-current=page]'))
        else {
          const ink = await page.locator('.app.club').evaluate((node) => {
            const css = getComputedStyle(node)
            return ['--pr-ink', '--pr-on-panel'].map((key) => [
              css.getPropertyValue(key).trim(),
              css.getPropertyValue(key + '-quiet').trim(),
            ])
          })
          for (const [regular, quiet] of ink) {
            expect(regular).toBeTruthy()
            expect.soft(quiet).toBe(regular)
          }
        }
        await picture(page, tag + '-tabs')
        await page.setViewportSize({ width: 820, height: 1000 })
        await solid(bar, true)
        await page.goto('/#draw')
        await page.getByRole('button', { name: 'Play the draw', exact: true }).click()
        const close = page.getByRole('button', { name: 'Close draw' })
        const sound = page.getByRole('button', { name: /^Sound (on|off)$/ })
        await solid(close, true)
        await solid(sound, true)
        await close.hover()
        await solid(close, true)
        await picture(page, tag + '-draw')
        await close.click()
        await expect(page.getByRole('dialog')).toHaveCount(0)
      }
    },
  )
}
