import { it } from './intercepted'
import { expect } from '@playwright/test'
import { make } from '../test/host'
import { HOUR } from '../shared/model'

for (const courts of [1, 2]) {
  it(
    'missing replies on ' + courts + ' court(s) still use the normal score review',
    async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.stack ?? error.message))
      const h = make()
      try {
        const n = courts * 4
        const { admin, members, group } = await h.squad(n, true)
        const game = (
          await admin.act({
            type: 'book',
            booking: {
              day: '2026-11-05',
              time: '14:00',
              minutes: 90,
              link: '',
              venue: 'Harbour Padel',
              court: 'West',
            },
            ...(courts === 2 ? { secondCourt: 'East' } : {}),
          })
        ).game!
        for (const c of members.slice(0, -1)) await c.act({ type: 'answer', game, yes: true })
        h.advance(7 * HOUR)
        let actor = members[1]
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
        const card = page.locator('.played-teams')
        await expect(card).toContainText('The organiser can confirm who played.')
        await expect(card.getByRole('combobox')).toHaveCount(0)
        await page.goto('about:blank')
        actor = admin
        if (courts === 2)
          await admin.act({
            type: 'book',
            booking: {
              day: '2026-11-12',
              time: '14:00',
              minutes: 90,
              venue: 'Harbour Padel',
              court: 'South',
              link: '',
            },
          })
        await page.goto('/#s/' + group)
        const open = page.getByRole('button', { name: /^Who played\?/ })
        await expect.poll(async () => (errors.length ? errors : open.count())).toEqual(1)
        await open.click()
        await expect(page).toHaveURL(new RegExp('/match/' + game + '$'))
        await expect(card.getByRole('combobox')).toHaveCount(0)
        const lock = card.locator('.confirm-played')
        const pool = card.getByRole('group', { name: 'Who was there?' })
        await expect(pool.getByRole('button')).toHaveCount(n)
        const first = pool.getByRole('button', { name: 'You', exact: true })
        await first.press('Space')
        await expect(first).toHaveAttribute('aria-pressed', 'true')
        await first.press('Enter')
        await expect(first).toHaveAttribute('aria-pressed', 'false')
        for (let i = 0; i < n; i++) {
          await expect(lock).toBeDisabled()
          await pool
            .getByRole('button', { name: i ? 'A' + String.fromCharCode(96 + i) : 'You', exact: true })
            .click()
        }
        await expect(card.locator('.court-scene')).toHaveCount(courts)
        await expect(pool.locator('[aria-pressed=true]')).toHaveCount(n)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        await lock.click()
        const question = page.getByRole('dialog', { name: 'Is this who played?' })
        await question.getByRole('button', { name: 'Not quite' }).click()
        await expect(pool.locator('[aria-pressed=true]')).toHaveCount(n)
        await lock.click()
        await question.getByRole('button', { name: 'Yes, add the score' }).click()
        await expect(card).toHaveCount(0)
        const btn = (name: string) => page.getByRole('button', { name, exact: true })
        await expect(page).toHaveURL(/\/score$/)
        await page.locator('.set-teams button').first().click()
        await btn('6–4').click()
        await btn('6–3').click()
        await btn('Send it to the others').click()
        await expect(page.locator('.score-stamps [data-agreed=true]')).toHaveCount(1)
        expect(errors).toEqual([])
        const fixture = async () => (await admin.get()).board!.group.games.find((m) => m.id === game)!
        await expect.poll(async () => (await fixture()).review?.approved.length).toBe(1)
        expect((await fixture()).score?.sets).toEqual([
          [6, 4],
          [6, 3],
        ])
      } finally {
        await page.goto('about:blank')
        h.db.close()
      }
    },
  )
}
