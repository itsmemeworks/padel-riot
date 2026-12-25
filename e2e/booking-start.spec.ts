import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
it('a slow settings save cannot lose the venue when the organiser opens their first booking', async ({
  page,
}) => {
  const h = make()
  h.rt.reportUsage = async () => {}
  const { group, admin } = await h.squad(1, true)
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
    await page.getByRole('button', { name: /Where do you play/ }).click()
    const venue = page.getByLabel(/Where do you usually play/)
    await venue.fill('Riverside')
    const usage = page.getByRole('switch', { name: /Share usage counts/ })
    await usage.click()
    await expect(usage).toBeChecked()
    await usage.click()
    await expect(usage).not.toBeChecked()
    const save = page.getByRole('button', { name: 'Save the house rules' })
    await save.click()
    await expect.poll(() => saves).toBe(1)
    await expect(page).toHaveURL(/\/start\/finish$/)
    await expect(save).toBeDisabled()
    const colour = page.getByRole('button', { name: /Squad colours and badge/ })
    await expect(colour).toBeDisabled()
    await expect(colour).toHaveAttribute('type', 'button')
    await expect(venue).toBeDisabled()
    await expect(venue).toHaveValue('Riverside')
    await expect(page.getByText('Settings saved', { exact: true })).toHaveCount(0)
    release()
    await expect(page.getByText('Settings saved', { exact: true }).first()).toBeVisible()
    await expect(page).toHaveURL(new RegExp('/' + group + '$'))
    await page.goto('/#s/' + group + '/book')
    await page.getByRole('button', { name: /Type it in/ }).click()
    await expect(
      page
        .getByText('Riverside', { exact: false })
        .first()
        .or(page.locator('input[value=Riverside]'))
        .first(),
    ).toBeVisible()
    expect(saves).toBe(1)
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('setup cannot move under a finger while the invite is being created', async ({ page }) => {
  const h = make()
  const { group, admin } = await h.squad(1, true)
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
    await page.getByRole('button', { name: 'Put your mates on it' }).click()
    const issue = page.getByRole('button', { name: /Make an invite|Swap it for a new link/ }).first()
    const replace = (await issue.innerText()).includes('Swap')
    await issue.click()
    if (replace) await page.getByRole('button', { name: 'Stop the old link' }).click()
    const held = page.getByRole('button', { name: replace ? 'Stop the old link' : 'Creating…' })
    await expect(held).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Copy link', exact: true })).toHaveCount(0)
    release()
    await expect(page.getByRole('button', { name: 'Copy link', exact: true })).toBeEnabled()
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
