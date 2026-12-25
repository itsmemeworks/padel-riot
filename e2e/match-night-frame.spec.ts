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
