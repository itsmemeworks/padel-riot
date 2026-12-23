import { expect, test } from '@playwright/test'

test('a Cup organiser can move or release an unplayed booking without closing the season', async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#demo/cups')
  await btn('Start Mini Cup').click()
  await expect(page.locator('.cup-banner')).toContainText('0 of 8 matches')
  await page.goto('/#demo/match/next')
  await btn('Lock the four').click()
  await expect(btn('Cancel Cup booking')).toBeVisible()
  await btn('Edit booking').click()
  await expect(page.getByText(/keep the draw and replies/i)).toBeVisible()
  const date = page.locator('input[type="date"]').first()
  const day = new Date((await date.inputValue()) + 'T12:00:00Z')
  day.setUTCDate(day.getUTCDate() + 7)
  await date.fill(day.toISOString().slice(0, 10))
  await btn('Save changes').click()
  await expect(btn('Cancel Cup booking')).toBeVisible()
  await btn('Edit booking').click()
  await expect(date).toHaveValue(day.toISOString().slice(0, 10))
  await page.goto('/#demo/match/next')
  page.once('dialog', (dialog) => dialog.accept())
  await btn('Cancel Cup booking').click()
  await expect(page).toHaveURL(/#demo\/matches$/)
  await page.goto('/#demo/cups')
  await expect(page.locator('.cup-banner')).toContainText('0 of 8 matches')
})
