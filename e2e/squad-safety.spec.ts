import { it } from './intercepted'
import { test, expect } from '@playwright/test'
import { localTime, HOUR } from '../shared/model'
import { make } from '../test/host'

test('a booking is never stitched together from two pasted messages', async ({ page }) => {
  await page.goto('/#demo/book')
  const paste = (raw: string) =>
    page.evaluate((text) => {
      const event = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
      document.body.dispatchEvent(event)
    }, raw)
  await expect(page.locator('.book-ticket')).toBeVisible()
  const save = page.getByRole('button', { name: 'Tell everyone', exact: true })
  const link = page.locator('.attached-link a')
  await paste('https://app.playtomic.com/t/Example1')
  await expect(link).toHaveAttribute('href', /Example1/)
  await expect(save).toBeDisabled()
  const check = page.getByLabel('I’ve checked the date and time')
  await check.check()
  await expect(save).toBeEnabled()
  await paste(
    '*MATCH IN NORTHSIDE PADEL*\n📅 23 Dec, 15:30 (90min)\nCourt 3\nhttps://app.playtomic.com/t/Example2',
  )
  await expect(link).toHaveAttribute('href', /Example2/)
  const ticket = page.locator('.ticket-stub')
  await expect(ticket.locator('[data-ink=court]')).toContainText('3')
  await expect(save).toBeDisabled()
  await expect(check).not.toBeChecked()
  await paste(
    '*PARTIDO EN PÁDEL MADRID*\n📅 miércoles 23 de diciembre de 2037, 15:30 a 17:00\n📍 Madrid',
  )
  await expect(link).toHaveCount(0)
  await expect(ticket.locator('[data-ink=court]')).not.toContainText('3')
  await expect(ticket.locator('[data-ink=venue]')).toContainText(/pádel madrid/i)
  await expect(page.locator('.ticket-message')).toContainText('2037')
  await expect(page.locator('.booking-page')).not.toContainText('London')
  await expect(save).toBeEnabled()
  await paste('Padel, Sunday 27 October 2030 at 01:30 for 90 min. Riverside Padel, Court 3.')
  await expect(page.getByRole('group', { name: 'The clocks go back. Which start time?' })).toBeVisible()
  await expect(save).toBeDisabled()
  await check.check()
  await expect(save).toBeEnabled()
  await page.getByRole('button', { name: /The second one/ }).click()
  await expect(check).not.toBeChecked()
  await expect(save).toBeDisabled()
})

it('a disconnected score survives reload, reconciles a lost response and never resubmits', async ({
  page,
}) => {
  // A private, disposable backend clock avoids waiting for a real fixture.
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!() - 2 * HOUR)
    const { admin, members, group } = await h.squad(4, true)
    const booking = {
      ...localTime(h.rt.now!() + HOUR),
      minutes: 90,
      court: '2',
      venue: 'Sports Centre',
      link: '',
    }
    const game = (await admin.act({ type: 'book', booking })).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    h.advance(2 * HOUR)
    let attempts = 0
    await page.route('**/api/riot**', async (route) => {
      const request = route.request(),
        url = new URL(request.url())
      if (
        url.searchParams.has('wait') &&
        Number(url.searchParams.get('rev')) === (await h.rt.store.revision(group))
      ) {
        await route.fulfill({ json: { unchanged: true } })
        return
      }
      const data = request.method() === 'POST' ? request.postDataJSON() : undefined
      if (data?.action?.type === 'score') {
        attempts++
        if (attempts === 2) await admin.hit(data, url.search)
        return route.abort()
      }
      await route.fulfill({ json: await admin.hit(data, url.search) })
    })
    const path = '/#s/' + group + '/match/' + game + '/score'
    await page.goto(path)
    await page.locator('.set-teams button').first().click()
    await page.getByRole('button', { name: '6–4', exact: true }).click()
    await page.getByRole('button', { name: '6–3', exact: true }).click()
    const send = page.getByRole('button', { name: 'Send it to the others', exact: true })
    await send.click()
    await expect.poll(() => attempts).toBe(1)
    await page.reload()
    await expect(page.getByText(/Picked up where you left off/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Set 2 6–3' })).toBeVisible()
    await page.goto('/#s/' + group + '/matches')
    await expect(page.locator('.pad-sets')).toHaveCount(0)
    await page.goto(path)
    await expect(send).toBeEnabled()
    expect(attempts).toBe(1)
    await send.click()
    await expect.poll(() => attempts).toBe(2)
    await expect
      .poll(async () => (await admin.get()).board!.group.games[0].score?.sets)
      .toEqual([
        [6, 4],
        [6, 3],
      ])
    await page.reload()
    await expect(page.locator('.score-stamps [data-agreed=true]')).toHaveCount(1)
    await expect(page.locator('.recap-court')).toContainText('6–4, 6–3')
    await expect(page.locator('.recap-court .court-print [data-side="0"] b')).toHaveText('2')
    await expect(page.locator('.recap-court .court-print [data-side="1"] b')).toHaveText('0')
    await expect(send).toHaveCount(0)
    await expect
      .poll(() =>
        page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('riot.score.'))),
      )
      .toEqual([])
    expect(attempts).toBe(2)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})

it('an old reply cannot hide the offline status, and local preferences stay available', async ({
  page,
}) => {
  const h = make()
  let finish!: () => void
  const held = new Promise<void>((resolve) => {
    finish = resolve
  })
  try {
    const { admin, group } = await h.squad(4, true)
    let calls = 0
    let offline = false
    await page.route('**/api/riot**', async (route) => {
      const url = new URL(route.request().url())
      if (url.searchParams.has('wait') && ++calls === 1) {
        await held
        return route.fulfill({ json: { unchanged: true } })
      }
      if (offline) return route.abort()
      return route.fulfill({ json: await admin.hit(undefined, url.search) })
    })
    await page.goto('/#s/' + group + '/account/language')
    const form = page.locator('.languages-list button[lang=en]')
    await expect(form).toBeVisible()
    await expect.poll(() => calls).toBe(1)
    offline = true
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(page.locator('.network-strip')).toBeVisible()
    finish()
    await expect.poll(() => calls).toBeGreaterThan(1)
    await expect(page.locator('.network-strip')).toBeVisible()
    await expect(page.locator('.club')).toHaveAttribute('data-stale', 'true')
    await expect(form).toBeVisible()
    offline = false
    await page.getByRole('button', { name: 'Try now' }).click()
    await expect(page.locator('.network-strip')).toHaveCount(0)
    await expect(page.locator('.club')).not.toHaveAttribute('data-stale', 'true')
    await expect(form).toBeVisible()
  } finally {
    finish()
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
