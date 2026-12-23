import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function create(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          if (Reflect.get(window, 'blockCopy')) throw Error('denied')
        },
      },
    })
  })
  await page.goto('/#create')
  await page.getByLabel('Squad name').fill('The Lobs')
  await page.getByLabel('Your nickname').fill('Mo')
  for (const label of ['Continue', 'Continue', 'Create squad']) await button(page, label).click()
  await expect(button(page, 'Copy recovery link')).toBeVisible()
}
test('skipping the private link leaves a reminder through reload until a save works', async ({
  page,
}) => {
  await create(page)
  await expect(button(page, 'Continue to invites')).toHaveCount(0)
  await page.evaluate(() => Reflect.set(window, 'blockCopy', true))
  await button(page, 'Copy recovery link').click()
  await expect(page.getByRole('textbox', { name: 'Text to share' })).toBeVisible()
  await expect(button(page, 'Continue to invites')).toHaveCount(0)
  await button(page, 'Remind me on Home').click()
  await page.getByRole('link', { name: 'Go to squad' }).click()
  const reminder = button(page, 'Save your private link')
  await expect(reminder).toBeVisible()
  await page.reload()
  await reminder.click()
  await expect(page.getByText('Did you save it?')).toBeVisible()
  await expect(page.locator('.pass-banner')).toContainText('Squad live')
  await button(page, 'Replace recovery link').click()
  await button(page, 'Copy recovery link').click()
  await expect(button(page, 'Download')).toBeVisible()
  await button(page, 'Back to Home').click()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(reminder).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(reminder).toHaveCount(0)
})
test('downloading a private backup unlocks invitations without a reminder', async ({ page }) => {
  await create(page)
  const download = page.waitForEvent('download')
  await button(page, 'Download').click()
  expect((await download).suggestedFilename()).toBe('Padel-Riot-Recovery.txt')
  await button(page, 'Continue to invites').click()
  await page.getByRole('link', { name: 'Go to squad' }).click()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(button(page, 'Save your private link')).toHaveCount(0)
})
