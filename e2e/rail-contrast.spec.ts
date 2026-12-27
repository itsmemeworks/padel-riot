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
      await s.via(0, 'home')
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
