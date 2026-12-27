import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makeDemo } from '../shared/demo.js'
import { languages, previewLanguage, tr, type Language } from '../src/language.js'
import { forms, quantity } from '../src/quantities.js'
import { facts, type Book } from '../src/wrapped-year.js'

for (const lang of Object.keys(languages) as Language[]) {
  test(lang + ' uses the counted noun’s own slot for single, zero and many', () => {
    const dictionary =
      lang === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'))
    try {
      previewLanguage(lang, dictionary)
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
    ],
  }
  try {
    for (const lang of Object.keys(languages) as Language[]) {
      const words =
        lang === 'en' ? {} : JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'))
      previewLanguage(lang, words)
      const [score, pair, back, hour] = facts(group, book, (id) => (id === me ? 'Paz' : 'Kim'), [], [])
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
