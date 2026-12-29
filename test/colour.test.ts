import { test } from 'node:test'
import assert from 'node:assert/strict'
import { make } from './host.js'
import { decode, encode } from '../server/archive.js'
import { assignColours } from '../shared/avatars.js'
import type { Player } from '../shared/model.js'
import { view } from '../server/mobile.js'
import * as design from '../src/design.js'

test('each active player keeps a separate colour, including after a replacement joins', async () => {
  const h = make(':memory:', 16)
  try {
    const { members, admin, group, token } = await h.squad(16)
    const players = (await admin.get()).board!.group.players
    const colours = players.map((p) => p.colour)
    assert.equal(new Set(colours).size, 16)
    assert.deepEqual(
      colours,
      Array.from({ length: 16 }, (_, n) => n),
    )
    const saved = () =>
      JSON.parse(h.db.prepare('SELECT body FROM riot_groups WHERE id=?').get(group)!.body as string)
    assert.deepEqual(
      saved().club.players.map((p: { colour: number }) => p.colour),
      colours,
    )
    await admin.act({ type: 'retire', player: players[5].id })
    const incoming = h.client()
    const preview = await incoming.post({ op: 'join', name: 'Lou', group, token })
    assert.equal(preview.waiting?.colour, 5)
    const req = (await admin.get()).board!.pending.at(-1)!
    await admin.post({ op: 'decide', id: req.id, accept: true })
    assert.equal(req.colour, 5)
    const after = (await members[8].get()).board!.group.players
    assert.deepEqual(
      after.slice(0, 16).map((p) => p.colour),
      colours,
    )
    assert.equal(after.at(-1)?.colour, 5)
    assert.equal(saved().club.players.at(-1).colour, 5)
  } finally {
    h.db.close()
  }
})
test('a waiting preview follows admission order without reserving a colour or exposing other drafts', async () => {
  const h = make()
  try {
    const { admin, group, token } = await h.squad(3)
    const first = h.client()
    const second = h.client()
    await first.post({ op: 'join', name: 'Luca', group, token })
    await second.post({ op: 'join', name: 'Toni', group, token })
    const board = (await admin.get()).board!
    assert.deepEqual(
      board.pending.map((p) => [p.name, p.colour]),
      [
        ['Luca', 3],
        ['Toni', undefined],
      ],
    )
    assert.equal(view(board).pending[0].colour, 3)
    const waiting = await first.get(group)
    assert.equal(waiting.waiting?.colour, 3)
    assert.equal((await second.get(group)).waiting?.colour, 3)
    assert.doesNotMatch(JSON.stringify(waiting), /Toni|players|pending|board/)
    assert.equal((await admin.get()).board!.revision, board.revision)
    const accept = (name: string) =>
      admin.post({ op: 'decide', id: board.pending.find((r) => r.name === name)!.id, accept: true })
    await accept('Toni')
    assert.equal((await second.get(group)).board!.group.players.at(-1)?.colour, 3)
    const preview = (await first.get(group)).waiting!.colour
    assert.equal(preview, 4)
    assert.equal((await admin.get()).board!.pending[0].colour, preview)
    assert.deepEqual((await second.get(group)).board!.pending, [])
    await accept('Luca')
    assert.equal((await first.get(group)).board!.group.players.at(-1)?.colour, preview)
  } finally {
    h.db.close()
  }
})

test('native rows carry the same colour as the browser for each real profile', async () => {
  const h = make(':memory:', 16)
  try {
    const { admin } = await h.squad(16)
    const board = (await admin.get()).board!
    const table = view(board)
    assert.equal(new Set(table.standings.map((row) => row.avatarRGB)).size, 16)
    for (const p of board.group.players) {
      const row = table.standings.find((r) => r.id === p.id)!
      assert.equal(row.avatarRGB, parseInt(design.avatarTint(p.colour).slice(1), 16))
    }
  } finally {
    h.db.close()
  }
})

test('larger squads use the full palette before sharing it', () => {
  const players: Player[] = Array.from({ length: 37 }, (_, i) => ({ id: 'p' + i, name: 'Player ' + i }))
  assignColours(players)
  const counts = Array.from({ length: 16 }, (_, n) => players.filter((p) => p.colour === n).length)
  assert.equal(Math.min(...counts), 2)
  assert.equal(Math.max(...counts), 3)
  const before = structuredClone(players)
  assignColours(players)
  assert.deepEqual(players, before)
})

test('old squad snapshots fill gaps without overwriting valid choices', () => {
  const players = [
    { id: 'alex' },
    { id: 'lex', colour: 0 },
    { id: 'zoe', colour: 0 },
    { id: 'pat', colour: -1 },
    { id: 'jay', colour: 19 },
    { id: 'a', colour: 4 },
  ]
  const upgraded = decode(JSON.stringify({ format: 2, archive: {}, club: { players } }))
  assert.deepEqual(
    upgraded.group.players.map((p) => p.colour),
    [1, 0, 2, 3, 5, 4],
  )
  const again = decode(encode(upgraded))
  assert.deepEqual(again.group.players, upgraded.group.players)
})
test('all sixteen initials are legible in Night against their individual swatches', () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((n) => parseInt(hex.slice(n, n + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
  }
  const { avatarInk, avatarSwatches } = design
  assert.equal(avatarInk.toLowerCase(), '#0c1240')
  assert.equal(avatarSwatches.length, 16)
  assert.equal(new Set(avatarSwatches.map((c) => c.toLowerCase())).size, 16)
  for (const swatch of avatarSwatches) assert.ok(light(swatch) / light(avatarInk) >= 4.5, swatch)
})
