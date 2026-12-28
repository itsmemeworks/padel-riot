import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'
import { fits, players } from './match-players'
import { picture } from './readability'

// Some short English headings have no noun. A translation may still have one.
for (const [lang, heading] of [
  ['en', '1 match played.'],
  ['es', '1 partido jugado.'],
  ['fr', '1 match joué.'],
  ['pt', '1 jogo disputado.'],
  ['it', '1 partita giocata.'],
  ['nl', '1 wedstrijd gespeeld.'],
  ['de', '1 Spiel gespielt.'],
  ['sv', '1 spelad match.'],
  ['da', '1 kamp spillet.'],
  ['fi', '1 pelattu ottelu.'],
] as const) {
  test(
    'one result uses the right archive and attendance labels in ' + lang,
    async ({ page, browser }) => {
      const labels: Record<string, string> =
        lang === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'))
      const one = (text: string) => (lang === 'en' ? text : labels[text]).replace('{0}', '1')
      const s = await players(browser, page, 4)
      try {
        await s.act(0, {
          type: 'history',
          rows: [
            {
              booking: { ...s.booking, day: shift(s.booking.day, -15) },
              slots: s.roster,
              score: parseScore('6-4 6-3'),
            },
          ],
        })
        for (const who of [0, 2]) {
          const p = await s.via(who, 'matches/results')
          await p.evaluate((code) => localStorage.setItem('riot:language', code), lang)
          await p.reload()
          await expect(p.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
          const title = p.locator('.past-book .date-heading h1')
          await expect(title).toBeVisible()
          await expect(p.locator('dialog[open]')).toHaveCount(0)
          if (!who) await picture(p, 'archive-' + lang)
          expect.soft(await title.textContent()).toBe(heading)
          const choices = p.locator('.quick-picks button')
          for (const index of [1, who ? 3 : 2]) {
            const label =
              index === 1
                ? 'You’ve played {0} match.'
                : who
                  ? 'You’ve lost {0} match.'
                  : 'You’ve won {0} match.'
            const filter = choices.nth(index)
            await filter.click()
            await expect(filter).toHaveAttribute('aria-pressed', 'true')
            expect.soft(await title.textContent()).toBe(one(label))
            await fits(p)
          }
          if (lang === 'it' || lang === 'fr') await picture(p, (who ? 'loss-' : 'win-') + lang)
          await p.goto(s.paths + 'player/' + s.roster[who])
          await expect(p.locator('.q-rolling')).toContainText(one('first match'))
          const key = p.locator('.turn-key')
          await key.scrollIntoViewIfNeeded()
          await expect(key).toBeVisible()
          await expect(p.locator('dialog[open]')).toHaveCount(0)
          const detail = key.locator('small').nth(who ? 1 : 0)
          expect.soft(await detail.textContent()).toBe(one(who ? '{0} loss' : '{0} win'))
          if (['en', 'fr', 'fi'].includes(lang)) await picture(p, (who ? 'lost-' : 'won-') + lang)
          await fits(p)
        }
        await page.goto(s.paths + 'squad')
        const seat = page.locator('[data-seat="' + s.roster[0] + '"]').first()
        await expect(seat).toHaveAttribute('aria-label', new RegExp(one('Last match')))
      } finally {
        await s.cleanup()
      }
    },
  )
}
