import { expect, type Locator } from '@playwright/test'
import { make } from '../test/host'
import { it } from './intercepted'
import { players } from './match-players'
import { contrast, picture } from './readability'

async function readable(button: Locator) {
  // A completed transition can mask a dark label on the previous dark fill.
  const properties = await button.evaluate((el) => getComputedStyle(el).transitionProperty.split(', '))
  expect.soft(properties).not.toContain('background-color')
  expect.soft(properties).not.toContain('all')
  await expect.soft(button).toHaveCSS('opacity', '1')
  expect.soft(await contrast(button)).toBeGreaterThanOrEqual(4.5)
}

for (const colorScheme of ['light', 'dark'] as const) {
  it('changing a reply keeps both labels readable in ' + colorScheme, async ({ browser, page }) => {
    const squad = await players(browser, page, 3)
    let release: (() => void) | undefined
    try {
      const game = (await squad.act(0, { type: 'book', booking: squad.booking })).game!
      await squad.act(0, { type: 'answer', game, yes: false })
      await page.addInitScript(() => localStorage.setItem('riot:first-yes', '1'))
      await page.route('**/api/riot**', async (route) => {
        const request = route.request()
        if (request.method() === 'POST' && request.postDataJSON()?.action?.type === 'answer') {
          await new Promise<void>((done) => {
            release = done
          })
        }
        await route.continue()
      })
      await squad.via(0, 'match/' + game)
      await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' })
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        colorScheme === 'light' ? 'day' : 'night',
      )
      const controls = page.locator('.match-rsvp .rsvp:visible button')
      await expect(controls).toHaveCount(2)
      for (const yes of [true, false]) {
        const next = controls.nth(yes ? 0 : 1)
        const saved = controls.nth(yes ? 1 : 0)
        await expect(saved).toHaveAttribute('aria-pressed', 'true')
        await next.press('Enter')
        await expect.poll(() => !!release).toBe(true)
        await expect(next.getByRole('status')).toHaveText('Sending')
        await expect(next).toHaveAttribute('aria-busy', 'true')
        await expect(saved).toHaveAttribute('aria-busy', 'false')
        await expect(saved).toHaveAttribute('aria-pressed', 'true')
        for (const button of [saved, next]) {
          await expect(button).toBeDisabled()
          await readable(button)
        }
        await picture(page, colorScheme + (yes ? '-sending-yes' : '-sending-no'))
        release?.()
        release = undefined
        await expect(next).toHaveAttribute('aria-pressed', 'true')
        await expect(next).toBeEnabled()
        await expect(saved).toHaveAttribute('aria-pressed', 'false')
        await readable(next)
        await readable(saved)
        expect(
          (await squad.get()).group.games.find((m) => m.id === game)?.answers[squad.roster[0]],
        ).toBe(yes)
      }
    } finally {
      release?.()
      await page.unrouteAll({ behavior: 'wait' })
      await squad.cleanup()
    }
  })

  it('an admission keeps its label readable while waiting in ' + colorScheme, async ({ page }) => {
    const host = make()
    let release: (() => void) | undefined
    try {
      host.advance(Date.now() - host.rt.now!())
      const { admin, group, token } = await host.squad(3, true)
      await host.client().post({ op: 'join', group, token, name: 'Nora' })
      await page.route('**/api/riot**', async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        if (url.searchParams.has('wait')) return route.fulfill({ json: { unchanged: true } })
        const body = request.method() === 'POST' ? request.postDataJSON() : undefined
        if (body?.op === 'decide') {
          await new Promise<void>((done) => {
            release = done
          })
        }
        await route.fulfill({ json: await admin.hit(body, url.search) })
      })
      await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' })
      await page.goto('/#s/' + group + '/requests')
      const admit = page.getByRole('button', { name: 'Let Nora in', exact: true })
      await expect(admit).toBeEnabled()
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        colorScheme === 'light' ? 'day' : 'night',
      )
      await readable(admit)
      await admit.press('Enter')
      await expect.poll(() => !!release).toBe(true)
      await expect(admit).toBeDisabled()
      await readable(admit)
      await picture(page, colorScheme + '-admitting')
      release?.()
      release = undefined
      await expect(admit).toHaveCount(0)
      await expect(page.locator('.one-message .toast')).toContainText('Nora is in')
      expect((await admin.get()).board!.pending).toHaveLength(0)
    } finally {
      release?.()
      await page.unrouteAll({ behavior: 'wait' })
      host.db.close()
    }
  })
}
