import { test } from 'node:test'
import assert from 'node:assert/strict'
import { timeSlots } from '../shared/windows'
import { editRange, sweepSlots, tentativeVotes, chooseCandidate, dayOffset } from '../src/paint'

const week = timeSlots({ from: '2026-04-01', to: '2026-04-07', timeZone: 'UTC' }, Date.UTC(2026, 2, 14))
const all = week.map((s) => s.key)
test('sweeping replies is idempotent and preserves chronological order and other weeks', () => {
  const start = [all[10], all[15]]
  const touched = [all[10], all[0], all[8], all[8]]
  assert.deepEqual(sweepSlots(all, start, touched, true), [all[0], all[8], all[10], all[15]])
  assert.deepEqual(sweepSlots(all, start, touched, false), [all[15]])
  assert.deepEqual(start, [all[10], all[15]])
  assert.deepEqual(sweepSlots(all, start, ['gone', all[8]], true), [all[8], all[10], all[15]])
})
test('the 31 days include the first day and can run in either direction', () => {
  assert.deepEqual(editRange('2026-04-01', '2026-05-17'), ['2026-04-01', '2026-05-01'])
  assert.deepEqual(editRange('2026-05-01', '2026-03-01'), ['2026-04-01', '2026-05-01'])
  assert.deepEqual(editRange('2028-02-29', '2028-02-29'), ['2028-02-29', '2028-02-29'])
  assert.equal(dayOffset('2026-04-03'), 4)
  assert.equal(dayOffset('2026-04-05'), 6)
  assert.equal(dayOffset('2026-04-06'), 0)
})
test('live counts preview my draft once, respect the saved ballot and rank my times first only on ties', () => {
  const slots = week.slice(0, 4).map((s, i) => ({
    ...s,
    players: [
      ['b', 'c', 'd', 'e'],
      ['me', 'b', 'c', 'd'],
      ['b', 'c', 'd'],
      ['b', 'c', 'd'],
    ][i],
  }))
  const draft = tentativeVotes(slots, 'me', [all[3], all[2]])
  assert.deepEqual(
    draft.best.map((s) => s.key),
    [all[2], all[3], all[0], all[1]],
  )
  assert.deepEqual(
    draft.best.map((s) => s.players.length),
    [4, 4, 4, 3],
  )
  assert.equal(slots[1].players[0], 'me')
  assert.equal(slots[2].players.length, 3)
  assert.equal(chooseCandidate(draft.best, all[3])?.key, all[3])
  assert.equal(chooseCandidate(draft.best, 'gone')?.key, all[2])
  assert.equal(chooseCandidate([]), undefined)
})
