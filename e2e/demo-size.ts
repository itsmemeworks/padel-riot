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
  await expect(page.locator('.demo-bar select[aria-label="Demo player"] option')).toHaveCount(total)
}
