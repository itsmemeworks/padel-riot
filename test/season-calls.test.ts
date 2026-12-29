import assert from 'node:assert/strict'
import test from 'node:test'
import { view } from '../server/mobile.js'
import { highlights, storyIndex } from '../shared/highlights.js'
import { name } from '../shared/model.js'
import { edition, facts } from '../src/wrapped-year.js'
import { yearCalls } from './season-calls.js'

const now = Date.parse('2026-12-16T10:00Z')
const title = 'Prediction points'
const leaders = ['p1', 'p2', 'p4']

test('a year of misses has no squad prediction winner and still counts personal calls', () => {
  const { group: g, me } = yearCalls(now, false)
  for (const period of ['2026', '2026-11']) {
    assert.ok(!highlights(g, period, undefined, now).some((c) => c.title === title))
    const mine = facts(g, edition(g, period, now, me), (p) => name(g, p), [], [])
    const own = mine.find((f) => f.key === 'guess')!
    assert.equal(own.figure, '0')
    assert.deepEqual(own.ticks, [3, 0, 0])
    assert.equal(own.detail, '0 right from 3 calls, and 0 of them exact.')
    assert.doesNotMatch(own.heading, /knew/)
  }
})

test('equal prediction points share the whole story including the caller on the bench', () => {
  const { group: g, me } = yearCalls(now, true)
  const index = storyIndex(g, now, me, [], new Map(g.players.map((p, i) => [p.id, i])))
  for (const period of ['2026', '2026-11']) {
    const item = index.pages[period].find((c) => index.vocabulary[c.label] === title)!
    assert.equal(item.value, '15')
    assert.deepEqual(item.people.map((p) => g.players[p].id).sort(), leaders)
    assert.equal(index.vocabulary[item.note], 'Level at the top.')
    const frames = facts(g, edition(g, period, now), (p) => name(g, p), [], [])
    const page = frames.find((f) => f.key === 'guess')!
    assert.deepEqual(page.people.slice().sort(), leaders)
    assert.equal(page.detail, '3 shared the lead.')
    assert.equal(page.ticks, undefined)
    assert.doesNotMatch(page.heading, /knew/)
    for (const id of leaders) assert.ok(page.short.includes(name(g, id)))
  }
})

test('compact annual summaries name every prediction leader and leave zero unclaimed', () => {
  for (const tied of [true, false]) {
    const board = yearCalls(now, tied)
    const expected = tied ? leaders.map((id) => name(board.group, id)).sort() : []
    const { wraps } = view(board, 0, 24, true).stats!
    for (const period of ['2026', '2026-11']) {
      const page = wraps.find((p) => p.period === period)!
      assert.equal(page.points, tied ? 15 : 0)
      assert.deepEqual(page.oracle ? page.oracle.split(', ').sort() : [], expected)
    }
  }
})

test('a single positive prediction winner keeps their own call breakdown', () => {
  const { group: g } = yearCalls(now, true)
  g.games[5].predictions.p1 = { winner: 0, sets: [2, 0] }
  const frames = facts(g, edition(g, '2026', now), (p) => name(g, p), [], [])
  const page = frames.find((f) => f.key === 'guess')!
  assert.equal(page.figure, '20')
  assert.deepEqual(page.people, ['p1'])
  assert.deepEqual(page.ticks, [4, 4, 4])
})
