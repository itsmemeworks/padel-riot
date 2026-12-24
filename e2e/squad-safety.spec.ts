import { it } from './intercepted'
import { test, expect } from '@playwright/test'
import { localTime, HOUR } from '../shared/model'
import { make } from '../test/host'

test('a booking is never stitched together from two pasted messages', async ({ page }) => {
  await page.goto('/#demo/book')
  const paste = page.getByLabel('Playtomic share', { exact: true })
  const use = page.getByRole('button', { name: 'Use details' })
  const save = page.locator('.booking-page form .btn.primary')
  await paste.fill('https://app.playtomic.com/t/Example1')
  await expect(save).toBeDisabled()
  await use.click()
  await expect(save).toBeDisabled()
  const check = page.getByRole('switch', { name: /Booking checked/ })
  await check.click()
  await expect(save).toBeEnabled()
  await paste.fill(
    '*MATCH IN NORTHSIDE PADEL*\n📅 Wednesday 23 Dec, 15:30 (90min)\nCourt 3\nhttps://app.playtomic.com/t/Example2',
  )
  await use.click()
  await expect(page.locator('input[type=url]')).toHaveValue(/Example2/)
  await expect(save).toBeDisabled()
  await paste.fill(
    '*PARTIDO EN PÁDEL MADRID*\n📅 miércoles 23 de diciembre de 2037, 15:30 a 17:00\n📍 Madrid',
  )
  await use.click()
  await expect(page.locator('input[type=url]')).toHaveValue('')
  await expect(page.getByPlaceholder('Court 2', { exact: true })).toHaveValue('')
  await expect(page.locator('.booking-sample')).toContainText('2037')
  await expect(page.locator('.booking-sample')).toContainText('UK time')
  await expect(page.locator('.booking-page')).not.toContainText('London')
  await expect(save).toBeEnabled()
  await page.locator('input[type=date]').fill('2030-10-27')
  await page.locator('input[type=time]').fill('01:30')
  await expect(page.getByText('The clocks go back. Which start time?')).toBeVisible()
  await expect(save).toBeDisabled()
  await check.click()
  await expect(save).toBeEnabled()
})

it('a disconnected score survives reload, reconciles a lost response and never resubmits', async ({
  page,
}) => {
  // A private, disposable backend clock avoids waiting for a real fixture.
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!() - 2 * HOUR)
    const { admin, members, group } = await h.squad(4)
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
    const path = '/#s/' + group + '/match/' + game
    await page.goto(path)
    await page.getByRole('button', { name: 'Set 1 6–4' }).click()
    await page.getByRole('button', { name: 'Set 2 6–3' }).click()
    const send = page.getByRole('button', { name: 'Send for approval' })
    await send.click()
    await expect.poll(() => attempts).toBe(1)
    await page.reload()
    await expect(page.getByText(/Draft restored on this device/)).toBeVisible()
    await expect(page.getByLabel('Set 2 B', { exact: true })).toHaveValue('3')
    await page.goto('/#s/' + group + '/matches')
    await expect(page.locator('.score-editor')).toHaveCount(0)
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
    await expect(page.getByRole('heading', { name: 'Review the score' })).toBeVisible()
    await expect(page.locator('.score-row strong')).toHaveText(['6', '6', '4', '3'])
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

it('a reply already in flight cannot bring back controls after losing the connection', async ({
  page,
}) => {
  const h = make()
  let finish!: () => void
  const held = new Promise<void>((resolve) => {
    finish = resolve
  })
  try {
    const { admin, group } = await h.squad(4)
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
    await page.goto('/#s/' + group + '/settings')
    const form = page.locator('main .language-control select')
    await expect(form).toBeVisible()
    await expect.poll(() => calls).toBe(1)
    offline = true
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(page.locator('.offline-schedule')).toBeVisible()
    finish()
    await expect.poll(() => calls).toBeGreaterThan(1)
    await expect(page.locator('.offline-schedule')).toBeVisible()
    await expect(form).toHaveCount(0)
    offline = false
    await page.getByRole('button', { name: 'Retry connection' }).click()
    await expect(form).toBeVisible()
  } finally {
    finish()
    h.db.close()
  }
})
