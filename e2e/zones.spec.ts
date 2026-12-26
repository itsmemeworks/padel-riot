import { test, expect, type Page } from '@playwright/test'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
import { clipboard, sandboxClipboard, createHere } from './entry'
async function pick(page: Page, home: string, city: string, first = false) {
  await page.goto(home + '/admin/setup')
  const settings = page.locator('.admin-basic')
  const zone = page.locator('[data-admin=zone]')
  if (first) {
    await expect(zone).toContainText('Tokyo')
    await page.getByLabel(/Where you usually play/).fill('Central')
  }
  await zone.click()
  await page.getByRole('searchbox', { name: 'Search city or time zone' }).fill(city)
  await page.locator('.town-index .town-group button').filter({ hasText: city }).first().click()
  await page.locator('dialog[open] .primary').click()
  await expect(zone).toContainText(city)
  await settings.getByRole('button', { name: 'Save for everyone' }).click()
  await expect(page.getByText('Saved for everyone').first()).toBeVisible()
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
    await sandboxClipboard(page)
    const home = await createHere(page, 'World tour', 'Mia')
    await pick(page, home, 'Madrid', true)
    await page.goto(home + '/invite')
    await button(page, 'Make an invite').click()
    await button(page, 'Copy link').click()
    const [group, token] = (await clipboard(page)).split('#join/')[1].split('/')
    // Incoming requests must not shift the action under a pointer.
    const copy = button(page, 'Copy link')
    // Pressing scales the button about its centre. Its painted top can
    // still be recovering when the response arrives. Compare the target
    // after the press settles, without sleeping or allowing layout drift.
    const position = () =>
      copy.evaluate(async (el) => {
        await Promise.allSettled(el.getAnimations().map((a) => a.finished))
        return Math.round(el.getBoundingClientRect().top + scrollY)
      })
    await expect(page.locator('.toast')).toHaveCount(0, { timeout: 8000 })
    const before = await position()
    const r = await partner.request.post(baseURL + '/api/riot', {
      data: { op: 'join', group, token, name: 'Luz' },
      headers: { 'X-Riot': '1', origin: baseURL! },
    })
    // Report the status without printing the private link or response.
    expect(r.status(), 'HTTP status when the travelling player joins').toBe(200)
    await expect(page.getByText('Luz wants in')).toBeVisible()
    expect(Math.abs((await position()) - before)).toBeLessThanOrEqual(1)
    await button(page, 'Review').click()
    const approve = button(page, 'Let Luz in')
    await expect(approve).toBeVisible()
    await approve.click()
    await expect(approve).toHaveCount(0)
    await page.goto(home + '/invite')
    await expect(page.getByText('Luz wants in')).toHaveCount(0)
    await page.goto(home + '/book')
    await page.getByRole('button', { name: /Type it in/ }).click()
    await page.locator('.when-zone summary').click()
    await expect(page.locator('.zone-current')).toContainText('Madrid')
    await page.locator('input[accept*="ics"]').setInputFiles({
      name: 'night.ics',
      mimeType: 'text/calendar',
      buffer: Buffer.from(
        'BEGIN:VEVENT\nDTSTART:20320603T173000Z\nDURATION:PT90M\nLOCATION:Central\nEND:VEVENT',
      ),
    })
    await expect(page.locator('.ticket-stub')).toContainText('19:30')
    await expect(page.locator('.ticket-stub')).toContainText('21:00')
    await expect(page.locator('.booking-page .your-time')).toContainText('02:30 – 04:00 · Tokyo')
    await button(page, 'Tell everyone').click()
    await button(page, 'See the match').click()
    await expect(page.locator('.night-hook')).toContainText('19:30 · Madrid')
    await expect(page.locator('.night-hook .your-time')).toContainText('4 Jun')
    const guest = await partner.newPage()
    guest.on('pageerror', (e) => errors.push(e.message))
    await guest.goto(page.url())
    await expect(guest.locator('.night-hook')).toContainText('19:30 · Madrid')
    await expect(guest.locator('.night-hook .your-time')).toHaveText(
      'Tu hora local · 10:30 – 12:00 · Los Angeles',
    )
    await pick(page, home, 'Lisbon')
    await guest.reload()
    await expect(guest.locator('.night-hook')).toContainText('19:30 · Madrid')
    await expect(guest.locator('.night-hook .your-time')).toContainText('10:30 – 12:00')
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
  await page.getByRole('button', { name: /Type it in/ }).click()
  await page.locator('.when-zone summary').click()
  await page.locator('.zone-current').click()
  await page.getByRole('searchbox').fill('Madrid')
  await page.locator('.town-index .town-group button').filter({ hasText: 'Madrid' }).first().click()
  await expect(page.locator('.zone-current')).toContainText('Madrid')
  await page.locator('input[accept*="ics"]').setInputFiles({
    name: 'example.ics',
    mimeType: 'text/calendar',
    buffer: Buffer.from('BEGIN:VEVENT\nDTSTART:20321031T013000Z\nDURATION:PT90M\nEND:VEVENT'),
  })
  const choice = page.locator('.clock-choice')
  const second = page.getByRole('button', { name: /The second one.*UTC\+1/ })
  const first = page.getByRole('button', { name: /The first one.*UTC\+2/ })
  const stub = page.locator('.ticket-stub')
  await expect(stub).toContainText('02:30')
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(stub).toContainText('04:00')
  await first.click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await expect(stub).toContainText('03:00')
  await expect(page.locator('.booking-page .your-time')).toContainText('09:30 – 11:00 · Tokyo')
  await page.locator('input[accept*="ics"]').setInputFiles({
    name: 'spring.ics',
    mimeType: 'text/calendar',
    buffer: Buffer.from('BEGIN:VEVENT\nDTSTART:20320328T023000\nDURATION:PT90M\nEND:VEVENT'),
  })
  // The invalid event must not replace the earlier ticket.
  await expect(page.getByRole('alert')).toContainText('clock change')
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await second.click()
  await page.evaluate(() => {
    const ev = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(ev, 'clipboardData', {
      value: {
        getData: () => 'Padel, Sunday 28 March 2032 at 02:30 for 90 min. Riverside Padel, Court 3.',
      },
    })
    document.body.dispatchEvent(ev)
  })
  await expect(choice.getByRole('alert')).toContainText('The clocks go straight from 02:00 to 03:00.')
  await page.getByRole('button', { name: /Just after the clocks change/ }).click()
  await expect(stub).toContainText('03:00')
  await expect(stub).toContainText('04:30')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(first).toHaveCount(0)
  await expect(page.locator('.booking-page .your-time')).toContainText('10:00 – 11:30 · Tokyo')
})
