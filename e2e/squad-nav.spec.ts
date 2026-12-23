import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
it('identity and focus follow all five squad screens and the two preference controls stay in My account', async ({
  page,
}) => {
  const h = make()
  try {
    const { admin, group, members } = await h.squad(2)
    let user = admin
    await page.route('**/api/riot**', async (r) => {
      const req = r.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
      await r.fulfill({
        json: await user.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
      })
    })
    await page.goto('/#s/' + group)
    const header = page.locator('.club-header')
    await expect(header).toContainText('The Test Club', { timeout: 3500 })
    await expect(header.locator('.language-control')).toHaveCount(0)
    await expect(header.getByRole('button', { name: /Light mode|Dark mode/ })).toHaveCount(0)
    const tabs = header.locator('.tab-bar button')
    for (const [i, section] of ['Home', 'Matches', 'Cup', 'Stats', 'Squad', 'Home'].entries()) {
      if (i > 0) await tabs.nth(i % 5).click()
      await expect(page).toHaveTitle(section + ' · The Test Club')
      await expect(page.locator('main h1').first()).toBeFocused()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await header.getByRole('button', { name: 'My account' }).click()
    await expect(page.locator('main .language-control select')).toBeVisible()
    const theme = page.getByRole('switch', { name: 'Dark mode' })
    const mode = await theme.getAttribute('aria-checked')
    await theme.click()
    await expect(theme).not.toHaveAttribute('aria-checked', mode!)
    await tabs.nth(2).click()
    const official = page.locator('.cup-official').first()
    await expect(official).toContainText('You start and end the season.')
    await expect(official).toContainText('Organiser · You')
    user = members[1]
    await page.reload()
    await expect(official).toContainText('Liv starts and ends the season.')
    await expect(official).not.toContainText('admin')
    await official.getByRole('button', { name: /Liv/ }).first().click()
    await expect(page).toHaveURL(/\/player\//)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('changing squads updates the label and title even on the same tab', async ({ page }) => {
  const h = make()
  try {
    const first = await h.squad(4),
      second = await h.squad(4)
    const g = (await second.admin.get()).board!.group
    await second.admin.act({ type: 'prefs', name: 'Harbour Smashers', settings: g.settings })
    await page.route('**/api/riot**', async (r) => {
      const req = r.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      const id = body?.group ?? u.searchParams.get('group')
      await r.fulfill({ json: await (id === first.group ? first : second).admin.hit(body, u.search) })
    })
    for (const club of [first, second]) {
      await page.goto('/#s/' + club.group + '/stats')
      const label = club === first ? 'The Test Club' : 'Harbour Smashers'
      await expect(page).toHaveTitle('Stats · ' + label, { timeout: 4000 })
      await expect(page.locator('.club-header .squad-mark b')).toHaveText(label)
      await expect(page.locator('main h1').first()).toBeFocused()
    }
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('demo player, exit and preferences remain reachable across phone widths', async ({ page }) => {
  await page.goto('/#demo')
  for (const width of [320, 390, 440, 460, 520, 768, 920]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(page.getByLabel('Demo player')).toBeVisible({ timeout: 2400 })
    await expect(page.locator('.demo-bar .language-control select')).toBeVisible()
    await expect(page.locator('.demo-bar .theme-switch')).toBeVisible()
    await expect(page.locator('a:visible').filter({ hasText: 'Exit demo' }).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
