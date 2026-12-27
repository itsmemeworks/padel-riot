import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { localTime, HOUR } from '../shared/model'

it('an explicit busy reply retries once, while a lost response never repeats the write', async ({
  page,
}) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.stack || error.message))
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { admin, group } = await h.squad(4, true)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Green',
          minutes: 90,
          court: '2',
          link: '',
        },
      })
    ).game!
    let calls = 0,
      mode: 'first' | 'lost' | 'busy' = 'first'
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        url = new URL(req.url())
      if (
        url.searchParams.has('wait') &&
        Number(url.searchParams.get('rev')) === (await h.rt.store.revision(group))
      )
        return route.fulfill({ json: { unchanged: true } })
      const body = req.method() === 'POST' ? req.postDataJSON() : undefined
      if (body?.action?.type === 'answer') {
        calls++
        if (mode === 'lost') return route.abort()
        if (mode === 'busy' || calls === 1)
          return route.fulfill({
            status: 409,
            json: { error: 'Another player is saving. Please retry.', errorCode: 'retryReply' },
          })
      }
      await route.fulfill({ json: await admin.hit(body, url.search) })
    })
    await page.goto('/#s/' + group + '/match/' + game)
    const rsvp = page.locator('.rsvp')
    const out = rsvp.getByRole('button', { name: 'Can’t', exact: true })
    await rsvp.getByRole('button', { name: 'I’m in', exact: true }).click()
    await expect(rsvp.getByRole('button', { name: 'You’re in', exact: true })).toBeVisible()
    const prompt = page.getByRole('dialog')
    await expect.poll(async () => pageErrors[0] || (await prompt.isVisible())).toBe(true)
    if (await prompt.getByRole('button', { name: 'Not now', exact: true }).isVisible()) {
      await prompt.getByRole('button', { name: 'Not now', exact: true }).click()
    }
    await prompt.getByRole('button', { name: 'Skip', exact: true }).click()
    expect(pageErrors).toEqual([])
    expect(calls).toBe(2)
    mode = 'lost'
    await out.click()
    await expect(page.locator('.toast')).toContainText('We don’t know if that sent.')
    await expect(out).toBeEnabled()
    expect(calls).toBe(3)
    mode = 'busy'
    await out.click()
    await expect(page.locator('.toast')).toContainText('Another player is saving')
    await expect(out).toBeEnabled()
    expect(calls).toBe(5)
  } finally {
    await page.goto('about:blank')
    h.db.close()
  }
})
