import { rotation } from '../shared/rotation.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { history, type Game } from '../shared/model.js'
import {
  findScores,
  resultIndex,
  resultText,
  scoredGames,
  type ScoreOrder,
  type ScoreView,
} from '../shared/results.js'
import { view, demo } from '../server/mobile.js'

const now = Date.parse('2026-12-21T13:00:00Z')

test('a result search spans pages, both score orientations, venue, accented names, review and import state', () => {
  const { group: g } = makeDemo(now, 6)
  const [first, second, third, fourth] = history(g, now)
  first.venue = 'Peña del Sol'
  first.court = 'Azul'
  first.link = 'https://app.playtomic.com/t/secret'
  first.time = '21:14'
  first.day = '2026-05-08'
  first.score = {
    sets: [
      [6, 3],
      [4, 6],
      [11, 9],
    ],
    tiebreak: true,
    timed: false,
  }
  first.imported = true
  second.score = {
    sets: [
      [6, 7],
      [7, 6],
      [6, 2],
    ],
    tiebreak: false,
    timed: false,
  }
  third.cancelled = true
  const review = { by: first.slots[0], at: now - 300000, approved: [first.slots[0]] }
  fourth.review = { ...review, change: { ...review, score: second.score } }
  const p = g.players.find((p) => p.id === first.slots[0])!
  p.name = 'Álex'
  g.games = [fourth, second, first, third]
  const source = scoredGames(g)
  const index = new Map(source.map((m) => [m.id, resultText(g, m, 'Friday May', m.court)]))
  const check = (query: string, view: ScoreView = 'confirmed', order: ScoreOrder = 'newest') =>
    findScores(source, now, { query, order, year: 'all', who: 'all', view }, index).map((m) => m.id)
  for (const phrase of ['alex & peña, 6 - 4', 'azul 3–6', '21:14 + 11-9', 'PENA 08/05/2026', '8/5 May'])
    assert.deepEqual(check(phrase), [first.id])
  for (const q of ['secret', 'azul 1–9', 'azul 9-1', 'azul 6-0', 'azul 1:14'])
    assert.deepEqual(check(q), [])
  assert.deepEqual(check('', 'imported'), [first.id])
  assert.deepEqual(check('', 'review'), [fourth.id])
  assert.deepEqual(check('', 'correction'), [fourth.id])
  assert.deepEqual(check('', 'all'), [first.id, second.id, fourth.id])
  assert.deepEqual(check('', 'confirmed', 'oldest'), [second.id, first.id])
  assert.deepEqual(check('', 'confirmed', 'most'), [second.id, first.id])
  assert.deepEqual(check('', 'confirmed', 'closest'), [first.id, second.id])
  const ledger = resultIndex(g, now)
  assert.equal(ledger.rows.find((r) => r.id === first.id)?.imported, true)
  assert.equal(ledger.rows.find((r) => r.id === fourth.id)?.correction, true)
  assert.ok(!JSON.stringify(ledger).includes('secret'))
})

test('only an explicit native Results request gets the full local match index, with no bookings, messages or votes', () => {
  const b = makeDemo(now, 16)
  const g = b.group
  const last = history(g, now).at(-1)!
  const who = g.players.find((p) => p.id === last.slots[0])!
  who.retired = true
  assert.equal(view(b, 0, 24, true, true).results, undefined)
  assert.equal(view(b, 0, 24, true, false, true).results, undefined)
  const response = view(b, 0, 24, false, true, true)
  assert.equal(response.season, undefined)
  const next = response.matches.find((m) => !m.confirmed && !m.slots.length && m.starts > now)
  assert.deepEqual(
    response.restOrder,
    rotation(g, next?.starts).map(({ id, run, last }) => ({ id, run, rested: !!last })),
  )
  assert.equal(view(b, 0, 24, true, false).restOrder, undefined)
  assert(!response.restOrder?.some((row) => row.id === who.id))

  assert.equal(response.matches.filter((m) => m.confirmed).length, 24)
  const data = response.results!
  const safeFields = [
    'id',
    'day',
    'time',
    'minutes',
    'court',
    'four',
    'sets',
    'breaker',
    'pending',
    'correction',
    'imported',
  ]
  assert.deepEqual(
    data.rows.map((m) => m.id),
    scoredGames(g).map((m) => m.id),
  )
  assert.ok(data.rows.length > 24)
  assert.deepEqual(data.courts, [{ venue: 'Riverside Padel', court: 'Court 2' }])
  for (const row of data.rows) {
    const match: Game = g.games.find((m) => m.id === row.id)!
    assert.deepEqual(Object.keys(row).sort(), [...safeFields].sort())
    assert.deepEqual(
      row.four.map((i) => data.roster[i]?.id),
      match.slots,
    )
    assert.deepEqual(row.sets, match.score?.sets)
    assert.deepEqual(data.courts[row.court], { venue: match.venue, court: match.court })
  }
  assert.equal(demo(now).club.results?.rows.filter((m) => !m.pending).length, 96)
})

test('current runs and the next rest order use their own booking cutoffs', () => {
  const cases = [
    { start: -1, current: 1, next: 1 },
    { start: 0, current: 0, next: 1 },
    { start: 1, current: 0, next: 1 },
    { start: 2, current: 0, next: 0 },
    { start: 3, current: 0, next: 0 },
    { start: 3, current: 0, next: 1, last: true },
    { start: 1, current: 0, next: 0, cancelled: true },
    { start: 1, current: 0, next: 0, incomplete: true },
  ]
  for (const c of cases) {
    const b = makeDemo(now, 6)
    const g = b.group
    const open = g.games.find((m) => m.id === 'next')!
    const locked = g.games.find((m) => m.id === 'predict')!
    open.starts = now + 7200000
    locked.starts = now + c.start * 3600000
    if (c.cancelled) locked.cancelled = true
    if (c.incomplete) locked.slots.pop()
    g.games = c.last ? [locked] : [locked, open]
    const before = structuredClone(g)
    const response = view(b, 0, 24, false, true)
    const expected = rotation(g, c.last ? Infinity : open.starts)
    assert.deepEqual(
      response.restOrder,
      expected.map(({ id, run, last }) => ({ id, run, rested: !!last })),
    )
    assert.equal(response.restOrder!.find((t) => t.id === 'p0')!.run, c.next)
    assert.equal(response.standings.find((t) => t.id === 'p0')!.run, c.current)
    assert.deepEqual(g, before)
  }
})
