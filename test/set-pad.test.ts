import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { counts, scoreError, type Score } from '../shared/model.js'
import {
  begin,
  step,
  sendable,
  result,
  canPlayTie,
  forDraft,
  type Input,
  type Pad,
} from '../src/set-pad.js'

const run = (...sequence: Input[]) => sequence.reduce<Pad>((pad, key) => step(pad, key), begin())
const normal = (sets: Score['sets']): Score => ({ sets, tiebreak: false, timed: false })
test('the seventh key is 7–6, the sixth 7–5. A straight match takes three presses', () => {
  for (const first of ['a', 'b'] as const)
    for (let i = 0; i < 7; i++) {
      const hi = i > 4 ? 7 : 6
      const winner = first === 'a' ? 0 : 1
      const pad = run(first, i)
      assert.equal(pad.cursor, 1)
      assert.equal(pad.suggested, true)
      assert.equal(pad.side, winner)
      assert.equal(sendable(pad), false)
      assert.deepEqual(
        result(step(pad, i)),
        normal([0, 1].map(() => (winner === 0 ? [hi, i] : [i, hi]))),
      )
      assert.ok(sendable(step(pad, i)))
    }
})
test('the decider always waits for a winner. Teams can be corrected without discarding later sets', () => {
  const level = run('a', 3, 'b', 4)
  assert.equal(level.side, null)
  assert.equal(step(level, 3), level)
  assert.equal(canPlayTie(level), true)
  assert.ok(!sendable(level))
  const end = step(step(level, 'a'), 5)
  assert.deepEqual(
    result(end),
    normal([
      [6, 3],
      [4, 6],
      [7, 5],
    ]),
  )
  const edit = step(end, { set: 1 })
  assert.deepEqual(
    result(step(edit, 1)),
    normal([
      [6, 3],
      [1, 6],
      [7, 5],
    ]),
  )
  assert.deepEqual(result(step(edit, 'b')), result(end))
  assert.deepEqual(
    result(step(edit, 'a')),
    normal([
      [6, 3],
      [6, 4],
      [7, 5],
    ]),
  )
})
test('one set, a set all, third for fun, timed draws and race to ten remain separate', () => {
  const one = run('a', 3, 'stop')
  assert.ok(sendable(one))
  assert.deepEqual(result(one), normal([[6, 3]]))
  const tied = run('a', 0, 'b', 0, 'stop')
  assert.equal(counts(result(tied)).winner, -1)
  assert.ok(sendable(tied))
  assert.equal(step(one, 'tie'), one)
  assert.equal(step(one, 'extra'), one)
  const third = run('b', 1, 0, 'extra')
  assert.equal(sendable(third), false)
  const all = step(step(third, 'b'), 6)
  assert.deepEqual(
    result(all),
    normal([
      [1, 6],
      [0, 6],
      [6, 7],
    ]),
  )
  assert.equal(sendable(all), true)
  const tie = run('a', 1, 'b', 3, 'tie', 'a', 9)
  assert.deepEqual(result(tie), {
    tiebreak: true,
    timed: false,
    sets: [
      [6, 1],
      [3, 6],
      [11, 9],
    ],
  })
  assert.deepEqual(counts(result(tie)).games, [9, 7])
  const max = step(tie, 97)
  assert.deepEqual(result(max).sets[2], [99, 97])
  assert.equal(step(max, 98), max)
  const half = run('a', 1, 'b', 2, 'time', { team: 0, n: 3 })
  assert.ok(!sendable(half))
  const draw = step(half, { team: 1, n: 3 })
  assert.ok(sendable(draw))
  assert.deepEqual(result(draw), {
    timed: true,
    tiebreak: false,
    sets: [
      [6, 1],
      [2, 6],
      [3, 3],
    ],
  })
  assert.equal(counts(result(draw)).winner, -1)
  assert.equal(sendable(run('time', { team: 0, n: 0 }, { team: 1, n: 0 })), false)
  assert.equal(sendable(run('time', { team: 0, n: 6 }, { team: 1, n: 6 })), true)
})
test('normal and special endings round trip as score-only drafts including older incomplete rows', () => {
  const end = run('a', 4, 'b', 6, 'tie', 'a', 11)
  assert.deepEqual(result(begin(forDraft(end))), result(end))
  const old = begin(
    normal([
      [6, 2],
      [0, 0],
    ]),
  )
  assert.equal(old.side, 0)
  assert.equal(old.cursor, 1)
  assert.equal(sendable(old), false)
  assert.deepEqual(forDraft(old), normal([[6, 2]]))
  assert.equal(forDraft(begin()), undefined)
  assert.equal(sendable(begin(normal([[6, 2]]), true)), true)
  assert.equal(sendable(begin(normal([[6, 2]]))), false)
  const under = run('time', { team: 0, n: 4 })
  assert.ok(!sendable(begin(forDraft(under))))
  const three = run('a', 3, 'b', 1, 'tie', 'b', 8)
  const changed = step(step(three, { set: 0 }), 'b')
  assert.ok(!sendable(changed))
  assert.ok(!canPlayTie(changed))
})
test('no keypad press can submit an invalid score, even after going back and changing a set', () => {
  const keys: Input[] = [
    'a',
    'b',
    'stop',
    'tie',
    'time',
    'extra',
    'normal',
    'one',
    'level',
    { set: 0 },
    { set: 1 },
    { set: 2 },
    { team: 0, n: 0 },
    { team: 1, n: 6 },
    -1,
    0,
    3,
    4,
    5,
    6,
    7,
    9,
    10,
    18,
    97,
    98,
    99,
    100,
  ]
  let pad = begin(),
    seed = 3250,
    complete = 0
  for (let i = 0; i < 24000; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    if (i % 67 === 0) pad = begin()
    const old = structuredClone(pad)
    const fresh = step(pad, keys[seed % keys.length])
    assert.deepEqual(pad, old)
    pad = fresh
    if (sendable(pad)) {
      complete++
      assert.equal(scoreError(result(pad)), '')
    }
  }
  assert.ok(complete > 120)
})
