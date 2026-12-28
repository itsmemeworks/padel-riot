import { expect } from '@playwright/test'
import { it } from './intercepted'
import { picture } from './readability'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'
import { parseScore } from '../shared/csv'

it('desktop pairs date tickets and scores with a preview, and chat with a working reply', async ({
  page,
}) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { members, admin, group } = await h.squad(4)
    const ids = (await admin.get()).board!.group.players.map((p) => p.id)
    const booking = (hours: number) => ({
      ...localTime(h.rt.now!() + hours * HOUR),
      minutes: 90,
      venue: 'Harbour Padel',
      court: 'Court 2',
      link: '',
    })
    await admin.act({
      type: 'history',
      rows: [2, 3, 4, 5].map((d) => ({
        booking: booking(-24 * d),
        slots: ids,
        score: parseScore('6-3 6-4'),
      })),
    })
    const game = (await admin.act({ type: 'book', booking: booking(33) })).game!
    await members[2].act({ type: 'answer', game, yes: false })
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      return route.fulfill({
        json: await members[1].hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
      })
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#s/' + group + '/matches')
    const tickets = page.locator('.ticket-top')
    const detail = page.locator('aside.night-brief')
    await expect(tickets).toContainText('Harbour Padel')
    await expect(detail).toContainText('Court 2')
    expect((await detail.boundingBox())!.x).toBeGreaterThan((await tickets.boundingBox())!.x)
    const checkNames = async () => {
      for (const title of ['Still to reply', 'Can’t play']) {
        const row = detail.locator('.night-row').filter({ hasText: title })
        const heading = row.locator('b')
        const person = row.locator('.person-link').first()
        await expect(person).toBeVisible()
        const a = (await heading.boundingBox())!
        const b = (await person.boundingBox())!
        expect.soft(b.x - a.x - a.width, title).toBeGreaterThanOrEqual(3)
      }
    }
    await checkNames()
    await page.setViewportSize({ width: 820, height: 1180 })
    await picture(page, 'portrait-fixture')
    await expect.soft(detail).toBeVisible({ timeout: 900 })
    const preview = await detail.boundingBox()
    if (preview) {
      await checkNames()
      expect.soft(preview.y).toBeGreaterThan((await tickets.boundingBox())!.y)
      expect.soft(preview.width).toBeGreaterThan(700)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(detail).toBeHidden()
    await page.goto('/#s/' + group + '/chat/' + game)
    const draft = page.getByRole('textbox', { name: 'Message', exact: true })
    await draft.fill('I can bring the balls')
    const reply = page.locator('.match-body .rsvp').first()
    await expect(reply).toBeHidden()
    for (const width of [820, 768]) {
      await page.setViewportSize({ width, height: 1090 })
      await expect(page.locator('aside.chat-room')).toBeVisible()
      await expect(draft).toHaveValue('I can bring the balls')
      await expect(reply).toBeVisible()
      const court = (await reply.boundingBox())!
      expect(court.x + court.width).toBeLessThanOrEqual((await draft.boundingBox())!.x)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    await page.setViewportSize({ width: 700, height: 1000 })
    await expect(page.locator('aside.chat-room')).toHaveCount(0)
    await expect(draft).toHaveValue('I can bring the balls')
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(page.locator('.match-body')).toContainText('Harbour Padel')
    await expect(page.locator('.match-body')).toContainText('Court 2')
    expect((await reply.boundingBox())!.x).toBeLessThan((await draft.boundingBox())!.x)
    await reply.getByRole('button', { name: 'I’m in' }).click()
    await expect(reply.getByRole('button', { name: 'You’re in' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // A browser which can install the app offers that before the catchphrase.
    const prompt = page.getByRole('dialog')
    await expect(prompt).toBeVisible()
    const later = prompt.getByRole('button', { name: 'Not now' })
    if (await later.isVisible()) await later.click()
    const call = page.getByRole('dialog', { name: 'What do you shout?' })
    await expect(call).toBeVisible()
    await call.getByRole('button', { name: 'Skip' }).click()
    await expect(call).toBeHidden()
    await expect(draft).toHaveValue('I can bring the balls')
    await expect(page).toHaveURL(new RegExp('/chat/' + game + '$'))
    await page.goto('/#s/' + group + '/matches')
    await page.locator('.first-switch').getByRole('button', { name: 'Results' }).click()
    await expect(page).toHaveURL(/matches\/results$/)
    const rows = page.locator('.set-row')
    await expect(rows).toHaveCount(4)
    await expect(detail.locator('.set-lines')).toHaveCount(1)
    await rows.first().click()
    await expect(page.locator('aside.chat-room')).toBeVisible()
    await expect(draft).toBeVisible()
    await expect(reply).toHaveCount(0)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
