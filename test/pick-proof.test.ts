import { test } from 'node:test'
import assert from 'node:assert/strict'
import { closerTeams, pairEvidence, type PastGame } from '../shared/draw-options'
import { pairs } from '../shared/rotation'
import { oppositePair, swap } from '../src/pick-tools'
import { viewingKey } from '../src/matchReveal'
test('two receipts show the same reveal without opening another draw', () => {
  const left = {
    id: 'one',
    game: 'left',
    at: 42,
    companion: { id: 'right', four: [] },
    kind: 'rotation' as const,
  }
  const right = { ...left, id: 'two', game: 'right', companion: { id: 'left', four: [] } }
  const watched = viewingKey(left)
  assert.equal(watched, viewingKey(right))
  assert.notEqual(watched, viewingKey({ ...right, at: 43 }))
  assert.notEqual(watched, viewingKey({ ...right, kind: 'shuffle' }))
  assert.equal(viewingKey({ ...right, companion: undefined }), 'two')
})
const slots = ['Liv', 'Juno', 'Gio', 'Tavi']
test('pressing and dragging offer exactly the three teams the server can save', () => {
  const possible = pairs(slots)
  const used = new Set()
  for (const from of slots)
    for (const to of slots) {
      const order = swap(slots, from, to)
      const pick = oppositePair(slots, order)
      assert.equal(pick?.[1], order[order.indexOf(slots[0]) ^ 1])
      used.add(pick?.[1])
    }
  assert.deepEqual([...used].sort(), slots.slice(1).sort())
  assert.equal(oppositePair(slots, [...slots.slice(0, 3), 'Other']), undefined)
  assert.equal(oppositePair(slots, slots.slice(0, 3)), undefined)
  assert.equal(oppositePair(slots, [slots[0], slots[1], slots[2], slots[2]]), undefined)
  assert.deepEqual(slots, possible[0])
})
test('a draw gives half credit for choosing pairs but the court shows actual wins', () => {
  const history: PastGame[] = Array.from({ length: 13 }, (_, i) => ({
    slots,
    starts: 13 - i,
    cancelled: false,
    score: { sets: i === 0 ? [[3, 3]] : i < 6 ? [[6, 4]] : [[0, 6]], timed: true, tiebreak: false },
  }))
  const options = pairs(slots)
  const report = pairEvidence(options, history)
  assert.deepEqual(
    report.sample.map(({ id, wins, n }) => [id, wins, n]),
    slots.map((id, i) => [id, i < 2 ? 5 : 4, 10]),
  )
  assert.deepEqual(closerTeams(options, history), report.chosen)
  assert.equal(report.chosen.basis.variety, false)
  assert.equal(report.options[0].repeats, 26)
  const fewer = pairEvidence(options, history.slice(0, 4))
  assert.equal(fewer.chosen.basis.variety, true)
  assert.equal(fewer.chosen.repeats, 0)
})
