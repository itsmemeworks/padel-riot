import { expect, type Page } from '@playwright/test'
export async function demoSize(page: Page, total: number) {
  await page.goto('/?lang=en#demo/account/demo')
  const size = page.locator('.count-team output')
  await expect(size).toBeVisible()
  const start = Number(await size.textContent())
  const direction = total > start ? 'One more' : 'One fewer'
  const change = page.getByRole('button', { name: direction, exact: true })
  for (let i = 0; i < Math.abs(total - start); i++) await change.click()
  await expect(size).toHaveText(String(total))
  if (total === 4 || total === 16) await expect(change).toBeDisabled()
  return size
}
export async function countDemo(page: Page, total: number) {
  await page.locator('.demo-change').click()
  const options = page.locator('.demo-people > button')
  await expect(options.first()).toBeVisible()
  await expect(options).toHaveCount(total)
  await page.keyboard.press('Escape')
  await expect(options).toHaveCount(0)
}
export async function playAs(page: Page, index: number) {
  await page.locator('.demo-change').click()
  const options = page.locator('.demo-people > button')
  await options.nth(index).click()
  await expect(options).toHaveCount(0)
}
export async function demoLanguage(page: Page, code: string) {
  await page.locator('.demo-change').click()
  const choose = page.locator('.demo-prefs select')
  await choose.selectOption(code)
  await expect(choose).toHaveValue(code)
  await page.keyboard.press('Escape')
  await expect(choose).toHaveCount(0)
}
