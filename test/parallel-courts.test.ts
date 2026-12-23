import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HOUR, type Score } from '../shared/model.js'
import { conflict } from '../shared/schedule.js'
import { exportCSV, parseCSV } from '../shared/csv.js'
import { make } from './host.js'

const west = {
  day: '2026-11-05',
  time: '19:00',
  venue: 'Dockside',
  court: 'West',
  minutes: 90,
  link: 'https://app.playtomic.com/t/Example1',
}
const east = { ...west, court: 'East', link: 'https://app.playtomic.com/t/Example2' }
const south = { ...east, court: 'South', link: '' }
const score: Score = {
  sets: [
    [6, 4],
    [6, 1],
  ],
  timed: false,
  tiebreak: false,
}
const newHost = () => make(':memory:', 8)
async function prepare(h: ReturnType<typeof make>) {
  const { admin, members } = await h.squad(8)
  const ids = await Promise.all(members.map(async (p) => (await p.get()).board!.me))
  const group = async () => (await admin.get()).board!.group
  return { admin, members, ids, group }
}
test('independent courts at 19:00 get separate replies, scores, IDs and a CSV round trip', async () => {
  const h = newHost(),
    fresh = newHost()
  try {
    const { admin, members, group } = await prepare(h)
    const w = (await admin.act({ type: 'book', booking: west })).game!
    assert.equal(conflict(await group(), east), undefined)
    const e = (await admin.act({ type: 'book', booking: east })).game!
    assert.notEqual(w, e)
    await members[0].act({ type: 'answer', game: w, yes: true })
    await members[0].act({ type: 'answer', game: e, yes: true }, 400)
    assert.equal(
      (await group()).games.find((m) => m.id === e)!.answers[(await group()).owner],
      undefined,
    )
    for (const [i, client] of members.entries())
      if (i) await client.act({ type: 'answer', game: i < 4 ? w : e, yes: true })
    for (const game of [w, e]) {
      await admin.act({ type: 'lock', mode: 'rotation', friendly: true, game })
      await admin.act({ type: 'pair', game })
    }
    const locked = await group()
    assert.equal(new Set(locked.games.flatMap((m) => m.slots)).size, 8)
    assert.ok(locked.games.every((m) => !m.session && m.waiting.length === 0))
    h.advance(10 * HOUR)
    await members[0].act({ type: 'score', game: w, score })
    await members[4].act({
      type: 'score',
      game: e,
      score: {
        ...score,
        sets: [
          [2, 6],
          [1, 6],
        ],
      },
    })
    h.advance(13 * HOUR)
    const g = await group()
    const csv = exportCSV(g, g.games)
    const target = await prepare(fresh)
    fresh.advance(23 * HOUR)
    const rows = parseCSV(csv, await target.group(), fresh.rt.now!())
    assert.equal(rows.length, 2)
    await target.admin.act({ type: 'history', rows })
    const out = await target.group()
    assert.equal(out.games.length, 2)
    assert.equal(new Set(out.games.map((m) => m.id)).size, 2)
    assert.deepEqual(
      exportCSV(out, out.games).trim().split(/\r?\n/).sort(),
      csv.trim().split(/\r?\n/).sort(),
    )
    assert.throws(() => parseCSV(csv, out, fresh.rt.now!()), /Duplicate match/)
  } finally {
    h.db.close()
    fresh.db.close()
  }
})
test('same source, same court, linked court and overlapping histories remain blocked', async () => {
  const h = newHost()
  try {
    const { admin, group, ids } = await prepare(h)
    const w = (await admin.act({ type: 'book', booking: west, secondCourt: 'East' })).game!
    const g = await group()
    assert.equal(conflict(g, east)?.id, w)
    assert.equal(conflict(g, south), undefined)
    await admin.act({ type: 'book', booking: east }, 400)
    await admin.act({ type: 'book', booking: { ...south, court: 'WEST' } }, 400)
    await admin.act({ type: 'book', booking: { ...south, court: '' } }, 400)
    await admin.act({ type: 'book', booking: { ...south, link: west.link, day: '2026-11-06' } }, 400)
    await admin.act({ type: 'book', booking: south, secondCourt: 'east' }, 400)
    const s = (await admin.act({ type: 'book', booking: south })).game!
    await admin.act({ type: 'edit', game: s, booking: { ...east, court: ' EAST ' } }, 400)
    await admin.act({ type: 'edit', game: w, booking: west, secondCourt: 'South' }, 400)
    await admin.act({ type: 'remove', game: w })
    await admin.act({ type: 'remove', game: s })
    h.advance(11 * HOUR)
    const rows = [
      { booking: west, slots: ids.slice(0, 4), score },
      { booking: east, slots: ids.slice(3, 7), score },
    ]
    await admin.act({ type: 'history', rows }, 400)
    assert.equal((await group()).games.filter((m) => !m.cancelled).length, 0)
    const csv = exportCSV(g, [
      { ...g.games[0], ...west, slots: rows[0].slots, score },
      { ...g.games[0], ...east, slots: rows[1].slots, score },
    ])
    assert.throws(() => parseCSV(csv, { ...g, games: [] }, h.rt.now!()), /Duplicate match/)
    await admin.act({ type: 'history', rows: [rows[0]] })
    await admin.act({ type: 'history', rows: [rows[1]] }, 400)
    await admin.act({ type: 'history', rows: [{ ...rows[1], slots: ids.slice(4) }] })
  } finally {
    h.db.close()
  }
})
test('last-minute corrections cannot seat a player already on the other court', async () => {
  const h = newHost()
  try {
    const { admin, members, ids, group } = await prepare(h)
    const w = (await admin.act({ type: 'book', booking: west })).game!
    const e = (await admin.act({ type: 'book', booking: east })).game!
    for (const p of members.slice(0, 3)) await p.act({ type: 'answer', game: w, yes: true })
    h.advance(10 * HOUR)
    await admin.act({ type: 'played', game: w, slots: ids.slice(0, 4) })
    await admin.act({ type: 'played', game: e, slots: ids.slice(3, 7) }, 400)
    await admin.act({ type: 'played', game: e, slots: ids.slice(4) })
    assert.equal(new Set((await group()).games.flatMap((m) => m.slots)).size, 8)
  } finally {
    h.db.close()
  }
})
