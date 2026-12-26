import assert from 'node:assert/strict'
import test from 'node:test'
import { makeDemo } from '../shared/demo.js'
import { fixtures } from '../src/offline.js'

test('an offline card contains only the court and players for the next four live bookings', () => {
  const board = makeDemo()
  const { group, now } = board
  const next = group.games.find((m) => m.starts > now && !m.score)!
  const slots = group.players.slice(0, 4).map((p) => p.id)
  const fixture = {
    ...next,
    link: 'https://app.playtomic.com/t/private',
    note: 'not for storage',
    paired: true,
    slots,
    cancelled: false,
  }
  group.games = [
    ...group.games.filter((m) => m.score),
    { ...fixture, starts: now - 6 * 3600000, court: 'Finished' },
    { ...fixture, court: 'Off', cancelled: true },
    ...[4, 3, 2, 1, 0].map((i) => ({ ...fixture, starts: now + i * 86400000, court: 'Glass ' + i })),
  ]
  const saved = fixtures(board)
  assert.deepEqual(
    saved.games.map((m) => m.court),
    ['Glass 0', 'Glass 1', 'Glass 2', 'Glass 3'],
  )
  assert.deepEqual(
    saved.games[0].players,
    group.players.slice(0, 4).map((p) => p.name),
  )
  assert.deepEqual(Object.keys(saved).sort(), ['games', 'id', 'squad', 'updated'])
  assert.deepEqual(Object.keys(saved.games[0]).sort(), [
    'court',
    'day',
    'minutes',
    'paired',
    'players',
    'starts',
    'time',
    'timeZone',
    'venue',
  ])
  assert(!slots.some((p) => JSON.stringify(saved.games).includes('"' + p + '"')))
  assert.doesNotMatch(JSON.stringify(saved), /private|not for storage/)
})

test('before a draw, use court names of players who accepted, without storing the reply ledger', () => {
  const board = makeDemo()
  const { group, now } = board
  const n = group.games.find((m) => m.starts > now && !m.score)!
  const [first, second, third] = group.players
  first.courtName = 'Lob'
  group.games = [
    {
      ...n,
      slots: [],
      paired: false,
      answers: { [first.id]: true, [second.id]: false, [third.id]: true },
    },
  ]
  const saved = fixtures(board)
  assert.deepEqual(saved.games[0].players, ['Lob', third.courtName ?? third.name])
  assert(!JSON.stringify(saved).includes(second.id))
})
