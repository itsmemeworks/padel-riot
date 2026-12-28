import { test, expect } from '@playwright/test'
import { parseScore } from '../shared/csv'
import { shift } from '../shared/model'
import { players, fits } from './match-players'
import { picture } from './readability'

// One appearance, none, both and one of two, from newest to oldest.
const captions = {
  en: ['You’ve played 1 match.', '1 match, 0 yours', '2 matches, all yours', '2 matches, 1 yours'],
  es: [
    'Has jugado 1 partido.',
    '1 partido, jugaste 0',
    '2 partidos, jugaste todos',
    '2 partidos, jugaste 1',
  ],
  it: [
    'Hai giocato 1 partita.',
    '1 partita, per te 0',
    '2 partite, hai giocato sempre',
    '2 partite, per te 1',
  ],
  fr: [
    'Tu as joué 1 match.',
    '1 match, dont 0 avec toi',
    '2 matchs, tu as tout joué',
    '2 matchs, dont 1 avec toi',
  ],
  pt: ['Disputaste 1 jogo.', '1 jogo, jogaste 0', '2 partidas, jogaste todas', '2 partidas, jogaste 1'],
  nl: [
    'Je speelde 1 wedstrijd.',
    '1 partij, jij speelde er 0',
    '2 wedstrijden, je speelde ze allemaal',
    '2 wedstrijden, jij speelde er 1',
  ],
  de: [
    'Du hast 1 Spiel gespielt.',
    '1 Match, davon 0 mit dir',
    '2 Matches, überall dabei',
    '2 Matches, davon 1 mit dir',
  ],
  sv: [
    'Du har spelat 1 match.',
    '1 match, du spelade 0',
    '2 matcher, du spelade alla',
    '2 matcher, du spelade 1',
  ],
  da: [
    'Du har spillet 1 kamp.',
    '1 kamp, du spillede 0',
    '2 kampe, du spillede alle',
    '2 kampe, du spillede 1',
  ],
  fi: ['Pelasit 1 ottelun.', '1 peli, pelasit 0', '2 ottelua, pelasit kaikki', '2 ottelua, pelasit 1'],
}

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
    for (const [lang, expected] of Object.entries(captions)) {
      await page.evaluate((code) => localStorage.setItem('riot:language', code), lang)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp('^' + lang))
      await expect(counts).toHaveCount(4)
      expect.soft(await counts.allTextContents(), lang).toEqual(expected)
      await picture(page, 'month-' + lang)
      await fits(page)
    }
  } finally {
    await s.cleanup()
  }
})
