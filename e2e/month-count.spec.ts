import { test, expect } from '@playwright/test'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'
import { players, fits } from './match-players'
import { picture } from './readability'

test('a single result in a month describes only the player who took part', async ({ page, browser }) => {
  const s = await players(browser, page, 5)
  try {
    const start = s.booking.day.slice(0, 7) + '-01'
    const game = (offset: number, played: boolean) => ({
      booking: { ...s.booking, day: shift(start, -10 - offset) },
      slots: played ? s.roster.slice(0, 4) : s.roster.slice(1),
      score: parseScore('6-4 6-3'),
    })
    await s.act(0, {
      type: 'history',
      rows: [
        game(0, true),
        game(31, false),
        game(62, true),
        game(63, true),
        game(93, true),
        game(94, false),
      ],
    })
    await s.via(0, 'matches/results')
    const counts = page.locator('.past-feed .month-label small')
    for (const [lang, own] of [
      ['en', 'You’ve played 1 match.'],
      ['es', 'Has jugado 1 partido.'],
      ['it', 'Hai giocato 1 partita.'],
      ['fr', 'Tu as joué 1 match.'],
      ['pt', 'Disputaste 1 jogo.'],
      ['nl', 'Je speelde 1 wedstrijd.'],
      ['de', 'Du hast 1 Spiel gespielt.'],
      ['sv', 'Du har spelat 1 match.'],
      ['da', 'Du har spillet 1 kamp.'],
      ['fi', 'Pelasit 1 ottelun.'],
    ]) {
      await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
      await expect(counts).toHaveCount(4)
      const [first, ...others] = await counts.allTextContents()
      expect.soft(first, lang).toBe(own)
      expect.soft(others, lang).not.toContain(own)
      if (lang === 'en') {
        expect(others).toEqual(['1 match, 0 yours', '2 matches, all yours', '2 matches, 1 yours'])
      }
      await picture(page, 'month-' + lang)
      await fits(page)
    }
  } finally {
    await s.cleanup()
  }
})
