import { it } from './intercepted'
import { test, expect } from '@playwright/test'
import { makeDemo } from '../shared/demo'
import { make } from '../test/host'
import { localTime, HOUR } from '../shared/model'

test('a confirmed match offers a private rematch, a poll, and a separate booking', async ({ page }) => {
  const g = makeDemo().group
  const original = g.games.find((m) => m.score && !m.review && !m.cancelled)!
  await page.goto('/#demo/match/' + original.id)
  await page.getByRole('button', { name: 'Same time next week?' }).click()
  await expect(page.locator('.booking-page input[type=time]')).toHaveValue(original.time)
  await expect(page.locator('.booking-page input[type=url]')).toHaveValue('')
  await expect(page.getByPlaceholder('Court 2')).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Add match & ask the squad' })).toBeDisabled()
  const day = page.locator('.booking-page input[type=date]')
  await day.fill('2037-03-26')
  await page.getByRole('button', { name: 'Ask who’s free' }).click()
  await page.getByRole('button', { name: 'Send availability check' }).click()
  const proposal = page.locator('.proposal')
  await expect(proposal).toContainText('No court booked yet')
  const vote = proposal.getByRole('button', { name: 'I’m free' })
  await vote.click()
  await expect(vote).toHaveAttribute('aria-pressed', 'true')
  await expect(proposal).toContainText('1 available')
  await proposal.getByRole('button', { name: 'Add booking' }).click()
  await expect(day).toHaveValue('2037-03-26')
  const save = page.getByRole('button', { name: 'Add match & ask the squad' })
  await expect(save).toBeDisabled()
  await page.getByRole('switch', { name: /I’ve booked this court/ }).click()
  await expect(save).toBeEnabled()
  await save.click()
  await expect(page).toHaveURL(/#demo\/match\//)
  await expect(page.getByRole('button', { name: 'I’m in', exact: true }).first()).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.goto('/#demo/matches')
  await expect(page.locator('.proposal')).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
})
it('organiser and invited player see a useful action from one through six members', async ({ page }) => {
  for (const n of [1, 2, 4, 6]) {
    const h = make()
    try {
      h.advance(Date.now() - h.rt.now!())
      const { admin, members, group } = await h.squad(n)
      let actor = admin
      await page.route('**/api/riot**', async (route) => {
        const request = route.request(),
          url = new URL(request.url())
        if (
          url.searchParams.has('wait') &&
          Number(url.searchParams.get('rev')) === (await h.rt.store.revision(group))
        )
          return route.fulfill({ json: { unchanged: true } })
        await route.fulfill({
          json: await actor.hit(
            request.method() === 'POST' ? request.postDataJSON() : undefined,
            url.search,
          ),
        })
      })
      const home = '/#s/' + group
      await page.goto(home)
      await expect(page.getByRole('button', { name: /Invite .*more/ })).toHaveCount(n < 4 ? 1 : 0)
      await expect(page.getByRole('button', { name: 'Ask who’s free' })).toBeVisible()
      if (n > 1) {
        actor = members[1]
        await page.goto(home + '/start')
        await page.reload()
        await expect(page.locator('.first-step')).toContainText('A1')
        const reminder = page.getByRole('button', { name: 'Keep access if you lose your phone' })
        await expect(reminder).toHaveCount(0)
        await page.getByRole('button', { name: 'Go home' }).click()
        await expect(page).toHaveURL(home)
        await expect(reminder).toHaveCount(0)
        await page.reload()
        await expect(reminder).toBeVisible()
        await page.goto(home + '/start')
        await expect(page.locator('.first-step')).toContainText('Ask who’s free')
      }
      const booking = {
        ...localTime(h.rt.now!() + HOUR),
        minutes: 90,
        court: '2',
        venue: 'Sports Centre',
        link: '',
      }
      await admin.act({ type: 'book', booking })
      await page.reload()
      await expect(page.locator('.rsvp').first()).toBeVisible()
      if (n > 1) {
        await page.locator('.first-step .rsvp').getByRole('button', { name: 'I’m in' }).click()
        await expect(page.locator('.first-step')).toContainText('Alert settings')
        actor = admin
        await page.goto(home)
        await page.reload()
        await expect(page.locator('.rsvp').first()).toBeVisible()
      }
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true)
      await page.goto('about:blank')
    } finally {
      await page.unrouteAll({ behavior: 'wait' })
      h.db.close()
    }
  }
})
