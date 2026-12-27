import { test, expect } from '@playwright/test'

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
