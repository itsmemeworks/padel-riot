import { it } from './intercepted'
import { players } from './match-players'
import { expect, type Request } from '@playwright/test'

it('a host deployment can be dismissed or reloaded from Home without interrupting a draft', async ({
  page,
  baseURL,
}) => {
  const reply = await page.request.post('/api/riot', {
    data: {
      op: 'create',
      data: {
        name: 'Evening Club',
        admin: 'Lou',
        courtName: 'Lou',
        settings: {
          capacity: 5,
          history: false,
          chat: true,
          photos: false,
          venue: 'The courts',
          timeZone: 'Europe/Madrid',
        },
      },
    },
    headers: { 'X-Riot': '1', origin: baseURL! },
  })
  expect(reply.ok()).toBeTruthy()
  const id = (await reply.json()).board.group.id
  const home = '/#s/' + id
  await page.goto(home + '/book')
  async function start() {
    await page.getByRole('button', { name: /Type it in/ }).click()
    await page.getByRole('button', { name: 'Somewhere else' }).click()
  }
  async function discard() {
    await page.goto(home)
    const guard = page.getByRole('alertdialog')
    if (await guard.isVisible()) await guard.getByRole('button').last().click()
  }
  await start()
  const venue = page.getByLabel('Venue', { exact: true })
  await venue.fill('Unsaved venue')
  const reload = page.getByRole('button', { name: 'Reload app' })
  const banner = page.locator('.host-update')
  let probes = 0
  let navigation = 0
  let update = 'offline'
  await page.route(baseURL + '/', (route) => {
    if (route.request().isNavigationRequest()) {
      navigation++
      return route.continue()
    }
    probes++
    if (update === 'offline') return route.abort()
    if (update === 'gateway')
      return route.fulfill({ contentType: 'text/html', body: '<html>Connection unavailable</html>' })
    return route.fulfill({
      contentType: 'text/html',
      body:
        '<html><head><script type="module" crossorigin src="/assets/index-' +
        update +
        '.js"></script></head></html>',
    })
  })
  async function restore(n: number) {
    // The route runs before the browser has received the response. A restore
    // while a check is pending is deliberately coalesced with the first one.
    const isProbe = (request: Request) =>
      request.url() === baseURL + '/' && !request.isNavigationRequest()
    const completed =
      update === 'offline'
        ? page.waitForEvent('requestfailed', isProbe)
        : page.waitForEvent('requestfinished', isProbe)
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++)
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    })
    await completed
    expect(probes).toBe(n)
  }
  await restore(1)
  await discard()
  await expect(reload).toHaveCount(0)
  update = 'gateway'
  await restore(2)
  await expect(reload).toHaveCount(0)
  update = 'newEntry'
  await restore(3)
  await expect(reload).toBeVisible()
  await banner.getByRole('button', { name: 'Close' }).click()
  await expect(reload).toHaveCount(0)
  await page.goto(home + '/book')
  await start()
  await venue.fill('Second draft')
  update = 'newerEntry'
  await restore(4)
  await expect(banner).toContainText('Finish here first')
  await expect(reload).toHaveCount(0)
  await expect(venue).toHaveValue('Second draft')
  expect(navigation).toBe(0)
  await discard()
  await expect(reload).toBeVisible()
  await reload.click()
  await expect.poll(() => navigation).toBe(1)
  await expect(page.locator('.squad-mark').first()).toContainText('Evening Club')
  await expect(banner).toHaveCount(0)
  expect(new URL(page.url()).hash).toBe('#s/' + id)
})

it('a live read signals a deployment on the match page, without reloading or discarding a chat draft', async ({
  page,
  browser,
}) => {
  const s = await players(browser, page, 2)
  try {
    const game = (await s.act(0, { type: 'book', booking: s.booking })).game!
    const match = s.paths + 'match/' + game
    const origin = new URL(match).origin
    const banner = page.locator('.host-update')
    let probes = 0
    await page.route(origin + '/', async (route) => {
      if (route.request().isNavigationRequest()) return route.continue()
      probes++
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="module" src="/assets/index-nextVersion.js"></script>',
      })
    })
    let release = false
    await page.route(origin + '/api/riot**', async (route) => {
      if (!release) return route.continue()
      const response = await route.fetch()
      expect(response.headers()['x-riot-version']).toBeTruthy()
      await route.fulfill({ response, headers: { ...response.headers(), 'x-riot-version': '0.99.0' } })
    })
    await s.via(0, 'match/' + game)
    const chat = page.getByRole('button', { name: 'Chat', exact: true })
    const inline = page.getByRole('region', { name: 'Match chat' }).getByRole('textbox')
    await expect(chat.or(inline)).toBeVisible()
    await expect(banner).toHaveCount(0)
    release = true
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(banner).toBeVisible({ timeout: 18000 })
    await expect(page).toHaveURL(match)
    if (await chat.isVisible()) await chat.click()
    const message = page.getByLabel('Message', { exact: true })
    await message.fill('This is still a draft.')
    await expect(banner).toContainText('Finish here first')
    await expect(banner.getByRole('button', { name: /Reload/ })).toHaveCount(0)
    await expect(message).toHaveValue('This is still a draft.')
    expect(probes).toBe(1)
    if (await page.locator('.match-tabs').isVisible())
      await page.getByRole('button', { name: 'Court', exact: true }).click()
    await expect(banner).toBeVisible()
    await banner.getByRole('button', { name: 'Close' }).click()
    await expect(banner).toHaveCount(0)
  } finally {
    await page.unrouteAll({ behavior: 'ignoreErrors' })
    await s.cleanup()
  }
})
