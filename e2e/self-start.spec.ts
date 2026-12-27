import { expect } from '@playwright/test'
import { it } from './intercepted'
import { fits } from './match-players'
import { randomBytes } from 'node:crypto'
import type { InstallStatus } from '../shared/protocol'

it('Check again reads the installation status in place and preserves the page', async ({ page }) => {
  let installation: InstallStatus = 'database'
  let writes = 0
  await page.route('**/api/riot**', (r) => {
    if (r.request().method() !== 'GET') writes++
    return r.fulfill({ json: { lobby: { groups: [], operator: false, installation } } })
  })
  await page.goto('/#start')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText('Nowhere to keep score.')
  await page.evaluate(() => (document.documentElement.dataset.checking = 'same'))
  for (const [next, title] of [
    ['wrong-database', 'That database isn’t ours.'],
    ['unavailable', 'The database isn’t answering.'],
    ['missing', 'One setting left.'],
  ] as const) {
    installation = next
    await page.getByRole('button', { name: 'Check again' }).click()
    await expect(heading).toHaveText(title)
    await expect(page.locator('html')).toHaveAttribute('data-checking', 'same')
    await expect(page.getByRole('link', { name: 'Open Cloudflare' })).toHaveCount(
      next === 'unavailable' ? 0 : 1,
    )
    await fits(page)
  }
  installation = 'ready'
  await page.getByRole('button', { name: 'Check again' }).click()
  await page.getByRole('link', { name: 'Set up the first squad' }).click()
  await expect(heading).toHaveText('Prove it’s your server.')
  expect(writes).toBe(0)
})

it('a lost setup code has safe browser instructions, a hidden field and no storage', async ({
  page,
}) => {
  const code = randomBytes(32).toString('base64url')
  let writes = 0
  await page.route('**/api/riot**', (r) => {
    if (r.request().method() === 'GET')
      return r.fulfill({ json: { lobby: { groups: [], installation: 'ready', operator: false } } })
    writes++
    const x = r.request().postDataJSON()
    expect(x.op).toBe('verifySetup')
    expect(x.setup === code).toBe(true)
    return r.fulfill({
      status: 400,
      json: { error: 'That setup code didn’t match. Use the code from your Cloudflare setup.' },
    })
  })
  await page.goto('/#create')
  const box = page.getByLabel('Setup code', { exact: true })
  await expect(box).toHaveAttribute('type', 'password')
  const next = page.getByRole('button', { name: 'Unlock setup' })
  await expect(next).toBeDisabled()
  await box.fill(code)
  await page.getByText('Lost the code?', { exact: true }).click()
  await expect(page.getByText('On your own machine')).toBeVisible()
  await fits(page)
  await page.getByText('Lost the code?', { exact: true }).click()
  await next.click()
  await expect(page.getByRole('alert')).toContainText('Check for a missing character at either end.')
  await expect(box).toHaveAttribute('type', 'password')
  expect(
    await page.evaluate(
      (c) => JSON.stringify([location.href, history.state, localStorage, sessionStorage]).includes(c),
      code,
    ),
  ).toBe(false)
  expect(writes).toBe(1)
  await fits(page)
})
