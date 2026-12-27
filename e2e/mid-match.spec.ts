import { it } from './intercepted'
import { sentence } from './readability'
import { expect } from '@playwright/test'
import { make } from '../test/host'
import { HOUR } from '../shared/model'

it('a replacement is a request to one reserve, not permission to rearrange the teams', async ({
  page,
}) => {
  const h = make()
  try {
    const { admin, members, group } = await h.squad(7, true)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          day: '2026-11-05',
          time: '14:00',
          minutes: 90,
          venue: 'Harbour Padel',
          court: 'West',
          link: '',
        },
      })
    ).game!
    const byID = new Map<string, typeof admin>()
    for (const c of members) {
      const reply = await c.act({ type: 'answer', game, yes: true })
      byID.set(reply.board!.me, c)
    }
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    const fixture = async () => (await admin.get()).board!.group.games.find((m) => m.id === game)!
    const { slots, waiting } = await fixture()
    const reserves = waiting.filter((id) => byID.get(id) !== admin)
    await byID.get(reserves[1])!.act({ type: 'predict', game, sets: [2, 0] })
    h.advance(4 * HOUR + 60_000)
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
    const entry = '/#s/' + group + '/match/' + game

    await page.goto(entry)
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const cant = btn('Someone can’t play')
    await cant.click()
    const sheet = page.getByRole('dialog', { name: 'Who can’t play?' })
    const pool = sheet.locator('.bench-faces')
    const seat = slots.findIndex((id) => byID.get(id) !== admin)
    await expect(pool.locator('button')).toHaveCount(4)
    if (slots.some((id) => byID.get(id) === admin))
      await expect(pool.getByRole('button', { name: 'You', exact: true })).toBeDisabled()
    const propose = sheet.getByRole('button', { name: /^Ask / })
    await expect(propose).toBeDisabled()
    await pool.locator('button').nth(seat).click()
    await sheet.locator('.bench-why button').last().click()
    await propose.click()
    await expect(btn('Take it back')).toBeVisible()
    const pending = await fixture()
    expect(pending.slots).toEqual(slots)
    expect(pending.swap?.to).toBe(reserves[0])
    expect(pending.swap?.from).toBe(slots[seat])
    expect(Object.keys(pending.predictions)).toHaveLength(1)
    const visit = async (id: string) => {
      await page.goto('about:blank')
      actor = byID.get(id)!
      await page.goto(entry + '/reserve')
      await expect(page.locator('.bench-page h1')).toBeVisible()
    }
    const yes = btn('I’m on my way')
    await visit(reserves[1])
    await expect(yes).toHaveCount(0)
    await visit(reserves[0])
    await expect(page.locator('.bench-page h1')).toContainText('Can you step in for')
    await sentence(page, page.locator('.bench-title p'), 'replacement')
    await yes.click()
    await expect(page.locator('.bench-page h1')).toContainText('’s on for')
    await expect(yes).toHaveCount(0)
    const final = await fixture()
    expect(final.slots).toEqual(slots.map((id, i) => (i === seat ? reserves[0] : id)))
    expect(final.predictions).toEqual({})
    expect(final.records.at(-1)?.swap?.confirmedBy).toEqual(reserves[0])
    await page.goto('about:blank')
    actor = admin
    await page.goto(entry)
    await expect(page.locator('.bench-open')).toContainText('’s on for')
    await expect(cant).toHaveCount(0)
  } finally {
    await page.goto('about:blank')
    h.db.close()
  }
})
