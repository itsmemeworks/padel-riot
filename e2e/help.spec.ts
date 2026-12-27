import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { clipboard, sandboxClipboard } from './entry'
import { picture } from './readability'
import { players } from './match-players'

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

it('local help points to the host before sign-in and copies only its address for a player', async ({
  page,
  browser,
}) => {
  await page.goto('/#start')
  await page.locator('[data-preferences]').click()
  const link = page.getByRole('link', { name: 'Help without signing in' })
  await expect(link).toHaveAttribute('href', '#about')
  await link.click()
  const owner = page.getByText('Ask whoever runs the server')
  await expect(owner).toBeVisible()
  await owner.scrollIntoViewIfNeeded()
  await picture(page, 'guest-host')
  await expect(page.locator('textarea')).toHaveCount(0)
  const s = await players(browser, page, 1)
  try {
    await sandboxClipboard(page)
    await s.via(0, 'account/host')
    await expect(page.getByRole('heading', { name: 'Your host runs this one.' })).toBeVisible()
    await page.getByRole('button', { name: 'Copy the address' }).click()
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await clipboard(page)).toBe(new URL(s.paths).origin)
    await expect(page.locator('.guide-call textarea')).toHaveCount(0)
    await picture(page, 'member-host')
  } finally {
    await s.cleanup()
  }
})
