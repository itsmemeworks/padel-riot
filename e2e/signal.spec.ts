import { it } from './intercepted'
import { expect } from '@playwright/test'
import { players, fits } from './match-players'

it('a detected build waits beside an unsaved change and stays dismissed for that build', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 4)
  try {
    await s.via(0, 'book')
    await page.getByRole('button', { name: /Type it in/ }).click()
    await page.getByRole('button', { name: 'Somewhere else' }).click()
    const venue = page.getByLabel('Venue', { exact: true })
    await venue.fill('My unsaved court')
    const origin = new URL(s.paths).origin
    let n = 1
    await page.route(origin + '/', (route) =>
      route.request().isNavigationRequest()
        ? route.continue()
        : route.fulfill({
            contentType: 'text/html',
            body: '<script type="module" src="/assets/index-January' + n + '.js"></script>',
          }),
    )
    const probe = () =>
      page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    await probe()
    const strip = page.locator('.host-update')
    await expect(strip).toContainText('new version')
    await expect(strip.getByRole('button', { name: /Reload/ })).toHaveCount(0)
    await expect(venue).toHaveValue('My unsaved court')
    await fits(page)
    await page.goto(s.paths + 'stats')
    const leave = page.getByRole('alertdialog')
    if (await leave.isVisible()) await leave.getByRole('button').last().click()
    await expect(strip.getByRole('button', { name: /Reload/ })).toBeVisible()
    await strip.getByRole('button', { name: 'Close' }).click()
    await page.reload()
    await expect(page.locator('main .app-section h1').first()).toBeVisible()
    await probe()
    await expect(strip).toHaveCount(0)
    n++
    await page.waitForTimeout(180)
    await probe()
    await expect(strip).toBeVisible()
    await expect(strip.getByRole('button', { name: /Reload/ })).toBeEnabled()
    await strip.getByRole('button', { name: /Reload/ }).click()
    await expect(page).toHaveURL(s.paths + 'stats')
    await expect(page.locator('main .app-section h1').first()).toBeVisible()
    await expect(strip).toHaveCount(0)
  } finally {
    await s.cleanup()
  }
})

it('a dropped connection leaves the current page intact with a stamped read-only view', async ({
  browser,
  page,
}) => {
  const s = await players(browser, page, 5)
  try {
    const id = (await s.act(0, { type: 'book', booking: s.booking })).game!
    for (let i = 1; i < 5; i++) await s.act(i, { type: 'answer', game: id, yes: true })
    await s.via(0, 'match/' + id)
    await expect(page.locator('.match-hub')).toBeVisible()
    await page.route('**/api/riot**', (route) => route.abort())
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(page.locator('.network-strip')).toContainText(/No connection.*[0-9]+:[0-9]+/)
    await expect(page.locator('.match-hub')).toBeVisible()
    await expect(page.locator('.network-strip button')).toHaveText('Try now')
    await page.reload()
    const read = page.locator('.offline-schedule')
    await expect(read).toContainText('No signal')
    for (const word of ['Harbour', 'Finn', 'Jay', 'Zoe']) await expect(read).toContainText(word)
    await expect(read.locator('form')).toHaveCount(0)
    await fits(page)
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await read.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('.match-hub')).toBeVisible()
    await expect(page.locator('.network-strip')).toHaveCount(0)
  } finally {
    await s.cleanup()
  }
})
