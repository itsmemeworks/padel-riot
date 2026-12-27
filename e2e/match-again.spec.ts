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
  const stub = page.locator('.ticket-stub')
  await expect(stub.locator('[data-ink=time]')).toContainText(original.time)
  await expect(page.locator('.ticket-row[href]')).toHaveCount(0)
  await expect(stub.locator('[data-ink=court]')).toContainText('Not yet')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Ask who’s free first')
  const time = page.getByLabel('Start time')
  await expect(time).toHaveValue(original.time)
  const next = await page.locator('.when-parts [aria-pressed=true]').first().getAttribute('aria-label')
  await click('Ask everyone')
  await expect(page.locator('main')).toContainText('No court yet')
  const vote = page.getByRole('button', { name: 'I can', exact: true })
  await expect(vote).toHaveAttribute('aria-pressed', 'false')
  await vote.click()
  await expect(vote).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('main')).toContainText('You make one')
  await click('We’ve booked it')
  await expect(time).toHaveValue(original.time)
  expect(next).toBeTruthy()
  await expect(page.locator('main')).toContainText(next!)
  const save = page.getByRole('button', { name: 'Tell everyone' })
  await expect(save).toBeDisabled()
  await page.getByRole('checkbox', { name: 'The court’s booked with the club' }).click()
  await expect(save).toBeEnabled()
  await save.click()
  await expect(page).toHaveURL(/#demo\/match\//)
  await expect(page.getByRole('button', { name: 'I’m in', exact: true }).first()).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.goto('/#demo/matches')
  await expect(page.locator('.night-ticket-row').filter({ hasText: /Who’s free/ })).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
})
it('organiser and invited player see a useful action from one through six members', async ({ page }) => {
  it.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const n of [1, 2, 4, 6]) {
    const h = make()
    try {
      h.advance(Date.now() - h.rt.now!())
      const { admin, members, group } = await h.squad(n, true)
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
      const main = page.locator('main .first-scene')
      await expect(main.locator('.first-actions .primary')).toHaveText(
        n === 1 ? 'Invite three more' : n === 2 ? 'Prod the group chat' : 'Find a night',
      )
      await expect(
        main.getByRole('button', { name: /court|Ask which nights|See how/ }).first(),
      ).toBeVisible()
      if (n > 1) {
        await page.goto('about:blank')
        actor = members[1]
        await page.goto(home + '/start')
        const welcome = page.locator('.gate-arrival')
        await expect(welcome.locator('h1')).toContainText('Aa')
        const reminder = page.getByRole('button', { name: /Save your way back in/ })
        await expect(reminder).toHaveCount(0)
        await page.goto(home)
        await expect(main.locator('.first-actions .primary')).toHaveText(
          n === 2 ? 'Ask which nights work' : 'Find a night',
        )
        await expect(main.getByRole('button', { name: /Send them|Prod the|Invite/ })).toHaveCount(0)
        await page.reload()
        await expect(reminder).toBeVisible()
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
        await main.locator('.rsvp').getByRole('button', { name: 'I’m in' }).click()
        await expect(main).toContainText('You’re in')
        await page.goto('about:blank')
        actor = admin
        await page.goto(home)
        await expect(main.locator('.rsvp').first()).toBeVisible()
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
