import { expect, test } from '@playwright/test'

test('match actions open only the chosen task and a new night needs a new confirmation', async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#demo/match/next')
  await btn('More').click()
  const menu = page.getByRole('dialog', { name: 'More', exact: true })
  await expect(menu.getByRole('button', { name: 'Chat alerts' })).toBeVisible()
  await menu.getByRole('button', { name: 'Where and when' }).click()
  const when = page.getByRole('dialog', { name: 'Where and when' })
  await expect(when.getByRole('link').first()).toHaveAttribute('href', /^https:\/\/(www\.)?google\./)
  const face = await when.locator('.where-rows .avatar').first().boundingBox()
  expect(face?.width).toEqual(face?.height)
  await expect(when.locator('.ticket-time')).toHaveCSS('display', 'block')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    when.getByRole('button', { name: 'Add to calendar' }).click(),
  ])
  expect(file.suggestedFilename()).toMatch(/^padel-\d{4}-\d{2}-\d{2}\.ics$/)
  await when.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(when).toHaveCount(0)
  await expect(btn('More')).toBeFocused()
  await btn('More').click()
  await menu.getByRole('button', { name: 'Same time next week' }).click()
  await expect(page).toHaveURL(/#demo\/match\/next\/again$/)
  await expect(page.locator('.book-ticket')).toBeVisible()
})
