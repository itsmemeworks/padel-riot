import { test, expect } from '@playwright/test'

test('search the whole score archive without sending the query, and return from a match with filters intact', async ({
  page,
}) => {
  const leaks: string[] = []
  page.on('request', (r) => {
    if (/riverside/i.test(r.url() + ' ' + r.postData())) leaks.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#demo/matches/results')
  const query = page.getByRole('searchbox', { name: 'Search results' })
  const status = page.getByLabel('Score status')
  const count = page.locator('.archive-bar [role=status]')
  await expect(count).toHaveText('1–24 of 96 results')
  await page.getByLabel('Jump to results').selectOption('3')
  await query.fill('Riverside')
  await expect(query).toBeFocused()
  await expect(count).toHaveText('1–24 of 96 results')
  await status.selectOption('review')
  await query.fill('RIVERSIDE Maya 1-6')
  await expect(count).toHaveText('1–1 of 1 result')
  const row = page.locator('.list-grid .result')
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('In review')
  await expect(row).toContainText('Riverside Padel')
  await row.locator('.match-target').click()
  await expect(page).toHaveURL(/#demo\/match\/review/)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(query).toHaveValue('RIVERSIDE Maya 1-6')
  await expect(status).toHaveValue('review')
  await expect(row).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(query).toHaveValue('')
  await expect(status).toHaveValue('review')
  await status.selectOption('correction')
  await expect(row).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(count).toHaveText('1–24 of 96 results')
  for (const option of ['closest', 'most']) {
    await page.getByLabel('Result order').selectOption(option)
    await expect(page.getByLabel('Result order')).toHaveValue(option)
    await expect(row).toHaveCount(24)
  }
  expect(page.url().toLowerCase()).not.toContain('riverside')
  expect(leaks).toEqual([])
})
