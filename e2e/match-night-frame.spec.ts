import { test, expect } from '@playwright/test'
import { picture } from './readability'

test('the production stylesheet blurs text behind the phone tabs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#demo/stats')
  const bar = page.locator('.tab-bar')
  await expect(bar).toBeVisible()
  const styles = await page
    .locator('link[rel=stylesheet]')
    .evaluateAll((links) =>
      links
        .map((n) => (n as HTMLLinkElement).href)
        .filter((url) => new URL(url).origin === location.origin),
    )
  const sheets = await Promise.all(styles.map(async (url) => (await page.request.get(url)).text()))
  const rules = sheets.join('\n').match(/\.tab-bar\s*\{[^}]*\}/g) ?? []
  expect
    .soft(
      rules.some((rule) => /(?:[;{])\s*backdrop-filter:\s*blur\(24px\)/.test(rule)),
      rules.join('\n'),
    )
    .toBeTruthy()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await page
      .locator('.q-suggestions')
      .evaluate((node) => window.scrollBy(0, node.getBoundingClientRect().top - innerHeight + 78))
    await picture(page, 'glass-' + colorScheme)
    expect.soft(await bar.evaluate((node) => getComputedStyle(node).backdropFilter)).toBe('blur(24px)')
  }
  await page.setViewportSize({ width: 820, height: 1180 })
  await expect(bar).toHaveCSS('backdrop-filter', 'none')
})

test('the five tabs keep their own place and pressing the current tab returns to the top', async ({
  page,
  isMobile,
}) => {
  await page.goto('/#demo/stats')
  const bar = page.locator('.tab-bar')
  const tab = (id: number) => bar.locator('[data-key="' + id + '"]')
  await expect(tab(4)).toHaveAttribute('aria-current', 'page')
  await page.locator('main h1:visible').first().waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo(0, 190)
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(80)
  const y = await page.evaluate(() => window.scrollY)
  if (isMobile) await tab(2).click()
  else await page.keyboard.press('2')
  await expect(tab(2)).toHaveAttribute('aria-current', 'page')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  if (isMobile) await tab(4).click()
  else await page.keyboard.press('4')
  await expect(tab(4)).toHaveAttribute('aria-current', 'page')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y)
  await tab(4).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

for (const lang of ['fi', 'de'])
  test(
    '200% text leaves five named targets and an unbroken active label in ' + lang,
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 })
      await page.addInitScript((l) => localStorage.setItem('riot:lang', l), lang)
      await page.goto('/#demo/stats')
      const tab = page.locator('.tab-bar [aria-current=page]')
      await expect(tab).toBeVisible()
      await page.evaluate(async () => {
        document.documentElement.style.setProperty('font-size', '200%', 'important')
        await document.fonts.ready
      })
      const ok = async () =>
        page.locator('.tab-bar button').evaluateAll(
          (btns) =>
            btns.length === 5 &&
            btns.every((b) => {
              const r = b.getBoundingClientRect(),
                labels = [...b.querySelectorAll('span')].filter((el) => el.offsetHeight)
              return (
                r.width >= 44 &&
                r.height >= 44 &&
                !!b.getAttribute('aria-label') &&
                (!b.hasAttribute('aria-current') || labels.length === 1) &&
                labels.every(
                  (el) =>
                    el.scrollWidth <= el.offsetWidth + 1 &&
                    el.offsetHeight < 2 * parseFloat(getComputedStyle(el).fontSize),
                )
              )
            }),
        )
      await expect.poll(ok, { timeout: 1500 }).toBe(true)
      await page.locator('.tab-bar [data-key="2"]').click()
      await expect(tab).toHaveAttribute('data-key', '2')
      await expect.poll(ok, { timeout: 1500 }).toBe(true)
    },
  )
