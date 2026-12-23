import { test, expect, type Page } from '@playwright/test'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function pick(page: Page, city: string) {
  await page.locator('.zone-current').click()
  await page.getByRole('searchbox').fill(city)
  await page.locator('.zone-results button').filter({ hasText: city }).first().click()
  await expect(page.locator('.zone-current')).toContainText(city)
}

test.use({ timezoneId: 'Asia/Tokyo' })
test('organiser and travelling player see one match on different days', async ({
  page,
  browser,
  baseURL,
}) => {
  const partner = await browser.newContext({
    timezoneId: 'America/Los_Angeles',
    locale: 'es-ES',
    viewport: { width: 340, height: 720 },
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await page.goto('/#create')
    await page.getByLabel('Squad name').fill('World tour')
    await page.getByLabel('Your nickname').fill('Mia')
    await button(page, 'Create squad').click()
    await button(page, 'Remind me on Home').click()
    await button(page, 'Create invite').click()
    await expect(page.getByLabel('Invite link')).toBeVisible()
    await page.getByText('Finish setting up', { exact: true }).click()
    await expect(page.locator('.zone-current')).toBeVisible()
    await expect(page.locator('.zone-current')).toContainText('Tokyo')
    await pick(page, 'Madrid')
    await page.getByLabel('Usual venue').fill('Central')
    await button(page, 'Save settings').click()
    await expect(page.getByText('Squad settings saved').first()).toBeVisible()
    const link = await page.getByLabel('Invite link').inputValue()
    const [group, token] = link.split('#join/')[1].split('/')
    const home = page.getByRole('link', { name: 'Go to squad' })
    const position = () => home.evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY))
    // Measure the resting position, then again with the approval visible.
    await expect(page.locator('.toast')).toHaveCount(0, { timeout: 8000 })
    const before = await position()
    const r = await partner.request.post(baseURL + '/api/riot', {
      data: { op: 'join', group, token, name: 'Luz' },
      headers: { 'X-Riot': '1', origin: baseURL! },
    })
    // Report the status without printing the private link or response.
    expect(r.status(), 'HTTP status when the travelling player joins').toBe(200)
    await button(page, 'Approve').waitFor()
    expect(Math.abs((await position()) - before)).toBeLessThanOrEqual(1)
    await button(page, 'Approve').click()
    await expect(page.getByTestId('join-request')).toHaveCount(0)
    await expect(page.getByRole('status').filter({ hasText: 'Luz' })).toBeVisible()
    expect(Math.abs((await position()) - before)).toBeLessThanOrEqual(1)
    await home.click()
    await button(page, 'Add match').first().click()
    await expect(page.locator('.zone-current')).toContainText('Madrid')
    await page.getByLabel('Date', { exact: true }).fill('2032-06-03')
    await page.getByLabel('Start time').fill('19:30')
    await expect(page.locator('.booking-sample .your-time')).toContainText('02:30 – 04:00 · Tokyo')
    await button(page, 'Add match & ask the squad').click()
    await expect(page.locator('.page-title')).toContainText('19:30 – 21:00 · Madrid')
    await expect(page.locator('.page-title .your-time')).toContainText('4 Jun')
    const guest = await partner.newPage()
    guest.on('pageerror', (e) => errors.push(e.message))
    await guest.goto(page.url())
    await expect(guest.locator('.page-title')).toContainText('19:30 – 21:00 · Madrid')
    await expect(guest.locator('.page-title .your-time')).toHaveText(
      'Tu hora local · 10:30 – 12:00 · Los Angeles',
    )
    await page.goto('/#s/' + group + '/admin')
    await pick(page, 'Lisbon')
    await button(page, 'Save settings').click()
    await expect(page.getByText('Squad settings saved', { exact: true })).toBeVisible()
    await guest.reload()
    await expect(guest.locator('.page-title')).toContainText('19:30 – 21:00 · Madrid')
    expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    expect(errors).toEqual([])
  } finally {
    await partner.close()
  }
})
test('an imported instant preselects the right repeated hour and changing day clears the choice', async ({
  page,
}) => {
  await page.goto('/#demo/book')
  await pick(page, 'Madrid')
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: 'example.ics',
      mimeType: 'text/calendar',
      buffer: Buffer.from('BEGIN:VEVENT\nDTSTART:20321031T013000Z\nDURATION:PT90M\nEND:VEVENT'),
    })
  await expect(page.getByLabel('Start time')).toHaveValue('02:30')
  await expect(button(page, '02:30 · UTC+1')).toHaveAttribute('aria-pressed', 'true')
  await button(page, '02:30 · UTC+2').click()
  await expect(page.locator('.booking-sample')).toContainText('02:30 UTC+2 – 03:00 UTC+1')
  await page.getByLabel('Date', { exact: true }).fill('2032-03-28')
  await expect(page.getByRole('alert')).toContainText('clock change')
  await page.getByLabel('Start time').fill('10:30')
  await expect(page.locator('.booking-sample')).toContainText('10:30 – 12:00 · Madrid')
  await expect(page.getByRole('alert')).toHaveCount(0)
})
