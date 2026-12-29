import { test, expect } from '@playwright/test'
import { sentence } from './readability'

test('inline score authors fit the following word without a button-sized gap', async ({ page }) => {
  await page.goto('/#demo/match/review/score')
  await sentence(page, page.locator('.score-welcome .night-lead'), 'review-name')
  await page.getByText('No, it wasn’t', { exact: true }).click()
  const prose = page.locator('.ask-score header p')
  await sentence(page, prose, 'dispute-name')
  const link = prose.locator('.person-link')
  const pad = link.locator('.person-hit')
  await expect(pad).toBeVisible()
  const box = await pad.boundingBox()
  expect(box!.width).toBeGreaterThanOrEqual(44)
  expect(box!.height).toBeGreaterThanOrEqual(44)
  await page.mouse.click(box!.x + 1, box!.y + 1)
  await expect(page).toHaveURL(/\/player\//)
})
