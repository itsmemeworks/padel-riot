import { expect } from '@playwright/test'
import { it } from './intercepted'
import { make } from '../test/host'
import { HOUR, localTime } from '../shared/model'

for (const [n, teams] of [
  [5, false],
  [9, false],
  [5, true],
] as const) {
  it(
    'Saved draw · ' +
      (teams ? 'two sides' : n + ' replies') +
      ' · pause, reveal, replay and leave the same pick',
    async ({ page }) => {
      const host = make(':memory:', n > 8 ? 12 : 8)
      try {
        host.advance(Date.now() - host.rt.now!())
        const { admin, group, members } = await host.squad(n, true)
        const game = (
          await admin.act({
            type: 'book',
            booking: {
              ...localTime(Date.now() + 36 * HOUR),
              venue: 'Court North',
              court: 'East',
              minutes: 90,
              link: '',
            },
            secondCourt: n > 8 ? 'West' : undefined,
          })
        ).game!
        for (const c of members) await c.act({ type: 'answer', game, yes: true })
        await admin.act({ type: 'lock', game, mode: n > 8 ? 'lottery' : 'rotation', friendly: true })
        if (teams) await admin.act({ type: 'pair', game })
        const original = (await admin.get()).board!.group.games.find((x) => x.id === game)!.records
        const last = original.at(-1)!
        const changed: string[] = []
        await page.route('**/api/riot**', async (r) => {
          const req = r.request(),
            url = new URL(req.url())
          if (url.searchParams.has('wait')) {
            await new Promise((ok) => setTimeout(ok, 240))
            return r.fulfill({ json: { unchanged: true } })
          }
          const op = req.method() === 'POST' ? req.postDataJSON() : undefined
          if (op?.action) changed.push(op.action.type)
          await r.fulfill({ json: await admin.hit(op, url.search) })
        })
        const path = '/#s/' + group + '/match/' + game
        await page.clock.install()
        await page.goto(path)
        const start = page.getByRole('button', { name: 'Watch the draw', exact: true })
        await expect(start).toBeVisible()
        const film = page.locator('dialog.stage-draw')
        const press = (name: string) =>
          film.getByRole('button', { name, exact: true }).evaluate((b: HTMLButtonElement) => b.click())
        await start.click()
        await expect(film).toBeVisible()
        await press('Pause draw')
        const before = await film.locator('.draw-loader').getAttribute('aria-valuenow')
        await page.clock.fastForward(11000)
        expect(await film.locator('.draw-loader').getAttribute('aria-valuenow')).toBe(before)
        await press('Resume draw')
        await page.clock.fastForward(2900)
        await expect(film.locator('.draw-face')).toHaveCount(teams ? 4 : n)
        await expect(film.locator('.draw-floor')).toHaveCount(n > 8 ? 2 : 1)
        expect(await film.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
        await press('Skip to the end')
        await expect(film.locator('.draw-decide')).toBeVisible()
        const out = film.locator('[role=status]')
        const speech = await out.textContent()
        expect(speech).toBeTruthy()
        const players = (await admin.get()).board!.group.players
        for (const id of [...last.four, ...(last.companion?.four ?? []), ...(teams ? [] : last.queue)]) {
          expect(speech).toContain(players.find((p) => p.id === id)!.courtName)
        }
        await press('Watch it again')
        await page.clock.fastForward(10000)
        await expect(out).toHaveText(speech!)
        await page.keyboard.press('Escape')
        await expect(film).toHaveCount(0)
        await page.reload()
        await expect(page.locator('.match-tabs,.match-topbar').first()).toBeVisible()
        await expect(start).toHaveCount(0)
        expect(changed.filter((x) => ['lock', 'pair'].includes(x))).toEqual([])
        expect((await admin.get()).board!.group.games.find((x) => x.id === game)!.records).toEqual(
          original,
        )
        await page.unrouteAll({ behavior: 'wait' })
      } finally {
        host.db.close()
      }
    },
  )
}
for (const lang of ['de', 'fi'])
  it(
    'Large text in ' + lang + ' never puts draw labels under Close or the bench on the actions',
    async ({ page }) => {
      const host = make(':memory:', 12)
      try {
        host.advance(Date.now() - host.rt.now!())
        const { admin, group, members } = await host.squad(9, true)
        const game = (
          await admin.act({
            type: 'book',
            booking: {
              ...localTime(Date.now() + 36 * HOUR),
              venue: 'River Club',
              court: 'West',
              minutes: 90,
              link: '',
            },
            secondCourt: 'East',
          })
        ).game!
        for (const c of members) await c.act({ type: 'answer', game, yes: true })
        await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
        await page.setViewportSize({ width: 320, height: 680 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.addInitScript((code) => {
          if (location.protocol === 'http:') localStorage.setItem('riot:lang', code)
        }, lang)
        await page.route('**/api/riot**', async (r) => {
          const req = r.request(),
            u = new URL(req.url())
          if (u.searchParams.has('wait')) {
            await new Promise((ok) => setTimeout(ok, 250))
            return r.fulfill({ json: { unchanged: true } })
          }
          return r.fulfill({
            json: await admin.hit(req.method() === 'POST' ? req.postDataJSON() : undefined, u.search),
          })
        })
        await page.goto('/#s/' + group + '/match/' + game)
        await page.addStyleTag({ content: 'html{font-size:200%!important}' })
        await page.locator('.match-primary button').first().click()
        const film = page.locator('dialog.stage-draw')
        await expect(film.locator('.draw-decide')).toBeVisible()
        await expect(film.locator('.draw-count,.draw-loader')).toHaveCount(0)
        const fit = await film.evaluate((el) => {
          const box = (s: string) => el.querySelector(s)!.getBoundingClientRect()
          return [
            el.scrollWidth - el.clientWidth,
            box('h1').top - box('header').bottom,
            box('footer small').top - box('.draw-field').bottom,
          ]
        })
        expect(fit[0]).toBeLessThanOrEqual(1)
        expect(Math.min(fit[1], fit[2])).toBeGreaterThanOrEqual(-1)
        await film.locator('.draw-decide button').last().scrollIntoViewIfNeeded()
        await expect(film.locator('.draw-decide button').last()).toBeInViewport()
        await page.keyboard.press('Escape')
        await page.unrouteAll({ behavior: 'wait' })
      } finally {
        host.db.close()
      }
    },
  )
