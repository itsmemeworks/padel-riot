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
    const club = await h.squad(n, true)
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
it('two players can invite or practise without empty tables. Players see the organiser, never an invite control.', async ({
  page,
}) => {
  await fresh(page, 2, async (_, open) => {
    for (const slug of ['', '/matches', '/stats']) {
      await open(slug)
      const main = page.locator('main')
      expect(await main.locator('.rot-row,.metrics,.leader,.goal-progress').count()).toBe(0)
      await expect(main).not.toContainText(/Open · 0|Review · 0/)
      await expect(main.locator('.btn.primary')).toHaveCount(1)
      if (!slug) {
        await expect(main.locator('.btn.primary')).toContainText('Prod the group chat')
        await expect(main.getByText('Pretend', { exact: true })).toBeVisible()
        await main.locator('.btn.primary').click()
        await expect(page).toHaveURL(/\/first\/send$/)
        await page.keyboard.press('Escape')
        await expect(page.getByRole('dialog')).toHaveCount(0)
      } else if (slug === '/stats') {
        await main.locator('.btn.primary').click()
        await expect(main.getByText('Pretend', { exact: true })).toBeVisible()
      } else await expect(main.locator('.btn.primary')).toContainText('Start with a night')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await open('/squad')
    await expect(page.locator('main .rotation-panel')).toHaveCount(0, { timeout: 1200 })
    await open('/stats', 1)
    await expect(page.locator('main')).not.toContainText('Invite players')
    await expect(page.locator('main').getByRole('button', { name: /Liv/ }).first()).toBeVisible()
    await open('', 1)
    await expect(page.locator('main')).not.toContainText(/Prod the group chat|Send them the link/)
  })
})
it('four players get one booking prompt and a real booking replaces it', async ({ page }) => {
  await fresh(page, 4, async ({ admin }, open) => {
    await open('/matches')
    const find = page.getByRole('button', { name: 'Start with a night', exact: true })
    await expect(find).toBeVisible({ timeout: 1700 })
    await find.click()
    await expect(page).toHaveURL(/\/find$/)
    await open('')
    const next = page.locator('main .btn.primary')
    await expect(next).toHaveCount(1, { timeout: 2500 })
    await expect(next).toHaveText('Find a night')
    await page.getByRole('button', { name: 'I’ve got a court', exact: true }).click()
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
    await expect(page.locator('.first-scene .rsvp .primary')).toHaveText('I’m in')
    await expect(page.locator('.first-scene .rsvp .btn.primary')).toHaveCount(1)
    const controls = page.locator('.first-scene .rsvp')
    const ink = await controls.locator('.primary').evaluate((e) => getComputedStyle(e).backgroundColor)
    await expect(controls.locator('.btn.ghost').first()).not.toHaveCSS('background-color', ink)
    await page.locator('.first-scene .rsvp .primary').click()
    await expect(page.locator('.first-scene')).toContainText('You’re in')
    await expect(page.locator('.rsvp .primary')).toHaveCount(0)
    await open('/squad')
    await expect(page.getByText('Four of you. No excuses.')).toBeVisible()
    await expect(page.locator('main .first-group button').filter({ hasText: /A[abc]/ })).toHaveCount(3)
  })
})
it('the first reply has a clear action and feedback stays clear of match controls', async ({ page }) => {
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
    const prompt = page.getByRole('dialog')
    await expect(prompt).toBeVisible()
    const notice = prompt.getByText(/^You’re in for /)
    await expect(notice).toBeInViewport()
    await expect(page.locator('.toast')).toHaveCount(0)
    // The confirmation belongs inside the new top layer, clear of every action.
    expect(
      await notice.evaluate((el) => {
        const a = el.getBoundingClientRect()
        return [...el.closest('dialog')!.querySelectorAll('button,a[href]')]
          .filter((b) => {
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
          .map((n) => n.textContent)
      }),
    ).toEqual([])
    // On installable devices the same confirmation first offers alerts or installation.
    const later = prompt.getByRole('button', { name: 'Not now', exact: true })
    if (await later.isVisible()) await later.click()
    await expect(prompt).toHaveAccessibleName('What do you shout?')
    await prompt.getByRole('button', { name: 'Skip', exact: true }).click()
    await expect(prompt).toBeHidden()
    await expect(page.locator('.rsvp [aria-pressed=true]')).toHaveText('You’re in')
    await expect(page.locator('.rsvp .primary')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Can’t', exact: true })).toBeEnabled()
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
    const row = page.locator('.night-ticket-row').first()
    await expect(row).toBeVisible()
    if (page.viewportSize()!.width >= 1180) {
      const card = page.locator('.night-brief')
      const missing = card.locator('.night-row').filter({ hasText: 'Still to reply' })
      await expect(missing).toContainText('Ab')
      await expect(missing).not.toContainText(/Aa|Liv/)
      const match = await row.boundingBox()
      expect((await card.boundingBox())!.x).toBeGreaterThan(match!.x + match!.width)
    }
    await row.locator('.ticket-top').click()
    const list = page.locator('.match-roll').first()
    await expect(list).toContainText('1 in, 1 out, 3 quiet')
    await expect(list.getByRole('button', { name: /Ab Haven’t replied/ })).toBeVisible()
    await expect(list.getByRole('button', { name: /Aa Out/ })).toBeVisible()
    for (const p of members.slice(2)) await p.act({ type: 'answer', game, yes: true })
    await open('/matches', 2)
    await expect(page.getByText('Still to reply')).toHaveCount(0)
    await row.locator('.ticket-top').click()
    await expect(list).toContainText('4 in, 1 out, 0 quiet')
    await expect(list.getByText('Haven’t replied')).toHaveCount(0)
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
      await page.getByRole('button', { name: /Type it in/ }).click()
      const form = page.locator('.booking-page')
      const month = form.locator('.ask-calendar')
      if (await month.count()) {
        const day = month.locator('[data-hit="' + slot.day + '"]')
        if (!(await day.count())) await month.getByRole('button', { name: 'Next' }).click()
        await day.click()
      } else {
        await form.locator('.date-strip').getByRole('button', { name: 'More' }).click()
        await form.locator('input[type=date]').fill(slot.day)
      }
      await form.locator('input[type=time]').fill('19:00')
      const place = form.locator('.when-place')
      if (await place.getByRole('button', { name: 'Club', exact: true }).count())
        await place.getByRole('button', { name: 'Club', exact: true }).click()
      else await place.getByLabel('Venue', { exact: true }).fill(slot.venue)
    }
    await attempt()
    const message = page.locator('.ticket-intro')
    await expect(message).toContainText('This booking is already in the calendar.')
    await expect(message).toContainText('different name', { timeout: 1200 })
    await expect(message).toContainText('first booking')
    await admin.act({ type: 'edit', game, booking: { ...slot, court: 'West' } })
    await attempt()
    await expect(message).toContainText('different name')
    await expect(message).not.toContainText('first booking')
    await page.getByRole('button', { name: 'Mine’s a different court' }).click()
    await page.locator('.when-place').getByRole('button', { name: '2', exact: true }).click()
    await expect(message).not.toContainText('This booking is already in the calendar.')
    await expect(page.getByRole('button', { name: 'Tell everyone', exact: true })).toBeEnabled()
  })
})

it('once a new player has replied the court shows numbers rather than asking again', async ({
  page,
}) => {
  await fresh(page, 6, async ({ admin, members }, open) => {
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 60 * HOUR),
          venue: 'Harbour Padel',
          court: 'Lime',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    for (const member of members) await member.act({ type: 'answer', game, yes: true })
    await open('', 2)
    await expect(page.getByRole('heading', { name: '6 in. 4 places.', exact: true })).toBeVisible({
      timeout: 3000,
    })
    await expect(page.getByRole('heading', { name: 'Can you play?' })).toHaveCount(0)
  })
})

it('first badges previews four goals and sends either player straight to a date poll', async ({
  page,
}) => {
  await fresh(page, 2, async (_, open) => {
    for (const player of [0, 1]) {
      await open('/achievements', player)
      const cards = page.locator('.first-badges')
      await expect(cards.getByRole('button')).toHaveCount(4)
      await expect(cards).toContainText('Win one')
      await expect(cards).toContainText('Win with fewer games than they got')
      await expect(cards.locator('.first-medal')).toHaveCount(4)
      await page.getByRole('button', { name: 'Get that first one' }).click()
      await expect(page).toHaveURL(/\/find$/)
      await expect(page.locator('main')).toContainText('Find')
    }
  })
})
