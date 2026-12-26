import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { localTime, HOUR } from '../shared/model'

it('the polite match log skips history, reads each arrival once and ignores receipts', async ({
  page,
}) => {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const { members, admin, group } = await h.squad(4)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 33 * HOUR),
          venue: 'Harbour',
          court: '1',
          minutes: 90,
          link: '',
        },
      })
    ).game!
    const other = members[1]
    await other.act({ type: 'post', game, text: 'Last week’s score?' })
    const receipts = new Set<string>()
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      if (u.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
      const action = req.method() === 'POST' ? req.postDataJSON()?.action : null
      if (action?.type === 'seen') receipts.add(action.message)
      await route.fulfill({
        json: await admin.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
      })
    })
    await page.goto('/#s/' + group + '/chat/' + game)
    const input = page.getByLabel('Message', { exact: true })
    const log = page.getByRole('log', { name: 'Match chat' })
    await expect(page.locator('.bubble').last()).toHaveText('Last week’s score?')
    await expect(log).toHaveAttribute('aria-live', 'polite', { timeout: 1800 })
    await expect(log).toHaveAttribute('aria-relevant', 'additions')
    await expect(log).toHaveAttribute('aria-atomic', 'false')
    await expect(log).toBeEmpty()
    await log.evaluate((el) => {
      const spoken: string[] = []
      Reflect.set(window, 'spoken', spoken)
      new MutationObserver((records) =>
        records.forEach((r) => r.addedNodes.forEach((n) => spoken.push(n.textContent || ''))),
      ).observe(el, { childList: true })
    })
    await input.focus()
    const refresh = () => page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    const said = () => page.evaluate(() => Reflect.get(window, 'spoken') as string[])
    await other.act({ type: 'post', game, text: 'Court three tonight.' })
    await members[2].act({ type: 'post', game, text: 'Bringing balls.' })
    await refresh()
    await expect.poll(said).toEqual(['A1 · Court three tonight.', 'A2 · Bringing balls.'])
    await expect(input).toBeFocused()
    await refresh()
    await input.fill('See you there!')
    await page.getByRole('button', { name: 'Send message' }).click()
    await expect(page.locator('.my-post .bubble')).toHaveText('See you there!')
    await expect.poll(said).toHaveLength(2)
    await page.reload()
    await expect(page.locator('.my-post .bubble')).toHaveText('See you there!')
    await expect(log).toBeEmpty()
    // A sheet can cover the tail between the first layout and the read delay.
    await other.act({ type: 'post', game, text: 'Bringing the blue bag.' })
    await refresh()
    const latest = page.locator('.post').last()
    await expect(latest).toContainText('Bringing the blue bag.')
    const id = await latest.evaluate((el) => {
      const sheet = document.createElement('dialog')
      sheet.id = 'cover'
      document.body.appendChild(sheet)
      sheet.showModal()
      return el.id.slice('post-'.length)
    })
    await page.waitForTimeout(900)
    expect(receipts.has(id)).toBe(false)
    await page.locator('#cover').evaluate((el: HTMLDialogElement) => el.close())
    await expect.poll(() => receipts.has(id)).toBe(true)
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
})
