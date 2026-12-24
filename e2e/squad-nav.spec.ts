import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'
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

it('court art leaves the headline and venue clear and the six-player count fits in both languages', async ({
  page,
}) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group } = await h.squad(6)
    const g = (await admin.get()).board!.group
    await admin.act({ type: 'prefs', name: 'Tuesday Smashers', settings: g.settings })
    await admin.act({
      type: 'book',
      booking: {
        ...localTime(h.rt.now!() + 36 * HOUR),
        venue: 'Harbour Padel',
        court: 'Court 2',
        minutes: 90,
        link: '',
      },
    })
    await page.route('**/api/riot**', async (r) => {
      const req = r.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
      await r.fulfill({
        json: await admin.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
      })
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const language of ['en', 'de']) {
      await page.goto('/#s/' + group)
      await page.evaluate((l) => localStorage.setItem('riot:language', l), language)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + language))
      await expect(page.locator('.club-header .squad-mark b')).toHaveText('Tuesday Smashers')
      await expect(page.locator('.club-intro')).toContainText('6 / 8')
      await expect(page.locator('.hero-open strong')).toBeVisible()
      for (const width of [360, 390, 1440]) {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
        const gaps = await page.evaluate(async () => {
          await document.fonts.ready
          const count = document.querySelector('.club-intro')!
          const range = document.createRange()
          range.selectNodeContents(count)
          const lines = document.querySelector('.hero-card .match-lines')!
          let left = lines.getBoundingClientRect().left
          for (let el = lines.parentElement; el; el = el.parentElement) {
            if (['hidden', 'clip'].includes(getComputedStyle(el).overflowX))
              left = Math.max(left, el.getBoundingClientRect().left)
          }
          const content = Array.from(document.querySelectorAll('.hero-open > *'), (el) => {
            range.selectNodeContents(el)
            return range.getBoundingClientRect().right
          })
          return {
            count: count.getBoundingClientRect().height / parseFloat(getComputedStyle(count).lineHeight),
            gap: left - Math.max(...content),
          }
        })
        expect.soft(gaps.count, language + ' ' + width).toBeLessThan(1.25)
        expect.soft(gaps.gap, language + ' ' + width).toBeGreaterThanOrEqual(4)
      }
    }
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
