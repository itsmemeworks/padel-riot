import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { make } from './host.js'
import { HOUR, kickoff } from '../shared/model.js'
import { windowFor, windowMs } from '../shared/standby.js'
import { verifyRecords } from '../shared/rotation.js'
const date = {
  day: '2026-11-05',
  time: '14:00',
  minutes: 90,
  venue: 'West Wall',
  court: 'Court 8',
  link: '',
  timeZone: 'Europe/London',
}
const at = kickoff(date) - 4 * HOUR
async function prepare(h: ReturnType<typeof make>, cup = false, cutoff: 0 | 30 | 60 = 0) {
  const { members, admin } = await h.squad(7)
  if (cup) await admin.act({ type: 'cup', title: 'Winter', format: 'mini' })
  const game = (await admin.act({ type: 'book', booking: date })).game!
  const clients: Record<string, typeof admin> = {}
  for (const c of members) {
    const reply = await c.act({ type: 'answer', game, yes: true })
    clients[reply.board!.me] = c
  }
  const get = async () => (await admin.get()).board!.group.games.find((m) => m.id === game)!
  await admin.act({ type: 'lock', game, mode: 'rotation', friendly: !cup, cutoff })
  await admin.act({ type: 'pair', game })
  const { slots, waiting } = await get()
  const bench = waiting.map((id) => clients[id])
  await bench[0].act({ type: 'predict', game, sets: [2, 0] })
  return { game, admin, slots, waiting, get, clients, bench }
}
test('timed reserves opt in and expire in locked order. Concurrent acceptance fills one seat and keeps the Cup', async () => {
  const h = make()
  try {
    const { game, admin, slots, waiting, get, clients, bench } = await prepare(h, true)
    for (const c of [...bench].reverse()) await c.act({ type: 'standby', game, willing: true })
    await clients[slots[1]].act({ type: 'answer', game, yes: false })
    const m = await get()
    assert(m.cup)
    assert.equal(m.slots[1], '')
    assert.deepEqual(m.predictions, {})
    const first = windowFor(m, at)!
    assert.equal(first.id, waiting[0])
    const accept = { type: 'acceptReserve' as const, game, offer: first.key }
    await bench[1].act(accept, 400)
    h.advance(windowMs)
    const next = windowFor(await get(), at + windowMs)!
    assert.equal(next.id, waiting[1])
    await bench[0].act(accept, 400)
    const r = await Promise.allSettled([bench[1].act(accept), bench[1].act(accept)])
    assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1)
    const updated = await get()
    assert.deepEqual(
      updated.slots,
      slots.map((id, i) => (i === 1 ? waiting[1] : id)),
    )
    assert.equal(updated.cup, m.cup)
    assert.equal(updated.records.length, 4)
    assert.equal(updated.reserve!.offer, undefined)
    assert(await verifyRecords(updated.records, (await admin.get()).board!.group.publicKey!))
    await admin.act({ type: 'pair', game }, 400)
  } finally {
    h.db.close()
  }
})
test('declining advances to the next willing reserve. Cut-off is enforced on the server', async () => {
  const h = make()
  try {
    const { game, slots, get, clients, bench, waiting } = await prepare(h, false, 30)
    for (const c of bench) await c.act({ type: 'standby', game, willing: true })
    h.advance(HOUR * 3.5 - 60000)
    await clients[slots[2]].act({ type: 'answer', game, yes: false })
    const first = windowFor(await get(), at + HOUR * 3.5 - 1)!
    assert.equal(first.until, at + HOUR * 3.5)
    await bench[0].act({ type: 'standby', game, willing: false })
    const next = windowFor(await get(), first.until - 1)!
    assert.equal(next.id, waiting[1])
    h.advance(60000)
    await bench[1].act({ type: 'acceptReserve', offer: next.key, game }, 400)
    assert.equal(windowFor(await get(), first.until), undefined)
    assert.equal((await get()).slots[2], '')
  } finally {
    h.db.close()
  }
})
test('a no-show requires a named reserve and exact second confirmation. Receipt is permanent and predictions clear', async () => {
  const h = make()
  try {
    const { game, admin, slots, waiting, get, clients, bench } = await prepare(h)
    const sub = { type: 'swap' as const, game, seat: 1, to: waiting[0], reason: 'absent' as const }
    const actor = clients[slots[0]]
    await actor.act(sub, 400)
    h.advance(4 * HOUR)
    await actor.act(sub)
    const proposal = (await get()).swap!
    const action = { type: 'confirmSwap' as const, game, request: proposal.id, accept: true }
    await actor.act(action, 400)
    await bench[1].act(action, 400)
    await bench[0].act({ ...action, request: 'invalid' }, 400)
    await bench[0].act(action)
    const m = await get()
    assert.deepEqual(
      m.slots,
      slots.map((p, i) => (i === 1 ? waiting[0] : p)),
    )
    assert.deepEqual(m.predictions, {})
    assert.equal(m.records.at(-1)!.swap!.confirmedBy, waiting[0])
    const key = (await admin.get()).board!.group.publicKey!
    assert(await verifyRecords(m.records, key))
    m.records.at(-1)!.swap!.reason = 'delay'
    assert(!(await verifyRecords(m.records, key)))
    await actor.act({ ...sub, to: waiting[1] }, 400)
    await actor.act({
      type: 'score',
      game,
      score: {
        sets: [
          [6, 1],
          [6, 4],
        ],
        timed: false,
        tiebreak: false,
      },
    })
    await bench[0].act(action, 400)
    await actor.act(sub, 400)
  } finally {
    h.db.close()
  }
})
