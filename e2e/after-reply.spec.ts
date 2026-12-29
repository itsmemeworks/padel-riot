import { expect, type Page } from '@playwright/test'
import { it } from './intercepted'
import { picture, sheetInset } from './readability'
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
    const squad = await h.squad(4, true),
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
      if (d.includes('opt-in')) {
        if (!('PushManager' in window)) Object.defineProperty(window, 'PushManager', { value: class {} })
        if (!('serviceWorker' in navigator) && !d.includes('approve'))
          Object.defineProperty(navigator, 'serviceWorker', { value: new EventTarget() })
        if (d.includes('approve')) {
          Object.defineProperty(navigator, 'serviceWorker', {
            value: Object.assign(new EventTarget(), {
              register: async () => undefined,
              ready: Promise.resolve({
                pushManager: {
                  getSubscription: async () => null,
                  subscribe: async () => ({ toJSON: () => ({ fixture: true }) }),
                },
              }),
            }),
            configurable: true,
          })
        }
        Reflect.set(window, 'asked', Number(sessionStorage.getItem('asked') || 0))
        Object.defineProperty(window, 'Notification', {
          value: {
            permission: 'default',
            requestPermission: async () => {
              Reflect.set(window, 'asked', 1 + (Reflect.get(window, 'asked') ?? 0))
              sessionStorage.setItem('asked', String(Reflect.get(window, 'asked')))
              return d.includes('approve') ? 'granted' : 'denied'
            },
          },
          configurable: true,
        })
      }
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
      if (b?.op === 'push' && b.subscription?.fixture === true) {
        await page.evaluate(() => Reflect.set(window, 'subscribed', true))
        return route.fulfill({ json: {} })
      }
      const json = await members[1].hit(b, u.search)
      if (json.board && device.includes('opt-in')) json.board.vapid = 'fixture-only'
      await route.fulfill({ json })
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
const no = (p: Page) => p.locator('.rsvp').getByRole('button', { name: 'Can’t', exact: true }).click()
const add = (p: Page) => p.getByRole('button', { name: /Put it on your home screen/ })
const skip = (p: Page) =>
  p.getByRole('dialog').getByRole('button', { name: 'Skip', exact: true }).click()

it('Safari offers a private device link before installation and never creates one unattended', async ({
  page,
}) => {
  await fixture(page, 'iPhone', async ({ issued, group }) => {
    await expect(add(page)).toHaveCount(0)
    await no(page)
    await expect(page.locator('.rsvp [aria-pressed=true]')).toContainText('Can’t')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await yes(page)
    await add(page).click()
    await expect(page.getByText(/Add to Home Screen/).first()).toBeVisible()
    expect(issued()).toBe(0)
    await page.getByRole('button', { name: 'Make a device link' }).click()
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
    await page.getByRole('dialog').getByRole('button', { name: 'Not now', exact: true }).click()
    await skip(page)
    await page.reload()
    await expect(page.locator('.rsvp')).toBeVisible()
    await expect(add(page)).toHaveCount(0)
    expect(issued()).toBe(1)
  })
})
it('Mac Safari guides you to the Dock, without issuing access on open', async ({ page }) => {
  await fixture(page, 'Macintosh Safari/605.1', async ({ issued }) => {
    await yes(page)
    await page.getByRole('button', { name: 'Keep it in the Dock.' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Choose Add to Dock')
    await expect(dialog).not.toContainText('Home Screen')
    await expect(dialog.getByRole('button', { name: 'Make a device link' })).toBeEnabled()
    expect(issued()).toBe(0)
    await page.keyboard.press('Escape')
    await skip(page)
    await page.reload()
    await expect(page.locator('.rsvp')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
})

it('desktop offers installation once, honours a dismissal and waits for appinstalled', async ({
  page,
}) => {
  await fixture(page, 'Macintosh Chrome/125.0 Safari/537.36', async ({ issued }) => {
    expect(await page.evaluate(() => Reflect.get(window, 'phoneEvent')())).toBe(true)
    await yes(page)
    await page.getByRole('button', { name: 'Give it its own window.' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Or use the address bar')
    await expect(dialog).not.toContainText('Home Screen')
    expect(await page.evaluate(() => Reflect.get(window, 'requests'))).toBeUndefined()
    await dialog.getByRole('button', { name: 'Install Padel Riot' }).click()
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'requests'))).toBe(1)
    await expect(dialog).not.toContainText('It’s on there.')
    await expect(dialog.getByRole('button', { name: 'Install Padel Riot' })).toHaveCount(0)
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
    await expect(dialog).toContainText('It’s on there.')
    await dialog.getByRole('button', { name: 'Carry on here' }).click()
    await skip(page)
    expect(issued()).toBe(0)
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
it('a first yes previews four calls without saving one until the player confirms', async ({ page }) => {
  await fixture(page, 'iPhone installed', async ({ admin, members, game }) => {
    await yes(page)
    await expect(page.getByText('What do you shout?')).toBeVisible()
    await expect(add(page)).toHaveCount(0)
    const choices = page.locator('.shout-picks button')
    await expect(choices).toHaveCount(4)
    const chosen = await choices.nth(1).innerText()
    await choices.nth(1).click()
    await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.reply-shout .court-tag')).toContainText(chosen)
    expect((await admin.get()).board!.group.players.find((p) => p.name === 'A1')?.alias).toBeFalsy()
    await page.getByRole('button', { name: 'That’s mine' }).click()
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
it('a desktop without a supported browser skips installation and does not repeat a dismissed suggestion on a change of mind', async ({
  page,
}) => {
  await fixture(page, 'Desktop', async () => {
    await yes(page)
    await expect(add(page)).toHaveCount(0)
    await skip(page)
    await no(page)
    await expect(page.locator('.rsvp [aria-pressed=true]')).toContainText('Can’t')
    await expect(page.locator('.shout-picks')).toHaveCount(0)
  })
})

it('the alert question needs a tap, stays separate from the call and remembers a refusal', async ({
  page,
}) => {
  await fixture(page, 'Desktop opt-in', async () => {
    const asked = () => page.evaluate(() => Reflect.get(window, 'asked') ?? 0)
    await yes(page)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('We’ll only ask here once.')
    await expect(page.locator('.shout-picks')).toHaveCount(0)
    expect(await asked()).toBe(0)
    await dialog.getByRole('button', { name: 'Tell me', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText('No alerts, then. It’s all in the inbox.')).toBeVisible()
    expect(await asked()).toBe(1)
    await page.reload()
    await no(page)
    await yes(page)
    await expect(page.locator('.rsvp [aria-pressed=true]')).toContainText('You’re in')
    await expect(dialog).toHaveCount(0)
    expect(await asked()).toBe(1)
  })
})
it('skip every suggestion without asking the system to install or notify', async ({ page }) => {
  await fixture(page, 'Android opt-in', async ({ issued }) => {
    await yes(page)
    await expect(add(page)).toHaveCount(1)
    await page.getByRole('dialog').getByRole('button', { name: 'Not now' }).click()
    await skip(page)
    expect(issued()).toBe(0)
    expect(
      await page.evaluate(() => [
        Reflect.get(window, 'asked') ?? 0,
        Reflect.get(window, 'requests') ?? 0,
      ]),
    ).toEqual([0, 0])
  })
})

it('a simulated permission grant registers only on an explicit click and advances to the call', async ({
  page,
}) => {
  await fixture(page, 'Desktop opt-in approve', async () => {
    await yes(page)
    const dialog = page.getByRole('dialog')
    const requested = () => page.evaluate(() => !!Reflect.get(window, 'subscribed'))
    expect(await requested()).toBe(false)
    await dialog.getByRole('button', { name: 'Tell me', exact: true }).click()
    await expect(dialog).toContainText('What do you shout?')
    expect(await requested()).toBe(true)
    await skip(page)
  })
})

it('the first yes on Home lands and holds before the install offer', async ({ page }) => {
  await fixture(page, 'iPhone', async ({ group, admin, members, game }) => {
    for (const p of [admin, ...members.slice(2)]) await p.act({ type: 'answer', game, yes: true })
    await page.goto('about:blank')
    await page.goto('/#s/' + group)
    const button = page.locator('.rsvp').getByRole('button', { name: 'I’m in', exact: true })
    await expect(button).toBeVisible()
    await page.evaluate(() => {
      const times: Record<string, number> = {}
      Reflect.set(window, 'replySteps', times)
      document.addEventListener('click', () => (times.pressed ??= performance.now()), true)
      document.addEventListener('animationend', (e) => {
        if (
          e.animationName === 'coin-arrival' &&
          e.target instanceof HTMLElement &&
          e.target.getAttribute('aria-label') === 'Aa'
        )
          times.landed = performance.now()
      })
      const observer = new MutationObserver(() => {
        if (document.querySelector('dialog[open]')) {
          times.opened = performance.now()
          observer.disconnect()
        }
      })
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['open'],
      })
    })
    await button.click()
    await expect(add(page)).toBeVisible({ timeout: 7500 })
    const t = await page.evaluate(() => Reflect.get(window, 'replySteps') as Record<string, number>)
    console.log('Home first yes', t)
    expect(t.landed).toBeGreaterThan(t.pressed)
    expect(t.opened - t.landed).toBeGreaterThanOrEqual(1995)
    await expect(add(page)).toBeInViewport({ ratio: 0.98 })
    await picture(page, 'offer-after-landing')
  })
})

it('leaving the match during the first reply does not interrupt the next page', async ({ page }) => {
  await fixture(page, 'iPhone', async ({ group }) => {
    await yes(page)
    await expect(page.locator('.rsvp [aria-pressed=true]')).toContainText(/in/)
    await page.goto('/#s/' + group + '/inbox')
    await expect(page.locator('.mail-feed')).toBeVisible()
    await page.waitForTimeout(3400)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await picture(page, 'inbox-after-reply')
  })
})

for (const width of [390, 820, 1440]) {
  it('the arrival reply sheet owns its inset at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 820 ? 1180 : width === 390 ? 844 : 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await fixture(page, 'iPhone', async ({ group }) => {
      await page.goto('/#s/' + group + '/start')
      await page
        .locator('.gate-arrival .rsvp')
        .getByRole('button', { name: /I’m in for/ })
        .click()
      await sheetInset(page, 'arrival')
      const row = page.locator('.reply-prompt .reply-home')
      await expect(row).toBeVisible()
      expect.soft(await row.evaluate((node) => getComputedStyle(node).display)).toBe('flex')
      expect
        .soft(
          await row.evaluate((node) => {
            const [icon, label, arrow] = Array.from(node.children, (n) => n.getBoundingClientRect())
            return icon.right <= label.left && label.right <= arrow.left
          }),
        )
        .toBeTruthy()
    })
  })
}
