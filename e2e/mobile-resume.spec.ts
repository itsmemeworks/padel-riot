import { it } from './intercepted'
import { picture } from './readability'
import { expect } from '@playwright/test'

it('Home reconnects when connectivity returns without another online event', async ({ page }) => {
  let reads = 0
  await page.route('**/api/riot', (route) => {
    if (route.request().method() !== 'GET') return route.continue()
    reads++
    if (reads <= 2) return route.abort('internetdisconnected')
    return route.continue()
  })
  await page.goto('/#app')
  await expect(page.locator('.offline-schedule')).toBeVisible()
  // Some browsers deliver online while the first retry still cannot reach the host.
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect.poll(() => reads).toBeGreaterThan(1)
  await expect(page.locator('.offline-schedule')).toHaveCount(0, { timeout: 6000 })
  const invite = page.locator('main a[href="#enter"]')
  await expect(invite).toBeVisible()
  await expect(page.locator('.entry-card .error')).toHaveCount(0)
  expect(reads).toBe(3)
  await picture(page, 'online-welcome')
  await invite.click()
  await expect(page.locator('main a[href="#returning"]')).toBeVisible()
})
it('a visible ranking replay responds to Play before a delayed intersection update', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const observe = IntersectionObserver.prototype.observe
    IntersectionObserver.prototype.observe = function (target: Element) {
      if (!target.matches('.sprint, #replay .arrive')) observe.call(this, target)
    }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#replay')
  const card = page.locator('.race-board')
  const slider = card.getByRole('slider', { name: 'Rankings after match' })
  await slider.focus()
  await expect
    .poll(
      () =>
        slider.evaluate((node) => {
          const panel = node.closest('#replay > div')!
          return [getComputedStyle(panel).opacity, getComputedStyle(panel).transform]
        }),
      { timeout: 1250 },
    )
    .toEqual(['1', 'none'])
  await slider.press('Home')
  await expect(slider).toHaveValue('1')
  await card.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(slider).not.toHaveValue('1', { timeout: 4000 })
  await card.getByRole('button', { name: 'Pause', exact: true }).click()
  const now = await slider.inputValue()
  await page.waitForTimeout(500)
  await expect(slider).toHaveValue(now)
})
