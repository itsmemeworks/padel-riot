import { test, expect } from '@playwright/test'
import { createHere, button } from './entry'
import { picture } from './readability'

test('a refreshed board does not let an older organiser tab overwrite settings', async ({
  page,
  context,
}) => {
  const base = await createHere(page, 'The Club', 'Jo')
  await page.goto(base + '/admin/setup')
  const other = await context.newPage()
  await other.goto(page.url())
  const name = page.getByRole('textbox', { name: /Squad name/ })
  let staleWrites = 0
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/riot') {
      if (r.postDataJSON()?.action?.type === 'prefs') staleWrites++
    }
  })
  await name.fill('Wednesday Club')
  await other.getByRole('textbox', { name: /Squad name/ }).fill('Monday Club')
  await other.getByRole('button', { name: 'Save for everyone', exact: true }).click()
  await expect(button(other, 'Save for everyone')).toBeEnabled()
  await expect(page.locator('.squad-mark[title="Monday Club"]').first()).toBeAttached({ timeout: 17000 })
  await expect(name).toHaveValue('Wednesday Club')
  await expect(button(page, 'Save for everyone')).toHaveCount(0)
  const conflict = page.locator('.admin-basic [role=status]')
  await expect(conflict).toContainText('Another device saved changes. Your edits are still here.')
  await expect(button(page, 'Save mine')).toBeEnabled()
  await picture(page, 'refreshed-tab')
  await button(page, 'Keep theirs').click()
  await expect(name).toHaveValue('Monday Club')
  await expect(button(page, 'Save for everyone')).toBeEnabled()
  await expect(button(page, 'Save mine')).toHaveCount(0)
  expect(staleWrites).toBe(0)
  await page.reload()
  await expect(name).toHaveValue('Monday Club')
})
