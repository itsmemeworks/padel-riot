import { expect, type Page } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { localTime, HOUR } from '../shared/model'

async function fixture(
  page: Page,
  device: string,
  run: (
    ctx: Awaited<ReturnType<ReturnType<typeof make>['squad']>> & { game: string; issued: () => number },
  ) => Promise<void>,
) {
  const h = make()
  try {
    h.advance(Date.now() - h.rt.now!())
    const squad = await h.squad(4),
      { admin, group, members } = squad
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(Date.now() + 36 * HOUR),
          venue: 'Rally',
          court: '1',
          link: '',
          minutes: 90,
        },
      })
    ).game!
    let issued = 0
    await page.addInitScript((d) => {
      Object.defineProperty(navigator, 'userAgent', { value: d })
      Object.defineProperty(navigator, 'standalone', { value: d.includes('installed') })
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (s: string) => {
            Reflect.set(window, 'lastCopy', s)
          },
        },
      })
      Object.defineProperty(window, 'phoneEvent', {
        value: () => {
          const e = new Event('beforeinstallprompt', { cancelable: true })
          Reflect.set(e, 'prompt', async () => {
            Reflect.set(window, 'requests', 1 + (Reflect.get(window, 'requests') ?? 0))
            return { outcome: 'dismissed' }
          })
          window.dispatchEvent(e)
          return e.defaultPrevented
        },
      })
    }, device)
    await page.route('**/api/riot**', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      if (
        u.searchParams.has('wait') &&
        Number(u.searchParams.get('rev')) === (await h.rt.store.revision(group))
      )
        return route.fulfill({ json: { unchanged: true } })
      const b = req.method() === 'POST' ? req.postDataJSON() : undefined
      if (b?.op === 'issue' && b.kind === 'link') issued++
      await route.fulfill({ json: await members[1].hit(b, u.search) })
    })
    await page.goto('/#s/' + group + '/match/' + game)
    await expect(page.locator('.rsvp')).toBeVisible()
    page.setDefaultTimeout(10000)
    await run({ ...squad, game, issued: () => issued })
  } finally {
    await page.unrouteAll({ behavior: 'wait' })
    h.db.close()
  }
}
const yes = (p: Page) => p.locator('.rsvp').getByRole('button', { name: 'I’m in', exact: true }).click()
const no = (p: Page) =>
  p.locator('.rsvp').getByRole('button', { name: 'Can’t play', exact: true }).click()
const add = (p: Page) => p.getByRole('button', { name: 'Add to your phone', exact: true })
it('Safari offers a private device link before installation and never creates one unattended', async ({
  page,
}) => {
  await fixture(page, 'iPhone', async ({ issued, group }) => {
    await expect(add(page)).toHaveCount(0)
    await no(page)
    await page.getByRole('button', { name: 'Skip', exact: true }).click()
    await expect(add(page)).toHaveCount(0)
    await yes(page)
    await add(page).click()
    await expect(page.getByText(/Add to Home Screen/).first()).toBeVisible()
    expect(issued()).toBe(0)
    await page.getByRole('button', { name: 'Create device link' }).click()
    await page.getByRole('button', { name: 'Copy link', exact: true }).click()
    expect(issued()).toBe(1)
    const used = await page.evaluate((id) => {
      const token = Reflect.get(window, 'lastCopy')
      return (
        typeof token === 'string' &&
        token.includes('#device/' + id + '/') &&
        !JSON.stringify(localStorage).includes(token.split('/').at(-1)!) &&
        !location.href.includes(token)
      )
    }, group)
    expect(used).toBe(true)
    await page.locator('.phone-install').getByRole('button', { name: 'Close', exact: true }).click()
    await page.reload()
    await expect(page.locator('.rsvp')).toBeVisible()
    await expect(add(page)).toHaveCount(0)
    expect(issued()).toBe(1)
  })
})
it('Android uses the browser prompt once, offers menu steps and hides after installation', async ({
  page,
}) => {
  await fixture(page, 'Android', async ({ issued }) => {
    expect(await page.evaluate(() => Reflect.get(window, 'phoneEvent')())).toBe(true)
    await yes(page)
    await add(page).click()
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'requests'))).toBe(1)
    await expect(page.getByText(/Install app/).first()).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
    await expect(add(page)).toHaveCount(0)
    await expect(page.getByText(/Install app/)).toHaveCount(0)
    expect(issued()).toBe(0)
  })
})
it('a first reply offers three short calls and saves the chosen one for the draw', async ({ page }) => {
  await fixture(page, 'iPhone installed', async ({ admin, members, game }) => {
    await yes(page)
    await expect(page.getByText('What do you shout when you win?')).toBeVisible()
    await expect(add(page)).toHaveCount(0)
    const choices = page.locator('.shout-picks button')
    await expect(choices).toHaveCount(3)
    const chosen = await choices.first().innerText()
    await choices.first().click()
    await expect(choices).toHaveCount(0)
    expect((await admin.get()).board!.group.players.find((p) => p.name === 'A1')?.alias).toBe(chosen)
    for (const p of [members[0], members[2], members[3]])
      await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    await expect(page.locator('.arena-overlay .draw-call').filter({ hasText: chosen })).toBeVisible({
      timeout: 20000,
    })
  })
})
it('desktop skips installation and does not repeat a dismissed suggestion on a change of mind', async ({
  page,
}) => {
  await fixture(page, 'Desktop', async () => {
    await yes(page)
    await expect(add(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Skip', exact: true }).click()
    await no(page)
    await expect(page.locator('.rsvp [aria-pressed=true]')).toContainText('Can’t')
    await expect(page.locator('.shout-picks')).toHaveCount(0)
  })
})
