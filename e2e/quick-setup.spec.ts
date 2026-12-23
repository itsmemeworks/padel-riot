import { test, expect } from '@playwright/test'

test('names lead straight to recovery and an invite, before optional settings and style', async ({
  page,
}) => {
  const hosted = test.info().config.metadata.edition === 'cloud'
  await page.goto('/#create')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.getByLabel('Squad name').fill('Weekend Rally')
  await page.getByLabel('Your nickname').fill('Rae')
  await expect(button('Create squad')).toBeVisible({ timeout: 2500 })
  await expect(page.getByLabel('Usual venue')).toHaveCount(0)
  await expect(page.getByRole('switch', { name: /Share usage counts/ })).toHaveCount(0)
  await page.locator('.photo-choice input').setInputFiles('public/ball.webp')
  await expect(page.locator('.photo-choice img')).toBeVisible()
  await expect(
    page.getByText('Anyone with a valid squad invite can see player photos.', { exact: true }),
  ).toHaveCount(1)
  await button('Create squad').click()
  await expect(button('Copy recovery link')).toBeVisible()
  await button('Remind me on Home').click()
  const invite = button('Create invite')
  const settings = page.getByText('Finish setting up', { exact: true })
  const style = page.getByText('Squad style', { exact: true })
  await expect(invite).toBeVisible()
  await expect(settings).toBeVisible()
  await expect(style).toBeVisible()
  for (const later of [settings, style]) {
    expect((await later.boundingBox())!.y).toBeGreaterThan((await invite.boundingBox())!.y)
  }
  await invite.click()
  const link = page.getByLabel('Invite link')
  const first = await link.inputValue()
  expect(new URL(first).pathname).toBe(hosted ? '/open' : '/')
  expect(new URL(first).hash).toMatch(/^#join\/.+\/.+/)
  await settings.click()
  if (hosted) {
    await expect(page.locator('.finish-setup').getByText('No squad size limit')).toBeVisible()
    await expect(page.getByLabel('Squad size')).toHaveCount(0)
  } else await expect(page.getByLabel('Squad size')).toHaveValue('8')
  await expect(page.getByRole('switch', { name: /Match chat/ })).toBeChecked()
  await expect(page.getByRole('switch', { name: /Profile photos/ })).toBeChecked()
  await expect(page.getByRole('switch', { name: /past results/ })).not.toBeChecked()
  await page.getByLabel('Usual venue').fill('Court North')
  if (!hosted) await page.getByLabel('Squad size').selectOption('6')
  await button('Save settings').click()
  await expect(page.getByText('Squad settings saved', { exact: true }).first()).toBeVisible()
  await expect(link).toHaveValue(first)
  await page.getByRole('link', { name: 'Add first match' }).click()
  await expect(page.getByLabel('Venue', { exact: true })).toHaveValue('Court North')
})
