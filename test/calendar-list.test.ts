import { test } from 'node:test'
import { deepEqual, equal, ok } from 'node:assert/strict'
import { sampleHistory } from '../shared/demo'
import { counts } from '../shared/model'
import { scoredGames } from '../shared/results'
import { readFilters, resultAddress, refine, nightsFor } from '../src/calendar-list'

const now = Date.UTC(2026, 10, 22)
const club = sampleHistory(now)
const source = scoredGames(club)
const base = readFilters(club, 'matches/results')

test('Results keep intersection, status and order on Back without putting a query or venue in the link', () => {
  const venue = source[0].venue
  const selected = { ...base, people: ['p0', 'p2'], venue, order: 'oldest' as const, query: 'Riverside' }
  const addr = resultAddress(club, selected)
  ok(!addr.includes('Riverside'))
  deepEqual(readFilters(club, addr), { ...selected, query: '' })
  equal(readFilters(club, 'matches/results/all/p2/most/3').order, 'most')
  equal(readFilters(club, 'matches/results/all/p2/most/3').people.join(), 'p2')
  const rows = refine(source, { ...selected, query: '' }, 'p0', now, club.settings.timeZone, new Map())
  ok(rows.length)
  ok(rows.every((m) => m.slots.includes('p0') && m.slots.includes('p2') && m.venue === venue))
  ok(rows[0].starts < rows.at(-1)!.starts)
})
test('Mine, partner, time and W/L filters use the actual team, local days and agreed scores', () => {
  const mine = refine(source, { ...base, quick: 'won' }, 'p0', now, club.settings.timeZone, new Map())
  ok(mine.length)
  ok(
    mine.every(
      (m) => m.slots.includes('p0') && Math.floor(m.slots.indexOf('p0') / 2) === counts(m.score!).winner,
    ),
  )
  const withP = refine(
    source,
    { ...base, quick: 'with', partner: 'p2' },
    'p0',
    now,
    club.settings.timeZone,
    new Map(),
  )
  ok(withP.length > 0)
  ok(
    withP.every(
      (m) =>
        Math.floor(m.slots.indexOf('p2') / 2) === Math.floor(m.slots.indexOf('p0') / 2) &&
        m.slots.includes('p0'),
    ),
  )
  const month = refine(source, { ...base, year: 'recent' }, 'p0', now, club.settings.timeZone, new Map())
  equal(month.length, 9)
})
test('Unsettled scores appear first and cancelled or confirmed games never become tickets', () => {
  const m = { ...source[0], id: 'settle', review: { by: 'p0', at: now, approved: ['p0'] } }
  const game = { ...m, score: undefined, review: undefined, id: 'waiting', starts: now - 360000 }
  const g = { ...club, games: [...source, m, game, { ...game, id: 'called-off', cancelled: true }] }
  const entries = nightsFor(g, now)
  deepEqual(
    entries.filter((t) => t.kind === 'match').map((t) => t.id),
    ['settle', 'waiting'],
  )
})
