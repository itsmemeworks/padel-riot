import { test, expect } from '@playwright/test'
import { picture } from './readability'

const entry = '**/assets/index-*.js'
test('a blocked entry shows help in the selected language and a manual reload keeps the route', async ({
  page,
}) => {
  await page.route(entry, (route) => route.abort())
  await page.goto('/?lang=es#app')
  const button = page.getByRole('button', { name: 'Recargar la app' })
  await expect(button).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('No se ha podido abrir Padel Riot.')
  await page.unroute(entry)
  await button.click()
  const invite = page.locator('main a[href="#enter"]')
  await expect(invite).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', /^es(?:-|$)/)
  await expect(page).toHaveURL(/\?lang=es#app$/)
  await picture(page, 'recovered-welcome')
  await invite.click()
  await expect(page).toHaveURL(/\?lang=es#enter$/)
  await expect(page.locator('main a[href="#returning"]')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\?lang=es#app$/)
  await expect(invite).toBeVisible()
})
test('a missing lazy chunk has a working fallback even when storage is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw Error('Disabled')
      },
    }),
  )
  await page.route('**/assets/App-*.js', (route) => route.abort())
  await page.goto('/#app')
  await expect(page.getByRole('alert')).toContainText('Padel Riot couldn’t open.')
  await expect(page.getByRole('button', { name: 'Reload app' })).toBeEnabled()
})
test('an old build retries once, even when the old files keep coming back', async ({
  page,
  baseURL,
}) => {
  let visits = 0
  let retries = 0
  await page.route(baseURL + '/', (route) => {
    if (route.request().isNavigationRequest()) {
      visits++
      if (visits > 2) return route.abort()
      return route.continue()
    }
    retries++
    return route.fulfill({
      contentType: 'text/html',
      body: '<script type="module" src="/assets/index-replacement.js"></script>',
    })
  })
  await page.route(entry, (route) => route.abort())
  await page.goto('/#app').catch(() => {})
  await expect.poll(() => visits).toBe(2)
  await expect(page.getByRole('button', { name: 'Reload app' })).toBeVisible()
  await expect(page).toHaveURL(/#app$/)
  expect(retries).toBe(1)
})
