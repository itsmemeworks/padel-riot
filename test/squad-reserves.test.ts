import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { make } from './host.js'
import { HOUR, kickoff } from '../shared/model.js'
import { view } from '../server/mobile.js'
import { nextChange } from '../shared/clock.js'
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
async function prepare(
  h: ReturnType<typeof make>,
  cup = false,
  cutoff: 0 | 30 | 60 = 0,
  booking = date,
) {
  const { members, admin } = await h.squad(7)
  if (cup) await admin.act({ type: 'cup', title: 'Winter', format: 'mini' })
  const game = (await admin.act({ type: 'book', booking })).game!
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

test('an organiser can move a rained-off Cup night without drawing the four or teams again', async () => {
  const h = make()
  try {
    const { game, admin, bench, get } = await prepare(h, true)
    const prior = await get()
    const edit = { type: 'edit' as const, game, booking: { ...date, day: '2026-11-12' } }
    const next = { ...edit, booking: { ...date, day: '2026-11-19' } }
    await bench[0].act(edit, 400)
    await admin.act(edit)
    h.advance(7 * 24 * HOUR + 5 * HOUR)
    await admin.act(next)
    const moved = await get()
    assert.equal(moved.starts, kickoff(next.booking))
    assert.ok(prior.cup)
    for (const field of [
      'cup',
      'slots',
      'answers',
      'paired',
      'waiting',
      'predictions',
      'records',
    ] as const)
      assert.deepEqual(moved[field], prior[field], field)
    assert(await verifyRecords(moved.records, (await admin.get()).board!.group.publicKey!))
    await admin.act({ type: 'pair', game }, 400)
    await admin.act(edit, 400)
    await admin.act({ type: 'lock', game, mode: 'lottery', friendly: false }, 400)
  } finally {
    h.db.close()
  }
})

test('a new Cup date replaces stale reserve offers', async () => {
  const h = make()
  try {
    const { game, admin, bench, slots, clients, get } = await prepare(h, true)
    await bench[0].act({ type: 'standby', game, willing: true })
    await clients[slots[0]].act({ type: 'answer', game, yes: false })
    const old = windowFor(await get(), at)!
    assert.ok(old)
    await admin.act({ type: 'edit', game, booking: { ...date, day: '2026-11-12' } })
    const fresh = windowFor(await get(), at)!
    assert.ok(fresh)
    assert.notEqual(fresh.key, old.key)
    await bench[0].act({ type: 'acceptReserve', game, offer: old.key }, 400)
    await bench[0].act({ type: 'acceptReserve', game, offer: fresh.key })
    assert.equal((await get()).slots[0], fresh.id)
  } finally {
    h.db.close()
  }
})

test('cancelling a locked Cup booking releases its place in the same season', async () => {
  const h = make()
  try {
    const { game, admin, slots, clients, get, bench } = await prepare(h, true)
    const season = (await get()).cup
    for (const id of slots) await clients[id].act({ type: 'answer', game, yes: false })
    await bench[0].act({ type: 'remove', game }, 400)
    await admin.act({ type: 'remove', game })
    const replacement = (await admin.act({ type: 'book', booking: date })).game!
    for (const c of Object.values(clients)) await c.act({ type: 'answer', game: replacement, yes: true })
    const g = (await admin.act({ type: 'lock', game: replacement, mode: 'rotation', friendly: false }))
      .board!.group
    assert.ok(season)
    assert.equal(g.cups[0].id, season)
    assert.equal(g.cups[0].closed, undefined)
    assert.deepEqual(
      g.games.filter((x) => x.cup === season && !x.cancelled).map((x) => x.id),
      [replacement],
    )
  } finally {
    h.db.close()
  }
})

test('a locked friendly cannot be rescheduled and an existing Cup result cannot be deleted', async () => {
  for (const cup of [false, true]) {
    const h = make()
    try {
      const { game, admin, clients, slots } = await prepare(h, cup)
      const edit = { type: 'edit' as const, game, booking: { ...date, day: '2026-11-12' } }
      if (!cup) await admin.act(edit, 400)
      else {
        h.advance(5 * HOUR)
        await clients[slots[0]].act({
          type: 'score',
          game,
          score: {
            sets: [
              [6, 2],
              [6, 4],
            ],
            timed: false,
            tiebreak: false,
          },
        })
        await admin.act(edit, 400)
        await admin.act({ type: 'remove', game }, 400)
      }
    } finally {
      h.db.close()
    }
  }
})

test('night withdrawal holds the first place until breakfast, including the short and long nights', async () => {
  for (const [before, day, expected] of [
    ['2026-11-06T01:00Z', '2026-11-06', '2026-11-06T08:30Z'],
    ['2027-03-27T21:50Z', '2027-03-28', '2027-03-28T07:20Z'],
    ['2027-10-30T20:50Z', '2027-10-31', '2027-10-31T08:20Z'],
  ]) {
    const h = make()
    try {
      h.advance(Date.parse(before) - h.rt.now!())
      const { game, slots, clients, get, waiting, bench } = await prepare(h, false, 0, { ...date, day })
      for (const c of bench) await c.act({ type: 'standby', game, willing: true })
      await clients[slots[0]].act({ type: 'answer', game, yes: false })
      const open = windowFor(await get(), Date.parse(before))!
      assert.equal(open.until, Date.parse(expected))
      h.advance(open.until - Date.parse(before) - 60000)
      const renewed = windowFor(await get(), h.rt.now!())!
      assert.equal(renewed.id, waiting[0])
      await bench[0].act({ type: 'acceptReserve', game, offer: renewed.key })
      assert.equal((await get()).slots[0], waiting[0])
    } finally {
      h.db.close()
    }
  }
})
test('a vacancy several days out gives the first willing reserve an hour, even after another opts in', async () => {
  const h = make()
  try {
    const { game, slots, clients, get, waiting, bench } = await prepare(h, false, 0, {
      ...date,
      day: '2026-11-08',
    })
    await bench[1].act({ type: 'standby', game, willing: true })
    await clients[slots[1]].act({ type: 'answer', game, yes: false })
    h.advance(HOUR / 2)
    await bench[0].act({ type: 'standby', game, willing: true })
    const mine = windowFor(await get(), h.rt.now!())!
    assert.equal(mine.id, waiting[1])
    assert.equal(mine.until, at + HOUR)
    assert.equal(windowFor(await get(), at + HOUR)?.id, waiting[0])
  } finally {
    h.db.close()
  }
})
test('after everyone misses, the first willing reserve to accept wins one place. Declining opts out', async () => {
  const h = make()
  try {
    const { game, slots, clients, get, bench, waiting } = await prepare(h)
    for (const c of bench) await c.act({ type: 'standby', game, willing: true })
    await clients[slots[0]].act({ type: 'answer', game, yes: false })
    await bench[2].act({ type: 'standby', game, willing: false })
    const accept = { type: 'acceptReserve' as const, game, offer: (await get()).reserve!.offer!.key }
    h.advance(windowMs)
    await bench[0].act(accept, 400)
    h.advance(windowMs)
    await bench[2].act(accept, 400)
    const replies = await Promise.allSettled([bench[0].act(accept), bench[1].act(accept)])
    assert.equal(replies.filter((r) => r.status === 'fulfilled').length, 1)
    const m = await get()
    assert.ok([waiting[0], waiting[1]].includes(m.slots[0]))
    assert.equal(m.reserve!.offer, undefined)
    assert.equal(m.records.filter((r) => r.kind === 'replacement').length, 2)
  } finally {
    h.db.close()
  }
})

test('the shared clock and mobile views wake former and future reserves, even with a court abroad', async () => {
  const h = make()
  try {
    const { game, slots, clients, bench, get } = await prepare(h, false, 0, {
      ...date,
      day: '2026-11-06',
      timeZone: 'Asia/Tokyo',
      time: '22:00',
    })
    h.advance(13 * HOUR)
    for (const c of bench) await c.act({ type: 'standby', game, willing: true })
    await clients[slots[2]].act({ type: 'answer', game, yes: false })
    const snapshot = async (i: number) =>
      view((await bench[i].get()).board!).matches.find((m) => m.id === game)!.standby!
    const breakfast = Date.parse('2026-11-06T08:30:00Z')
    assert.equal(windowFor(await get(), h.rt.now!())!.until, breakfast)
    assert.equal((await snapshot(0)).until, '17:30')
    assert.equal((await snapshot(1)).next, '17:30')
    h.advance(breakfast - h.rt.now!())
    const elapsed = await snapshot(0)
    assert.equal(elapsed.key, undefined)
    assert.equal(elapsed.queued, true)
    assert.equal(nextChange((await bench[0].get()).board!.group, breakfast), breakfast + windowMs)
    assert.equal(elapsed.refresh, windowMs)
    await bench[1].act({ type: 'standby', game, willing: false })
    assert.equal((await snapshot(0)).key, undefined)
    assert.ok((await snapshot(2)).key)
    h.advance(windowMs)
    assert.equal((await snapshot(0)).shared, true)
    assert.equal((await snapshot(2)).shared, true)
    assert.equal((await snapshot(1)).key, undefined)
    await bench[0].act({ type: 'acceptReserve', game, offer: (await snapshot(0)).key! })
    assert.equal((await get()).slots[2], (await bench[0].get()).board!.me)
  } finally {
    h.db.close()
  }
})

test('before a player gives up their place, preview the actual queue, not a new draw', async () => {
  const h = make()
  try {
    const { game, admin, clients, slots, waiting, bench } = await prepare(h, false, 30)
    const packet = async (id: string) => {
      const board = (await clients[id].get()).board!
      return view(board, 0, 24, false, true).matches.find((m) => m.id === game)!
    }
    assert.equal((await packet(waiting[0])).departure, undefined)
    assert.deepEqual((await packet(slots[0])).departure, { kind: 'idle' })
    await bench[1].act({ type: 'standby', game, willing: true })
    assert.deepEqual((await packet(slots[0])).departure, { kind: 'ask', next: waiting[1] })
    const board = (await admin.get()).board!
    const g = board.group.games.find((m) => m.id === game)!
    const preview = () =>
      view({ ...board, me: slots[0] }, 0, 24, false, true).matches.find((r) => r.id === game)!.departure
    board.now = g.starts - 15 * 60_000
    assert.deepEqual(preview(), { kind: 'closed' })
    delete g.reserve
    assert.deepEqual(preview(), { kind: 'replace', next: waiting[0] })
    g.waiting = []
    assert.deepEqual(preview(), { kind: 'empty' })
    board.now = g.starts
    assert.equal(preview(), undefined)
    await clients[slots[0]].act({ type: 'answer', game, yes: false })
    const changed = (await admin.get()).board!.group.games.find((m) => m.id === game)!
    assert.equal(changed.paired, true)
    assert.deepEqual(changed.slots, ['', ...slots.slice(1)])
    assert.deepEqual(changed.predictions, {})
    assert.equal(changed.reserve?.offer?.queue[0], waiting[1])
  } finally {
    h.db.close()
  }
})

test('a player on court never sees standby or a live offer from a stale reserve queue', async () => {
  const h = make()
  try {
    const { game, clients, slots, bench, waiting } = await prepare(h)
    await bench[0].act({ type: 'standby', game, willing: true })
    await clients[slots[1]].act({ type: 'answer', game, yes: false })
    const b = (await bench[0].get()).board!
    const m = b.group.games.find((m) => m.id === game)!
    assert(windowFor(m, b.now, waiting[0]))
    m.slots[0] = waiting[0]
    // A delayed update can still show this member in both lists.
    assert.equal(windowFor(m, b.now, waiting[0]), undefined)
    assert.equal(view(b, 0, 24, false, true).matches.find((x) => x.id === game)?.standby, undefined)
  } finally {
    h.db.close()
  }
})

test('a timer follows the actual offer over both clock changes and never pauses an open round', async () => {
  const { turnClock, secondsLeft } = await import('../shared/standby.js')
  for (const [evening, morning] of [
    ['2026-03-28T21:50Z', '2026-03-29T07:00Z'],
    ['2026-10-24T20:50Z', '2026-10-25T08:00Z'],
  ]) {
    const t = Date.parse(evening),
      dawn = Date.parse(morning),
      end = dawn + 20 * 60000
    const exclusive = turnClock(t, end, 'Europe/London', false)
    assert.equal(secondsLeft(exclusive, t), 1800)
    assert.equal(secondsLeft(exclusive, t + 3600000), 1200)
    assert.equal(secondsLeft(exclusive, dawn - 1000), 1200)
    assert.equal(secondsLeft(exclusive, dawn + 1), 1200)
    assert.equal(secondsLeft(exclusive, end - 65000), 65)
    assert.equal(secondsLeft(exclusive, end + 2000), 0)
    const alreadyNight = turnClock(t + 3600000, end, 'Europe/London', false)
    assert.equal(secondsLeft(alreadyNight, t + 3600000), 1200)
    assert.equal(secondsLeft(turnClock(t, end, 'Europe/London', true), t), (end - t) / 1000)
    // A real cutoff before breakfast must not promise more time.
    assert.equal(secondsLeft(turnClock(t, dawn - 60000, 'Europe/London', false), dawn - 120000), 60)
    assert.equal(secondsLeft(turnClock(t, t + 60000, 'Europe/London', false), t), 60)
  }
})

test('a focused match shows a clock to its organiser but never grants the offer to them', async () => {
  const h = make()
  try {
    const { game, slots, clients, bench, waiting, admin } = await prepare(h, false, 30)
    for (const c of bench) await c.act({ type: 'standby', game, willing: true })
    const b = (await admin.get()).board!
    await clients[slots[2]].act({ type: 'answer', game, yes: false })
    const state = async (c: typeof admin) => {
      const board = (await c.get()).board!
      return view({ ...board, detail: game }, 0, 24, false, true).matches.find((m) => m.id === game)!
    }
    const owner = await state(admin),
      first = await state(bench[0])
    assert.equal(first.benchWatch?.former, slots[2])
    assert.equal(first.benchWatch?.holder, waiting[0])
    assert.equal(first.benchWatch?.clock?.until, at + windowMs)
    assert(first.standby?.key)
    assert.deepEqual(owner.benchWatch?.order, waiting)
    if (b.me !== waiting[0]) assert.equal(owner.standby?.key, undefined)
    assert(!JSON.stringify(owner.benchWatch).includes(first.standby.key))
    h.advance(windowMs)
    assert.equal((await state(bench[0])).benchWatch?.holder, waiting[1])
    await bench[1].act({ type: 'acceptReserve', game, offer: first.standby.key })
    assert.equal((await state(bench[1])).standby, undefined)
    assert.equal((await state(bench[0])).benchWatch?.clock, undefined)
  } finally {
    h.db.close()
  }
})
