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

test('empty match chat stays keyboard readable with double text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 690 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => localStorage.setItem('riot:language', 'de'))
  await page.goto('/#demo/chat/score')
  const history = page.locator('.convo')
  await expect(history.locator('.empty-chat')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', /^de/)
  await page.evaluate(() => {
    document.documentElement.style.setProperty('font-size', '200%', 'important')
    return document.fonts.ready.then(() => true)
  })
  expect(await history.evaluate((el) => el.tabIndex)).toBe(0)
  await history.focus()
  await expect(history).toBeFocused()
  await page.keyboard.press('PageDown')
  await expect
    .poll(() => history.evaluate((el) => el.scrollHeight <= el.clientHeight || el.scrollTop > 0))
    .toBe(true)
  await page.keyboard.press('Tab')
  await expect(history).not.toBeFocused()
  await expect(page.getByRole('log')).toHaveCount(1)
})

test('tablet navigation, share and Cup players stay tappable with double text', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1090 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const hidden: string[] = []
  for (const [lang, path, selector] of [
    ['fi', 'stats/pairs', '.screen-tools .q-tool'],
    ['fi', 'cups/preview', '.season-who .person-link'],
    ['de', 'cups/start', '.season-people .person-link'],
  ]) {
    await page.goto('/')
    await page.evaluate((l) => localStorage.setItem('riot:language', l), lang)
    await page.goto('/#demo/' + path)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
    const link = page.locator(selector).first()
    await expect(link).toBeVisible()
    await page.evaluate(() => {
      document.documentElement.style.setProperty('font-size', '200%', 'important')
      return document.fonts.ready.then(() => true)
    })
    await link.focus()
    await expect(link).toBeFocused()
    const reachable = await link.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const x = r.left + r.width / 2
      return [r.top + 6, r.bottom - 6].every((y) => el.contains(document.elementFromPoint(x, y)))
    })
    if (!reachable) hidden.push(path)
  }
  expect(hidden).toEqual([])
})
