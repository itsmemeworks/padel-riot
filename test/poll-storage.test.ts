import { test } from 'node:test'
import assert from 'node:assert/strict'
import { make } from './host.js'
import { shift } from '../shared/model.js'
import { localAPI } from '../server/mobile.js'
import { decode } from '../server/archive.js'
import { changes } from '../server/store.js'
import { digest } from '../server/api.js'

const booking = { venue: 'Court', court: '1', day: '2026-11-08', time: '19:30', minutes: 90, link: '' }

test('the demo reuses a public sample for equivalent queries, never between sizes or minutes', async () => {
  const h = make()
  try {
    const fetchDemo = async (search = '') => {
      const response = await localAPI(new Request('https://squad.example/api/demo?' + search), h.rt)
      assert.equal(response.status, 200)
      assert(!response.headers.has('set-cookie'))
      assert.match(response.headers.get('cache-control')!, /no-store/)
      return digest(await response.text())
    }
    const first = await fetchDemo('players=6')
    h.advance(1000)
    assert.equal(await fetchDemo('players=oops&unused=not-the-cache-key&rounds=28'), first)
    assert.notEqual(await fetchDemo('players=4'), first)
    const cup = await fetchDemo('cup=full&rounds=1')
    assert.notEqual(cup, first)
    assert.notEqual(await fetchDemo('cup=mini&rounds=1'), cup)
    assert.notEqual(await fetchDemo('cup=full&rounds=2'), cup)
    h.advance(60_000)
    assert.notEqual(await fetchDemo(), first)
  } finally {
    h.db.close()
  }
})
test('demo hits count even for warm entries and the limit resets per visitor each minute', async () => {
  const h = make()
  try {
    const call = async (ip: string) => {
      const res = await localAPI(new Request('https://squad.example/api/demo'), { ...h.rt, ip })
      await res.body?.cancel()
      return res.status
    }
    const a = '192.0.2.10'
    for (let i = 0; i < 60; i++) assert.equal(await call(a), 200)
    assert.equal(await call(a), 429)
    assert.equal(await call('192.0.2.11'), 200)
    h.advance(60_000)
    assert.equal(await call(a), 200)
  } finally {
    h.db.close()
  }
})
test('date ranges and proposed times share eight slots, with room for votes, closure and expiry', async () => {
  const h = make()
  try {
    const { admin, members } = await h.squad(4)
    const first = (await admin.act({ type: 'findGame', from: '2026-11-06', to: '2026-11-06' })).windowId!
    for (let n = 0; n < 7; n++)
      await admin.act({ type: 'ask', booking: { ...booking, time: '1' + n + ':00' } })
    const more = { type: 'findGame' as const, from: '2026-11-09', to: '2026-11-09' }
    const extra = { type: 'ask' as const, booking }
    for (const action of [more, extra])
      assert.match((await members[1].act(action, 400)).error!, /eight/i)
    await members[2].act({
      type: 'windowVote',
      poll: first,
      choices: ['2026-11-06-eve'],
      previous: null,
    })
    const slot = (await admin.get()).board!.group.polls![0].id
    await admin.act({ type: 'closePoll', poll: slot })
    await members[1].act(more)
    h.advance(48 * 3600_000)
    await admin.act(extra)
    assert.equal((await admin.get()).board!.group.windows!.length, 1)
  } finally {
    h.db.close()
  }
})
test('members migrate legacy polls once, concurrent writes keep both ballots and a stale write cannot clear them', async () => {
  const h = make()
  try {
    const { admin, group, members } = await h.squad(4)
    const from = '2026-11-07'
    const windowId = (await admin.act({ type: 'findGame', from, to: from, choices: [from + '-am'] }))
      .windowId!
    await admin.act({ type: 'ask', booking })
    const { polls, windows } = (await admin.get()).board!.group
    const row = (await h.rt.store.read(group))!
    const old = JSON.parse(row.body)
    assert(!('polls' in old.club || 'windows' in old.club))
    // Restore an earlier inline format and exercise the first read after upgrading.
    delete old.availabilityBytes
    old.club.polls = polls
    old.club.windows = windows
    h.db.prepare('DELETE FROM riot_availability WHERE squad=?').run(group)
    h.db.prepare('UPDATE riot_groups SET body=? WHERE id=?').run(JSON.stringify(old), group)
    const [one, two] = await Promise.all([admin.get(), members[1].get()])
    assert.deepEqual(one.board!.group.polls, polls)
    assert.deepEqual(two.board!.group.windows, windows)
    const migrated = (await h.rt.store.read(group))!
    assert.equal(migrated.rev, row.rev + 1)
    assert.equal(decode(migrated.body).group.windows, undefined)
    assert.equal(decode(migrated.body).group.polls, undefined)
    const poll = polls![0].id
    await members[1].act({ type: 'windowVote', poll: windowId, choices: [from + '-pm'], previous: null })
    await members[2].act({ type: 'vote', poll, yes: true })
    const stale = { ...changes(), availability: null }
    assert.equal(await h.rt.store.save(group, migrated.rev, migrated.body, stale), false)
    const g = (await admin.get()).board!.group
    assert.equal(Object.keys(g.windows![0].votes).length, 2)
    assert.equal(Object.keys(g.polls![0].votes).length, 1)
    await admin.act({ type: 'closePoll', poll })
    await admin.act({ type: 'closePoll', poll: windowId })
    assert(!h.db.prepare('SELECT * FROM riot_availability WHERE squad=?').get(group))
  } finally {
    h.db.close()
  }
})

test('a large pre-upgrade header loses the ballot payload without dropping a single open date range', async () => {
  const h = make()
  try {
    const { admin, group } = await h.squad(4)
    const row = (await h.rt.store.read(group))!
    const old = JSON.parse(row.body)
    const players = (await admin.get()).board!.group.players
    const windows = Array.from({ length: 30 }, (_, i) => {
      const from = shift(booking.day, i)
      const choices = Array.from({ length: 15 }, (_, n) => shift(from, n)).flatMap((day) =>
        ['-am', '-pm', '-eve'].map((slot) => day + slot),
      )
      return {
        id: crypto.randomUUID(),
        by: players[0].id,
        from,
        to: shift(from, 14),
        timeZone: 'Europe/London',
        votes: Object.fromEntries(players.map((p) => [p.id, choices])),
      }
    })
    old.club.windows = windows
    h.db.prepare('UPDATE riot_groups SET body=? WHERE id=?').run(JSON.stringify(old), group)
    assert.deepEqual((await admin.get()).board!.group.windows, windows)
    const next = (await h.rt.store.read(group))!
    assert(next.body.length < row.body.length + 128)
    assert(JSON.stringify(old).length - next.body.length > 67_000)
    assert.match((await admin.act({ type: 'ask', booking }, 400)).error!, /eight/i)
    await admin.act({ type: 'closePoll', poll: windows[0].id })
    assert.deepEqual((await admin.get()).board!.group.windows, windows.slice(1))
  } finally {
    h.db.close()
  }
})
