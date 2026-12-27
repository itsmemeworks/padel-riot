import { expect, test } from '@playwright/test'
test('Court, match chat and details use real addresses. A draft belongs to its match.', async ({
  page,
  isMobile,
}) => {
  await page.goto('/#demo/match/next')
  await expect(page.locator('.match-main .court-plate')).toBeVisible()
  if (isMobile) await page.locator('.match-tabs').getByText('Chat').click()
  const field = page.getByRole('textbox', { name: 'Message', exact: true })
  await field.fill('I’ve got the balls')
  await page.reload()
  await expect(field).toHaveValue('I’ve got the balls')
  await page.goto('/#demo/chat/score')
  await expect(field).toHaveValue('')
  await page.goto('/#demo/chat/next')
  await expect(field).toHaveValue('I’ve got the balls')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(field).toHaveValue('')
  await expect(page.locator('.my-post .bubble')).toContainText('I’ve got the balls')
  if (isMobile) await page.locator('.match-tabs').getByText('Details').click()
  else await page.getByRole('button', { name: /^Details · / }).click()
  await expect(page).toHaveURL(/match\/next\/details/)
  await expect(page.locator('.match-details')).toBeVisible()
})
test('The score belongs to the court. One action changes the hero without altering the result twice.', async ({
  page,
}) => {
  await page.goto('/#demo/home')
  const review = page.locator('.night-home')
  await expect(review.locator('.court-print b')).toHaveCount(2)
  await review.getByRole('button', { name: 'That’s right' }).click()
  await expect(review.getByRole('button', { name: 'That’s right' })).toHaveCount(0)
  await expect(review.getByRole('heading', { name: 'So, who won?' })).toBeVisible()
})
