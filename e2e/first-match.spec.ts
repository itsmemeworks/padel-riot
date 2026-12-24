import { expect, type Page } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'

async function fresh(
  page: Page,
  n: number,
  run: (
    club: Awaited<ReturnType<ReturnType<typeof make>['squad']>>,
    open: (path: string, i?: number) => Promise<void>,
  ) => Promise<void>,
) {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const club = await h.squad(n)
    let user = club.admin
    await page.route('**/api/riot**', async (r) => {
      const request = r.request(),
        u = new URL(request.url())
      if (u.searchParams.has('wait')) return r.fulfill({ json: { unchanged: true } })
      await r.fulfill({
        json: await user.hit(request.method() === 'POST' ? request.postDataJSON() : undefined, u.search),
      })
    })
    const open = async (path: string, i = 0) => {
      user = club.members[i]
      await page.goto('about:blank')
      await page.goto('/#s/' + club.group + path)
      await expect(page.locator('.main-body')).toBeVisible()
    }
    await run(club, open)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
}
it('two players see a single invitation, a clearly labelled example and no empty tables', async ({
  page,
}) => {
  await fresh(page, 2, async (_, open) => {
    for (const slug of ['', '/matches', '/stats']) {
      await open(slug)
      const main = page.locator('main')
      expect(await main.locator('.rot-row,.metrics,.leader,.goal-progress').count()).toBe(0)
      await expect(main).not.toContainText(/Open · 0|Review · 0/)
      await expect(main.locator('.btn.primary')).toHaveCount(1)
      await expect(main.locator('.btn.primary')).toContainText(/Invite/)
      await expect(main.getByText('Yours starts after one match.')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await page.locator('main .btn.primary').click()
    await expect(page).toHaveURL(/\/invite$/)
    await open('/squad')
    await expect(page.locator('main .rotation-panel')).toHaveCount(0, { timeout: 1200 })
    await open('/stats', 1)
    await expect(page.locator('main')).not.toContainText('Invite players')
    await expect(page.locator('main').getByRole('button', { name: /Liv/ }).first()).toBeVisible()
  })
})
it('four players get one booking prompt and a real booking replaces it', async ({ page }) => {
  await fresh(page, 4, async ({ admin }, open) => {
    await open('/matches')
    const find = page.getByRole('button', { name: 'Find a game', exact: true })
    await expect(find).toBeVisible({ timeout: 1700 })
    await find.click()
    await expect(page).toHaveURL(/\/find$/)
    await open('')
    const next = page.locator('main .btn.primary')
    await expect(next).toHaveCount(1, { timeout: 2500 })
    await expect(next).toHaveText('Add match')
    await next.click()
    await expect(page).toHaveURL(/\/book$/)
    await admin.act({
      type: 'book',
      booking: {
        ...localTime(Date.now() + 36 * HOUR),
        venue: 'Club',
        court: 'B',
        minutes: 90,
        link: '',
      },
    })
    await open('')
    await expect(page.locator('.hero-card .rsvp .primary')).toHaveText('I’m in')
    await expect(page.locator('.hero-card .btn.primary')).toHaveCount(1)
    await expect(page.locator('.hero-card .btn.ghost').first()).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    )
    await page.locator('.hero-card .rsvp .primary').click()
    await expect(page.locator('.hero-card')).toContainText('You’re in')
    await expect(page.locator('.rsvp .primary')).toHaveCount(0)
    await open('/squad')
    await expect(page.locator('main .rotation-panel')).toBeVisible()
  })
})
it('the first reply has a clear action and feedback stays above match controls', async ({ page }) => {
  await fresh(page, 4, async ({ admin, members }, open) => {
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Club',
          court: 'B',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    for (const member of members.slice(1)) await member.act({ type: 'answer', game, yes: true })
    await open('/match/' + game)
    await page.locator('.rsvp').getByRole('button', { name: 'I’m in' }).click()
    const toast = page.locator('.toast')
    await expect(toast).toBeVisible()
    const info = await toast.evaluate((el) => {
      const a = el.getBoundingClientRect()
      const touching = [...document.querySelectorAll('button,a[href]')].filter((b) => {
        if (b === el) return false
        const r = b.getBoundingClientRect()
        return (
          r.width > 0 &&
          r.height > 0 &&
          r.right > a.left &&
          r.left < a.right &&
          r.bottom > a.top &&
          r.top < a.bottom
        )
      })
      return { top: a.top < innerHeight / 3, overlap: touching.map((n) => n.textContent) }
    })
    expect(info).toEqual({ top: true, overlap: [] })
    await expect(page.locator('.rsvp [aria-pressed=true]')).toHaveText('You’re in')
    await expect(page.locator('.rsvp .primary')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Can’t play', exact: true })).toBeEnabled()
  })
})

it('a single open match shows outstanding replies without counting a no as absent', async ({ page }) => {
  await fresh(page, 5, async ({ admin, members }, open) => {
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Club',
          court: 'A',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    await admin.act({ type: 'answer', game, yes: true })
    await members[1].act({ type: 'answer', game, yes: false })
    await open('/matches')
    const card = page.locator('.match-replies')
    await expect(card).toContainText('Still to reply', { timeout: 1500 })
    await expect(card).toContainText('A2')
    await expect(card).not.toContainText(/A1|Liv/)
    if (page.viewportSize()!.width >= 1100) {
      const match = await page.locator('.fixture').first().boundingBox()
      expect((await card.boundingBox())!.x).toBeGreaterThan(match!.x + match!.width)
    }
    for (const p of members.slice(2)) await p.act({ type: 'answer', game, yes: true })
    await open('/matches', 2)
    await expect(card).not.toContainText('Still to reply')
    await expect(card).toContainText('5 / 5 replies')
  })
})

it('a second unnamed booking explains how to keep two courts at the same time', async ({ page }) => {
  await fresh(page, 8, async ({ admin }, open) => {
    const slot = {
      ...localTime(Date.now() + 48 * HOUR),
      time: '19:00',
      venue: 'Club',
      court: '',
      minutes: 90,
      link: '',
    }
    const game = (await admin.act({ type: 'book', booking: slot })).game!
    const attempt = async () => {
      await open('/book')
      await page.locator('.booking-page input[type=date]').first().fill(slot.day)
      await page.locator('.booking-page input[type=time]').first().fill('19:00')
      await page.getByLabel('Venue', { exact: true }).fill(slot.venue)
    }
    await attempt()
    const message = page
      .locator('.hint.stack')
      .filter({ hasText: 'This booking is already in the calendar.' })
    await expect(message).toBeVisible()
    await expect(message).toContainText('different name', { timeout: 1200 })
    await expect(message).toContainText('first booking')
    await admin.act({ type: 'edit', game, booking: { ...slot, court: 'West' } })
    await attempt()
    await page.getByPlaceholder('Court 2', { exact: true }).first().fill('East')
    await expect(message).not.toBeVisible()
  })
})
