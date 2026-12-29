import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makeDemo } from '../shared/demo.js'
import { languages, previewLanguage, tr, type Language } from '../src/language.js'
import { cupLineup, forms, playedAndWon, quantity } from '../src/quantities.js'
import { facts, type Book } from '../src/wrapped-year.js'

for (const lang of Object.keys(languages) as Language[]) {
  test(lang + ' uses the counted noun’s own slot for single, zero and many', () => {
    const dictionary =
      lang === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'))
    try {
      previewLanguage(lang, dictionary)
      for (const paired of [true, false]) {
        const four = ['a', 'b', 'c', 'd']
        assert.equal(cupLineup(four, paired), paired ? tr('Teams are out') : tr('Four in'))
        four[2] = ''
        assert.equal(cupLineup(four, paired), tr('One place open'))
        for (const [index, seat] of [0, 3, 1].entries()) {
          four[seat] = ''
          const count = lang === 'en' ? ['Two', 'Three', 'Four'][index] : index + 2
          assert.equal(cupLineup(four, paired), tr('{0} places left', count))
        }
      }
      const oneGame = tr('{0} match played', 1)
      const oneWin = tr('{0} win', 1)
      assert.equal(playedAndWon(1, 1), oneGame + ' · ' + oneWin)
      assert.equal(playedAndWon(1, 0), oneGame + ' · ' + tr('{0} victories', 0))
      assert.equal(playedAndWon(6, 1), tr('{0} played', 6) + ' · ' + oneWin)
      assert.equal(playedAndWon(6, 3), tr('{0} played · {1} won', 6, 3))
      for (const plural of Object.keys(forms) as (keyof typeof forms)[]) {
        const [single, slot] = forms[plural]
        if (lang !== 'en') {
          assert.ok(dictionary[single], single)
          assert.ok(dictionary[plural], plural)
        }
        for (const n of [1, 0, 2, 11, 21, '+1', '−1', '1,0', '1.0', '1,000']) {
          const data: (number | string)[] = ['Paz', 'Sami', 'Toni', 'An', 'Kim']
          data[slot] = n
          const key = [1, '+1', '−1', '1,0', '1.0'].includes(n) ? single : plural
          assert.equal(quantity(plural, ...data), tr(key, ...data), lang + ' ' + plural + ' ' + n)
        }
      }
    } finally {
      previewLanguage('en', {})
    }
  })
}
test('the same single win and comeback are used in Wrapped captions and picture text in all ten languages', () => {
  const { group } = makeDemo(Date.parse('2025-12-20T00:00:00Z'))
  const game = group.games.find((m) => m.score)!
  const [me, mate] = game.slots
  const one = {
    ...game,
    minutes: 60,
    score: {
      ...game.score!,
      sets: [
        [3, 6],
        [6, 4],
        [6, 2],
      ] as [number, number][],
    },
  }
  const item = { people: [me, mate], figure: '1', note: '', color: 0, values: [1] }
  const book: Book = {
    period: '2025',
    games: [one],
    pool: [one],
    me,
    people: item.people,
    chapters: [
      { ...item, title: 'Your matches', values: [1, 1] },
      { ...item, title: 'Power pair' },
      { ...item, title: 'Comeback wins' },
      { ...item, title: 'Time on court', figure: '1h' },
      { ...item, title: 'Win rate', figure: '100%', values: [1, 0, 0] },
    ],
  }
  try {
    for (const lang of Object.keys(languages) as Language[]) {
      const words =
        lang === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'))
      previewLanguage(lang, words)
      const player = (id: string) => (id === me ? 'Paz' : 'Kim')
      const [score, pair, back, hour, rate] = facts(group, book, player, [], [])
      assert.equal(rate.detail, tr('Wins {0} · Losses {1} · Draws {2}', 1, 0, 0))
      assert.equal(score.detail, tr('{0} set and {1} game. Everybody remembers them differently.', 1, 1))
      assert.equal(pair.heading, tr('win as a pair.'))
      assert.equal(pair.short, tr('{0} & {1}, {2} win', 'Paz', 'Kim', 1))
      assert.equal(back.short, tr('{0} comeback', 1))
      assert.equal(hour.heading, tr('hour booked.'))
      assert.equal(hour.short, tr('{0} hour booked', 1))
    }
  } finally {
    previewLanguage('en', {})
  }
})
