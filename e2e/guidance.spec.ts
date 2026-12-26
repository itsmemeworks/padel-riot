import { test, expect } from '@playwright/test'
import { it } from './intercepted'
import { columns } from '../shared/csv'

test('a damaged player portrait offers a way forward', async ({ page }) => {
  await page.goto('/#demo/account/profile')
  await page.locator('.account-view [data-account=photo]').first().click()
  await page
    .locator('.photo-choice input[accept*="image"]')
    .first()
    .setInputFiles({ name: 'corrupt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('damaged') })
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('alert')).toContainText('Choose another photo')
  await expect(dialog.locator('input[type=file]').first()).toBeEnabled()
})

test('an oversized history file explains the batch limit', async ({ page }) => {
  await page.goto('/#demo/history')
  const csv = [
    columns.join(','),
    ...Array(104).fill('2026-12-01,19:30,90,Harbour,1,A,B,C,D,6-2 6-3,,,,'),
  ].join('\r\n')
  await page
    .locator('input[accept*="csv"]')
    .setInputFiles({ name: 'full-season.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await expect(page.getByText(/Split.*100.*header/i)).toBeVisible({ timeout: 2000 })
})

it('a used setup link is checked before asking for names', async ({ page }) => {
  const key = 'j'.repeat(43)
  let calls = 0
  await page.route('**/api/riot**', async (r) => {
    const req = r.request()
    if (req.method() === 'GET') return r.fulfill({ json: { lobby: { operator: false, groups: [] } } })
    const q = req.postDataJSON()
    expect(q.op).toBe('verifySetup')
    expect(q.setup === key).toBe(true)
    calls++
    return r.fulfill({
      status: 400,
      json: { error: 'This setup link was already used. Try a device or recovery link.' },
    })
  })
  await page.goto('/#setup/' + key)
  await expect(page.getByRole('alert')).toContainText('already used', { timeout: 2500 })
  expect(calls).toBe(1)
  await expect(page.locator('input[autocomplete=nickname]')).toHaveCount(0)
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await page.getByRole('link', { name: 'Open your squad' }).click()
  await expect(page.getByLabel('Your private link')).toHaveValue('')
})

it('an already claimed link pasted into the gateway can be replaced', async ({ page }) => {
  await page.route('**/api/riot**', (r) =>
    r.fulfill({ json: { lobby: { installation: 'claimed', operator: false, groups: [] } } }),
  )
  await page.goto('/#app')
  await page.getByRole('link', { name: /I’ve got a link/ }).click()
  const field = page.getByLabel('Your private link', { exact: true })
  await field.fill('#setup/' + 'b'.repeat(43))
  await expect(page.getByRole('alert')).toContainText('already used')
  await page.getByRole('link', { name: 'Open your squad' }).click()
  await expect(field).toHaveValue('', { timeout: 1500 })
})
