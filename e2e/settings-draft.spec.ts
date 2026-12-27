import { test, expect } from '@playwright/test'
import { createHere, button } from './entry'

test('a refreshed board does not let an older organiser tab overwrite settings', async ({
  page,
  context,
}) => {
  const base = await createHere(page, 'The Club', 'Jo')
  await page.goto(base + '/admin/setup')
  const other = await context.newPage()
  await other.goto(page.url())
  const name = page.getByRole('textbox', { name: /Squad name/ })
  await name.fill('Wednesday Club')
  await other.getByRole('textbox', { name: /Squad name/ }).fill('Monday Club')
  await other.getByRole('button', { name: 'Save for everyone', exact: true }).click()
  await expect(button(other, 'Save for everyone')).toBeEnabled()
  await expect(page.locator('.squad-mark[title="Monday Club"]').first()).toBeAttached({ timeout: 17000 })
  await expect(name).toHaveValue('Wednesday Club')
  await page.getByRole('button', { name: 'Save for everyone', exact: true }).click()
  await expect(page.getByText('Check the latest settings before trying again.')).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue('Monday Club')
})
