import { test, expect } from '@playwright/test'

test('a refreshed board does not let an older organiser tab overwrite settings', async ({
  page,
  context,
}) => {
  await page.goto('/#create')
  await page.getByLabel('Squad name').fill('The Club')
  await page.getByLabel('Your nickname').fill('Jo')
  await page.getByRole('button', { name: 'Create squad', exact: true }).click()
  await page.getByRole('button', { name: 'Remind me on Home' }).click()
  await page.getByRole('button', { name: 'Create invite', exact: true }).waitFor()
  const path = page.url().split('/kickoff')[0]
  const route = path.split('#s/')[1].split('/')[0]
  await page.goto('/#s/' + route + '/admin')
  const other = await context.newPage()
  await other.goto(page.url())
  const name = page.getByLabel('Squad name', { exact: true })
  await name.fill('Wednesday Club')
  await other.getByLabel('Squad name', { exact: true }).fill('Monday Club')
  await other.getByRole('button', { name: 'Save settings', exact: true }).click()
  await expect(page.locator('.page-title')).toContainText('Monday Club')
  await expect(name).toHaveValue('Wednesday Club')
  await page.getByRole('button', { name: 'Save settings', exact: true }).click()
  await expect(page.locator('.toast')).toContainText('Squad settings changed')
  await page.reload()
  await expect(name).toHaveValue('Monday Club')
})
