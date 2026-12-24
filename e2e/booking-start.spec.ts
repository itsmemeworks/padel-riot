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

it('setup cannot move under a finger while the invite is being created', async ({ page }) => {
  const h = make()
  const { group, admin } = await h.squad(1)
  let release!: () => void
  const created = new Promise<void>((resolve) => {
    release = resolve
  })
  try {
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      if (body?.op === 'issue') await created
      await route.fulfill({ json: await admin.hit(body, url.search) })
    })
    await page.goto('/#s/' + group + '/kickoff')
    const issue = page.getByRole('button', { name: /Create invite|Replace link/ })
    const replace = (await issue.innerText()).includes('Replace link')
    await issue.click()
    if (replace)
      await page
        .getByRole('alertdialog', { name: 'Replace link' })
        .getByRole('button', { name: 'Replace link', exact: true })
        .click()
    const finish = page.locator('.finish-setup summary')
    await expect(finish).toHaveJSProperty('inert', true, { timeout: 3000 })
    await expect(page.getByRole('button', { name: 'Creating…' })).toBeDisabled()
    release()
    await finish.click()
    await expect(page.getByLabel('Invite link')).toBeVisible()
    await expect(page.locator('.zone-current')).toBeVisible()
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
