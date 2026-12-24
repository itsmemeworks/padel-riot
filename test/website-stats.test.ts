import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NAMES, RECORD, SEASON, VERSUS, partners, rate, type Name } from '../src/website/league.js'
import {
  FROM,
  LAST,
  ORDER,
  RANGE,
  apart,
  currentRun,
  heat,
  lead,
  meetings,
  months,
  natural,
  rateAfter,
  recordOf,
  step,
} from '../src/website/stats/data.js'

const everyPair = NAMES.flatMap((a) => NAMES.filter((b) => b !== a).map((b) => ({ a, b })))

test('every pair’s matches add up to the record in their cell, both ways round', () => {
  for (const { a, b } of everyPair)
    for (const together of [false, true]) {
      const met = meetings({ a, b, together })
      const [won, lost] = recordOf({ a, b, together })
      assert.equal(met.filter((m) => m.won).length, won, `${a} ${b}`)
      assert.equal(met.length, won + lost, `${a} ${b}`)
      assert.equal(lead(met).at(-1), won - lost, `${a} ${b}`)
      assert.deepEqual(recordOf({ a: b, b: a, together }), together ? [won, lost] : [lost, won])
    }
  assert.deepEqual(recordOf({ a: 'maya', b: 'jay', together: false }), VERSUS.maya.jay)
  assert.equal(meetings({ a: 'maya', b: 'jay', together: true }).length, partners('maya', 'jay')[1])
})

test('the scale is symmetrical, with a neutral middle for level and unplayed pairs', () => {
  assert.deepEqual(
    [
      [0, 0],
      [5, 5],
      [6, 5],
      [7, 5],
      [5, 7],
      [12, 1],
      [1, 12],
    ].map((r) => heat(r as [number, number])),
    [2, 2, 2, 3, 1, 4, 0],
  )
  for (const { a, b } of everyPair) {
    const [won, lost] = recordOf({ a, b, together: false })
    assert.equal(heat([won, lost]) + heat([lost, won]), 4)
  }
})

test('runs and leads cope with pairs who have barely met', () => {
  const match = (us: [Name, Name], them: [Name, Name], winner: 0 | 1) => ({
    teams: [us, them] as [[Name, Name], [Name, Name]],
    winner,
    day: '2026-03-04',
  })
  const pair = { a: 'max', b: 'zoe', together: false } as const
  assert.deepEqual(meetings(pair, []), [])
  assert.deepEqual(lead([]), [0])
  assert.equal(currentRun([]), null)
  const met = meetings(pair, [
    match(['max', 'jay'], ['zoe', 'liv'], 0),
    match(['max', 'zoe'], ['jay', 'liv'], 0),
    match(['zoe', 'jay'], ['max', 'liv'], 0),
    match(['zoe', 'jay'], ['max', 'liv'], 0),
  ])
  assert.deepEqual(
    met.map((m) => [m.match, m.won]),
    [
      [1, true],
      [3, false],
      [4, false],
    ],
  )
  assert.deepEqual(lead(met), [0, 1, 0, -1])
  assert.deepEqual(currentRun(met), { won: false, length: 2 })
  assert.deepEqual(currentRun(met.slice(0, 1)), { won: true, length: 1 })
})

test('picking one player finds the opponent or partner worth looking at', () => {
  const share = (a: Name, b: Name, together: boolean) => {
    const [won, lost] = recordOf({ a, b, together })
    return won / (won + lost)
  }
  for (const n of NAMES) {
    const others = NAMES.filter((m) => m !== n)
    const nemesis = natural(n, false)
    const mate = natural(n, true)
    assert.ok(nemesis !== n && mate !== n)
    assert.equal(share(n, nemesis, false), Math.min(...others.map((m) => share(n, m, false))))
    assert.equal(share(n, mate, true), Math.max(...others.map((m) => share(n, m, true))))
  }
})

test('the season chart ends on the table and holds every line', () => {
  assert.equal(LAST, SEASON.length)
  for (const n of NAMES) {
    assert.equal(rateAfter(n, LAST), rate(RECORD[n]))
    for (let i = FROM; i <= LAST; i++) {
      const value = rateAfter(n, i)
      assert.ok(value >= RANGE[0] && value <= RANGE[1], `${n} after ${i}`)
    }
  }
  const rates = ORDER.map((n) => rate(RECORD[n]))
  assert.deepEqual(
    rates,
    [...rates].sort((a, b) => b - a),
  )
  const ticks = months()
  assert.equal(ticks[0].match, FROM)
  assert.equal(new Set(ticks.map((t) => t.day.slice(0, 7))).size, ticks.length)
})

test('end labels keep their distance, their order and their place on the chart', () => {
  assert.deepEqual(apart(20, 80, 18, 0, 100), [20, 80])
  assert.deepEqual(apart(50, 50, 18, 0, 100), [41, 59])
  assert.deepEqual(apart(52, 50, 18, 0, 100), [60, 42])
  assert.deepEqual(apart(2, 3, 18, 6, 100), [6, 24])
  assert.deepEqual(apart(99, 98, 18, 0, 96), [96, 78])
})

test('arrow keys reach every cell and never the diagonal', () => {
  assert.deepEqual(step([1, 0], 'ArrowRight'), [1, 2])
  assert.deepEqual(step([0, 1], 'ArrowDown'), [2, 1])
  assert.deepEqual(step([0, 1], 'ArrowLeft'), [0, -1])
  assert.deepEqual(step([0, 1], 'ArrowUp'), [-1, 1])
  assert.equal(step([0, -1], 'ArrowUp'), null)
  assert.equal(step([7, 6], 'ArrowDown'), null)
  assert.equal(step([7, 6], 'ArrowRight'), null)
  assert.deepEqual(step([0, 4], 'Home'), [0, 1])
  assert.deepEqual(step([7, 0], 'End'), [7, 6])
  assert.equal(step([3, 4], 'Tab'), null)
  const seen = new Set<string>()
  const queue: [number, number][] = [[0, 1]]
  for (const at of queue)
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
      const next = step(at, key)
      if (!next || seen.has(String(next))) continue
      assert.notEqual(next[0], next[1])
      seen.add(String(next))
      queue.push(next)
    }
  // 56 pairs, eight names down the side and eight along the top.
  assert.equal(seen.size, 72)
})
