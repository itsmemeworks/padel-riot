import { test, expect } from '@playwright/test'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const local = createRequire(import.meta.url)
const axe = readFileSync(local.resolve('axe-core/axe.min.js'), 'utf8')

test('control names include the visible mode, player, month, medal and reaction', async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 820, height: 1090 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const fail: string[] = []
  for (const [path, visible] of [
    ['account/look', '.appearance-modes'],
    ['stats/months', '.months-grid button[data-month]'],
    ['player/p0', '.personal-badges .medal-row button'],
    ['match/demo-95', '.message-vote'],
  ]) {
    await page.goto('/#demo/' + path)
    await expect(page.locator(visible).first()).toBeVisible()
    if (!(await page.evaluate(() => !!(window as any).axe))) await page.evaluate(axe)
    const broken = await page.evaluate(async () => {
      const { violations } = await (window as any).axe.run(document, {
        runOnly: { type: 'rule', values: ['label-content-name-mismatch'] },
      })
      return violations.flatMap((v: any) => v.nodes.map((n: any) => n.target.join()))
    })
    fail.push(...broken.map((selector: string) => path + ' ' + selector))
  }
  expect(fail).toEqual([])
})

test('the squad mark and squad switcher have separate tap targets at tablet widths', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  test.setTimeout(90000)
  for (const width of [600, 745, 820, 1040]) {
    await page.setViewportSize({ width, height: 970 })
    await page.goto('/#demo/home')
    const mark = page.locator('.squad-top .squad-mark')
    await expect(mark).toBeVisible()
    const a = await mark.boundingBox()
    const b = await page.locator('.squad-top .change-squad').boundingBox()
    expect(a!.x + a!.width, 'Squad switcher covers the logo at ' + width).toBeLessThanOrEqual(b!.x + 0.1)
    expect(a!.width).toBeGreaterThanOrEqual(44)
    expect(b!.width).toBeGreaterThanOrEqual(44)
    expect(
      await mark.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return el.contains(
          document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2),
        )
      }),
    ).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('the pretend Cup label and focused player stay clear of the demo and play buttons', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/cups/preview')
  const table = page.locator('.pretend-season .season-results')
  const target = table.locator('.season-who .person-link').first()
  await expect(target).toBeVisible()
  // The marker must stay readable throughout, even with the demo controls above it.
  const marker = page.locator('.pretend-season .season-cap .season-tag')
  const bottom = page.locator('.pretend-season .season-foot button').first()
  await expect(marker).toBeVisible()
  const names = page.locator('.season-lineup-score .person-link')
  await expect(names).toHaveCount(4)
  for (const button of await names.all()) {
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await expect
    .poll(async () =>
      marker.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
      }),
    )
    .toBe(true)
  await expect(bottom).toBeInViewport()
  await target.focus()
  await expect(target).toBeFocused()
  await expect
    .poll(async () =>
      target.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const action = document.querySelector('.pretend-season .season-foot')!.getBoundingClientRect()
        const cap = document.querySelector('.pretend-season .season-cap')!.getBoundingClientRect()
        return (
          r.bottom <= action.top &&
          r.top >= cap.bottom &&
          el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        )
      }),
    )
    .toBe(true)
})
