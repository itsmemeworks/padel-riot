import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
it('a slow settings save cannot lose the venue when the organiser opens their first booking', async ({
  page,
}) => {
  const h = make()
  h.rt.reportUsage = async () => {}
  const { group, admin } = await h.squad(1)
  let release!: () => void
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  let saves = 0
  try {
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      if (body?.action?.type === 'prefs') {
        saves++
        await held
      }
      await route.fulfill({ json: await admin.hit(body, url.search) })
    })
    await page.goto('/#s/' + group + '/kickoff')
    await page.getByText('Finish setting up', { exact: true }).click()
    const venue = page.getByLabel('Usual venue')
    await venue.fill('Riverside')
    const usage = page.getByRole('switch', { name: /Share usage counts/ })
    await usage.click()
    await expect(usage).toBeChecked()
    await usage.click()
    await expect(usage).not.toBeChecked()
    const next = page.getByRole('link', { name: 'Add first match' })
    await page.getByRole('button', { name: 'Save settings' }).click()
    await expect.poll(() => saves).toBe(1)
    await next.evaluate((link: HTMLAnchorElement) => link.click())
    await expect(page).toHaveURL(/\/kickoff$/, { timeout: 1600 })
    await expect(next).toBeDisabled()
    await expect(page.getByText('Squad settings saved', { exact: true })).toHaveCount(0)
    release()
    await expect(page.getByText('Squad settings saved', { exact: true })).toBeVisible()
    await expect(next).toBeEnabled()
    await next.click()
    await expect(page.getByLabel('Venue', { exact: true })).toHaveValue('Riverside')
    expect(saves).toBe(1)
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
