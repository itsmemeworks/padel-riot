import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'

it('the help book shows the actual host and keeps player data out of external links', async ({
  page,
}) => {
  const h = make()
  try {
    const { group, members, admin } = await h.squad(4, true)
    let user = members.find((p) => p !== admin)!
    await page.route('**/api/riot**', async (r) => {
      const req = r.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
      await r.fulfill({
        json: await user.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
      })
    })
    await page.goto('/#s/' + group + '/account/help')
    const intro = page.locator('.guide-call')
    await expect(intro).toContainText(new URL(page.url()).host)
    const list = page.locator('.guide-notes')
    await expect(page.getByText('Write to support', { exact: true })).toHaveCount(0)
    await expect(list.getByText('What a pass is for')).toHaveCount(0)
    for (const link of await list.getByRole('link').all()) {
      const url = new URL((await link.getAttribute('href'))!)
      expect(url.pathname).toBe('/about.html')
      expect(url.href).not.toContain(group)
      await expect(link).toHaveAttribute('rel', /noreferrer/)
    }
    await list.getByText('When a score counts').click()
    await expect(list.getByText(/No objections in 12 hours/)).toBeVisible()
    await list.getByRole('button', { name: /Delete my profile/ }).click()
    await expect(page).toHaveURL(/\/account\/delete$/)
    user = admin
    await page.goto('about:blank')
    await page.goto('/#s/' + group + '/account/host')
    await expect(intro).toBeVisible()
    await expect(list.getByRole('button', { name: /Delete my profile/ })).toHaveCount(0)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
