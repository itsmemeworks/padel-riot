import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assignCourts,
  courtName,
  courtFeedback,
  firstCourt,
  letters,
  usedCourts,
} from '../shared/court-name.js'
import type { Player } from '../shared/model.js'
test('a court label counts graphemes, normalises spaces, checks bytes and rejects hidden characters', () => {
  for (const value of [
    'D’Jo',
    'De-Re',
    'A👩🏽‍🚀',
    'Zoë',
    'M🇫🇮',
    'Cüß',
    '👨‍👨‍👧‍👦A',
    'ひかり',
    'हमारे',
    'A#️⃣',
    'R1',
    "O'Neil",
  ])
    assert.ok(courtName.safeParse(value).success, value)
  assert.equal(courtName.parse('  e\u0301    ß  '), 'é ß')
  assert.equal(letters('e\u0301ß🧑🏽‍🚀🇫🇮').length, 4)
  for (const x of [
    '-',
    '😀',
    '!R',
    '\u200bSam',
    '\u200dA',
    'a\n',
    '\u2066A',
    'X\u034f',
    'A\ufeff',
    'A\u200d',
    '\u3164',
    'A<Z>',
    'A\u0000',
    'ABCDEFG',
  ])
    assert.ok(!courtName.safeParse(x).success)
  assert.equal(firstCourt('Christopher Jay'), '')
  assert.deepEqual(courtFeedback('', 'Christopher Jay').suggestions.slice(0, 1), ['Chris'])
  const used = usedCourts([{ name: 'Other', courtName: 'finn' }])
  assert.deepEqual(courtFeedback('Finn', 'Finn Birch', used).suggestions, ['Finn B', 'Finn 2', 'FB'])
  assert.equal(courtFeedback('Finniss', '', used).over, 1)
})
test('legacy profiles including punctuation and repeat initials migrate once, without changing full names', () => {
  const users: Player[] = Array.from({ length: 140 }, (_, i) => ({
    id: String(i),
    name: i === 0 ? '...' : i === 1 ? 'Christopher' : i === 2 ? 'Finn' : 'Finn B' + i,
  }))
  users[100].courtName = 'Chris'
  const before = users.map((p) => p.name)
  assignCourts(users)
  const state = structuredClone(users)
  assignCourts(users)
  assert.deepEqual(users, state)
  assert.deepEqual(
    users.map((p) => p.name),
    before,
  )
  assert.equal(users[100].courtName, 'Chris')
  assert.equal(users[100].confirmCourtName, undefined)
  assert.equal(users[3].courtName, 'Finn B')
  assert.equal(usedCourts(users).size, users.length)
  assert.ok(users.every((p) => courtName.safeParse(p.courtName).success))
})
