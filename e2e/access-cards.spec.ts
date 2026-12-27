import { expect, type Page } from '@playwright/test'
import { it as test } from './intercepted'
import { randomBytes, randomUUID } from 'node:crypto'
import { fits } from './match-players'

const temporary = (flow: 'recover' | 'device') =>
  '/#' + flow + '/' + randomUUID() + '/' + randomBytes(32).toString('base64url')
const safe = async (p: Page, link: string) => {
  const noSecret = await p.evaluate(
    (temporaryKey) =>
      !JSON.stringify([
        document.body.innerText,
        history.state,
        localStorage,
        sessionStorage,
        location.href,
      ]).includes(temporaryKey),
    link.split('/').at(-1)!,
  )
  expect(noSecret).toBe(true)
  await fits(p)
}

test('a device link needs an explicit yes and distinguishes a full list from a stale link', async ({
  page,
}) => {
  let writes = 0
  await page.route('**/api/riot**', async (route) => {
    if (route.request().method() === 'GET') return route.continue()
    writes++
    expect(route.request().postDataJSON().op).toBe('device')
    return route.fulfill(
      writes === 1
        ? {
            status: 400,
            json: { error: 'Sign out an old device before linking another.', errorCode: 'validation' },
          }
        : {
            status: 403,
            json: { error: 'Open a valid invite, device link or recovery link.', errorCode: 'access' },
          },
    )
  })
  const link = temporary('device')
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Add this browser?' })).toBeVisible()
  await page.getByText('No, stop', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Good mates. Bad losers.' })).toBeVisible()
  expect(writes).toBe(0)
  await page.goto(link)
  const add = page.getByRole('button', { name: 'Yes, this is mine' })
  await add.click()
  await expect(page.getByRole('heading', { name: 'That’s eight devices already.' })).toBeVisible()
  await safe(page, link)
  await page.getByText('Paste a new link', { exact: true }).click()
  const later = temporary('device')
  await page.getByRole('textbox').fill('One time only ' + new URL(later, page.url()).href)
  await add.click()
  await expect(page.getByText(/Device links work once/)).toBeVisible()
  await safe(page, later)
  expect(writes).toBe(2)
})

test('retry checks only the private link proof, never an unchecked recovery', async ({ page }) => {
  const link = temporary('recover')
  let checks = 0
  const calls: string[] = []
  await page.route('**/api/riot**', (route) => {
    const req = route.request()
    if (req.method() === 'GET') return route.continue()
    const data = req.postDataJSON()
    calls.push(data.op)
    if (data.op === 'previewRecovery') {
      expect('token' in data).toBe(false)
      checks++
      if (checks === 1) return route.fulfill({ status: 503, json: { error: 'Unavailable' } })
      return route.fulfill({
        json: { recoveryPreview: { player: 'A'.repeat(22), squad: 'Z'.repeat(42) } },
      })
    }
    return route.fulfill({
      status: 403,
      json: { error: 'Open a valid invite, device link or recovery link.', errorCode: 'access' },
    })
  })
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'We couldn’t check it.' })).toBeVisible()
  await page.getByRole('button', { name: 'Try again' }).click()
  const save = page.getByRole('button', { name: 'Bring my profile back' })
  await expect(save).toBeDisabled()
  await expect(page.getByText('A'.repeat(22), { exact: true })).toBeVisible()
  await expect(page.getByText('Z'.repeat(42), { exact: true })).toBeVisible()
  await expect(page.getByText(/invite.*waiting/i)).toBeVisible()
  await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important'))
  await safe(page, link)
  await page.locator('form').evaluate((f) => (f as HTMLFormElement).requestSubmit())
  await page.getByRole('checkbox', { name: 'This is my profile' }).check()
  expect(calls).toEqual(['previewRecovery', 'previewRecovery'])
  await save.click()
  await expect(page.getByRole('heading', { name: 'That link’s out of date.' })).toBeVisible()
  await expect(page.getByText('A'.repeat(22))).toHaveCount(0)
  await expect(page.getByText('Paste a newer one', { exact: true })).toBeVisible()
  await safe(page, link)
  expect(calls).toEqual(['previewRecovery', 'previewRecovery', 'recover'])
})
