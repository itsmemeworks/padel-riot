import test from 'node:test'
import assert from 'node:assert/strict'
import { combineEdits, replyStillReversible } from '../src/last-word.js'
import { makeDemo } from '../shared/demo.js'

const first = {
  booking: { venue: 'Harbour', court: '2', day: '2027-01-19', time: '18:30', minutes: 90, link: '' },
  second: '',
}
test('reviewing a shared booking can keep two independent changes', () => {
  const other = { ...first, booking: { ...first.booking, time: '19:30' } }
  const mine = { ...first, booking: { ...first.booking, court: '1' } }
  const result = combineEdits(first, other, mine)
  assert.deepEqual(result, { ...first, booking: { ...other.booking, court: '1' } })
  assert.deepEqual(first.booking.court, '2')
  assert.equal(
    combineEdits(first, other, { ...mine, booking: { ...mine.booking, day: '2027-01-20' } }),
    undefined,
  )
  assert.equal(combineEdits(first, { ...first, second: '1' }, mine), undefined)
  assert.equal(combineEdits(first, other, other), undefined)
})
test('undo never touches a new answer, a locked draw or an earlier squad', () => {
  const { group, me, now } = makeDemo()
  const m = {
    ...group.games[0],
    starts: now + 3_600_000,
    slots: [],
    answers: { [me]: true },
    score: undefined,
    paired: false,
    session: undefined,
    cancelled: false,
  }
  const undo = { squad: group.id, me, game: m.id, current: true, prior: false }
  assert(replyStillReversible(m, undo, group.id, me, now))
  assert(!replyStillReversible(m, undo, 'other', me, now))
  assert(!replyStillReversible(m, undo, group.id, 'other', now))
  assert(!replyStillReversible({ ...m, slots: [me] }, undo, group.id, me, now))
  assert(!replyStillReversible({ ...m, answers: { [me]: false } }, undo, group.id, me, now))
  assert(!replyStillReversible({ ...m, cancelled: true }, undo, group.id, me, now))
  assert(!replyStillReversible(m, undo, group.id, me, m.starts))
})
