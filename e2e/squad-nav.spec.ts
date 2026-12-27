import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'
it('identity and focus follow all five squad screens and the two preference controls stay in My account', async ({
  page,
}) => {
  const h = make()
  try {
    const { admin, group, members } = await h.squad(2, true)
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
    const list = page.locator('main')
    await expect(list.getByRole('button', { name: /Language English/ })).toBeVisible()
    await list.getByRole('button', { name: /Light, dark and movement/ }).click()
    const theme = page.getByRole('button', { name: 'Dark', exact: true })
    const target =
      (await theme.getAttribute('aria-pressed')) === 'true'
        ? page.getByRole('button', { name: 'Light', exact: true })
        : theme
    await target.click()
    await expect(target).toHaveAttribute('aria-pressed', 'true')
    if (!(await tabs.nth(2).isVisible())) await page.goBack()
    if (!(await tabs.nth(2).isVisible())) await page.goBack()
    await tabs.nth(2).click()
    const banner = page.locator('.first-story')
    await expect(banner).toContainText('Four people and it’s yours to start.')
    await expect(page.getByRole('button', { name: 'Get two more in' })).toBeVisible()
    const board = page.locator('.first-scene .pencilled')
    await expect(board.getByText('Pretend', { exact: true })).toBeVisible()
    await expect(board.locator('.night-row')).toHaveCount(4)
    await expect(board.locator('.night-row button')).toHaveCount(2)
    await expect(page.getByText('Champion. Your partner gets nothing.')).toBeVisible()
    user = members[1]
    await page.reload()
    await expect(banner).toContainText('Liv starts it once there are four of you.')
    await expect(banner).not.toContainText('yours to start')
    await expect(page.getByRole('button', { name: 'Get two more in' })).toHaveCount(0)
    await expect(board.locator('.night-row').nth(1)).toContainText('Liv')
    await banner.getByRole('button', { name: /Liv/ }).click()
    await expect(page).toHaveURL(/\/player\//)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('changing squads updates the label and title even on the same tab', async ({ page }) => {
  const h = make()
  try {
    const first = await h.squad(4, true),
      second = await h.squad(4, true)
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
    await expect(page.locator('.demo-leave')).toBeVisible()
    await page.locator('.demo-change').click()
    await expect(page.getByLabel('Demo player')).toBeVisible({ timeout: 4000 })
    await expect(page.locator('.demo-prefs .language-control select')).toBeVisible()
    await expect(page.locator('.demo-prefs .theme-switch')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.demo-change')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

it('the venue and five outstanding replies fit the first booking in a six-player squad in both languages', async ({
  page,
}) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group } = await h.squad(6, true)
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
      const story = page.locator('.first-main')
      await expect(story.locator('.first-story h1')).toBeVisible()
      await expect(story.locator('.night-lead').first()).toContainText(/Harbour Padel.*2/)
      for (const person of ['Aa', 'Ab', 'Ac', 'Ad', 'Ae'])
        await expect(story.locator('.night-replies')).toContainText(person)
      for (const width of [320, 360, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
        await expect
          .poll(() =>
            story.evaluate(async (el) => {
              await document.fonts.ready
              const lead = el.querySelector('.first-story')!.getBoundingClientRect()
              const replies = el.querySelector('.night-replies')!.getBoundingClientRect()
              const choice = el.querySelector('.night-answer')!.getBoundingClientRect()
              const content = el.querySelectorAll<HTMLElement>(
                '.first-story h1,.night-lead,.night-replies,.night-answer',
              )
              return (
                document.documentElement.scrollWidth <= innerWidth &&
                [...content].every((node) => node.scrollWidth <= node.clientWidth + 1) &&
                lead.bottom <= choice.top &&
                choice.bottom <= replies.top + 1
              )
            }),
          )
          .toBe(true)
      }
    }
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
