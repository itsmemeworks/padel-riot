import { view } from '../server/mobile.js'
import { loadForNative } from '../server/archive.js'
import { parseScore } from '../shared/csv.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { make } from './host.js'
import { archiveBudget } from '../server/archive.js'
import { addDecade, makeDemo } from '../shared/demo.js'
import { oldClub } from './season.js'
import { changes, PAGE } from '../server/store.js'
import { localTime, shift, history } from '../shared/model.js'
import { verifyRecords, rotation } from '../shared/rotation.js'
import { exportCSV } from '../shared/csv.js'
import { leaderboard } from '../shared/stats.js'
import { readClub } from '../src/history.js'

const tables = ['riot_matches', 'riot_draws', 'riot_photos', 'riot_chats']

for (const n of [89, 90])
  test(
    'Old squad with eight bytes left · ' +
      n +
      ' alerts · last vote and device revocation survive upgrade',
    async () => {
      const { db, group, admin, rt, first, tablet, other, g, members } = await oldClub(79, n)
      try {
        const at = rt.now!()
        const result = await Promise.all([admin.get(), members[1].get()])
        const before = result[0].board!,
          recovered = before.group
        assert.equal(result[1].board!.space, undefined)
        assert.equal(result[1].board!.revision, before.revision)
        assert.equal(recovered.games.length, 79)
        const oldResults = history(g, at),
          newResults = history(recovered, at)
        assert.equal(exportCSV(recovered, newResults), exportCSV(g, oldResults))
        assert.deepEqual(rotation(recovered), rotation(g))
        assert.deepEqual(
          leaderboard(recovered.players, newResults).map((p) => [p.id, p.total, p.wins, p.rate]),
          leaderboard(g.players, oldResults).map((p) => [p.id, p.total, p.wins, p.rate]),
        )
        assert.deepEqual(recovered.cups, g.cups)
        assert.deepEqual(
          recovered.players,
          g.players.map((p) => ({
            ...p,
            courtName: p.name,
            ...(p.id === before.me ? { confirmCourtName: true } : {}),
          })),
        )
        assert.equal(
          result[1].board!.group.players.find((p) => p.id === before.me)?.confirmCourtName,
          undefined,
        )
        assert.ok(recovered.players.every((p) => p.courtName && p.name === p.courtName))
        for (const [i, game] of recovered.games.entries()) {
          assert.equal(game.messageCount, 60)
          const { messageCount: _count, ...rest } = game
          assert.deepEqual(rest, g.games[i])
          assert.ok(await verifyRecords(game.records, recovered.publicKey!))
        }
        for (const [i, t] of tables.entries())
          assert.equal(db.prepare('SELECT count(*) AS n FROM ' + t).get()!.n, [79, 158, 16, 79][i])
        const head = (await rt.store.read(group))!.body
        assert.ok(Buffer.byteLength(head) < 60000)
        assert.ok(!head.includes('data:image') && !head.includes('Thursday Club'))
        const vote = await admin.act({
          type: 'approve',
          game: first.id,
          round: first.review!.at,
          change: false,
        })
        assert.equal(vote.board!.group.games[0].review!.approved.length, 4)
        await admin.post({ op: 'revoke', id: other })
        await tablet.get(group, 403)
        await admin.act({
          type: 'profile',
          name: 'Liv',
          alias: 'L',
          photo: 'data:image/jpeg;base64,/9j/'.padEnd(41000, 'b'),
        })
        assert.equal((await admin.get()).board!.group.games.length, 79)
        assert.equal((await admin.get()).board!.group.players[0].photo?.length, 41000)
      } finally {
        db.close()
      }
    },
  )
test('Interrupted migration rolls back every child row and preserves the old revision', async (t) => {
  const { db, rt, admin, group, first, revision } = await oldClub(3)
  try {
    const before = await rt.store.read(group)
    db.exec(
      "CREATE TRIGGER interrupt_upgrade BEFORE INSERT ON riot_draws BEGIN SELECT RAISE(ABORT,'test interruption'); END;",
    )
    const log = t.mock.method(console, 'error', (..._args: unknown[]) => {})
    await admin.get(group, 500)
    assert.equal(log.mock.callCount(), 1)
    log.mock.restore()
    assert.deepEqual(await rt.store.read(group), before)
    for (const table of tables)
      assert.equal(db.prepare('SELECT count(*) AS n FROM ' + table).get()!.n, 0)
    db.exec('DROP TRIGGER interrupt_upgrade')
    // First authenticated operation may be a POST from an older installed client.
    const updated = await admin.act(
      { type: 'approve', game: first.id, round: first.review!.at, change: false },
      200,
      revision,
    )
    assert.equal(updated.board!.group.games.length, 3)
    assert.equal(updated.board!.group.games[0].review!.approved.length, 4)
    assert.equal(updated.board!.revision, revision + 1)
  } finally {
    db.close()
  }
})
test('Stale batches cannot overwrite a newer match, clear photos or delete the squad', async () => {
  const { db, rt, admin, group, first } = await oldClub(2)
  try {
    const before = (await admin.get()).board!
    await admin.write({ type: 'post', game: first.id, text: 'Still here' }, before.revision)
    const stale = { ...changes(), destroy: true }
    assert.equal(await rt.store.save(group, before.revision, '{}', stale), false)
    const game = (await rt.store.game(group, first.id))!
    assert.equal(
      await rt.store.save(group, before.revision, '{}', {
        ...changes(),
        clearPhotos: true,
        matches: [[game.game, '{}', null, null, null, null]],
      }),
      false,
    )
    assert.deepEqual(await rt.store.game(group, first.id), game)
    const after = (await admin.get()).board!
    assert.equal(after.group.games[0].messages!.at(-1)!.text, 'Still here')
    assert.equal(after.group.players[0].photo, before.group.players[0].photo)
    await admin.post({ op: 'delete', confirm: after.group.name })
    for (const t of tables) assert.equal(db.prepare('SELECT count(*) AS n FROM ' + t).get()!.n, 0)
  } finally {
    db.close()
  }
})
test('Photo and chat resets remove all rows across the archive and invalidate a lagging device', async () => {
  const { db, rt, admin, group, first, g, members } = await oldClub(6)
  try {
    const read = (q: string) => members[1].hit(undefined, q)
    const initial = (await readClub(group, undefined, first.id, false, undefined, rt.now!(), read))
      .board!
    assert.equal(initial.group.games[0].messages?.length, 60)
    assert.ok(initial.group.players[0].photo)
    const off = await admin.act({
      type: 'prefs',
      name: g.name,
      settings: { ...g.settings, photos: false, chat: false },
    })
    assert.equal(off.board!.space!.photoBytes + off.board!.space!.chatBytes, 0)
    await admin.act({ type: 'prefs', name: g.name, settings: g.settings })
    const refreshed = (await readClub(group, initial, undefined, false, undefined, rt.now!(), read))
      .board!
    assert.ok(refreshed.group.games.every((m) => !m.messages && !m.seen && !m.messageCount))
    assert.ok(refreshed.group.players.every((p) => !p.photo))
    assert.equal((await rt.store.chats(group)).length, 0)
    assert.equal((await rt.store.photos(group)).length, 0)
    assert.equal((await rt.store.draws(group)).length, 12)
  } finally {
    db.close()
  }
})
test('Pagination handles a simultaneous reaction, duplicate import and single-match deltas', async () => {
  const { db, squad, rt } = make()
  try {
    const { admin, group } = await squad(5)
    let owner = (await admin.get()).board!
    const slots = owner.group.order.slice(0, 4)
    const setup = { time: '17:00', court: '3', minutes: 90, venue: 'Local', link: '' }
    const row = (i: number) => ({
      booking: { ...setup, day: shift(localTime(rt.now!()).day, -1 - i) },
      slots,
      score: {
        sets: [
          [6, 4],
          [6, 0],
        ] as [number, number][],
        timed: false,
        tiebreak: false,
      },
    })
    const batches = new Set<string>()
    for (let k = 0; k < 3; k++) {
      const reply = await admin.write(
        { type: 'history', rows: Array.from({ length: 100 }, (_, i) => row(k * 100 + i)) },
        owner.revision + k,
      )
      assert.ok(reply.importBatch)
      batches.add(reply.importBatch)
    }
    assert.equal(batches.size, 3)
    const revision = owner.revision + 3
    await admin.write({ type: 'history', rows: [row(360), row(1)] }, revision, 400)
    assert.equal(await rt.store.revision(group), revision)
    let calls = 0,
      id = ''
    const read = async (query: string) => {
      const r = await admin.hit(undefined, query)
      assert.ok(r.board!.group.games.length <= PAGE)
      assert.ok(!JSON.stringify(r).includes('privateKey'))
      if (++calls === 1) {
        id = r.board!.group.games[0].id
        await admin.write({ type: 'react', game: id, emoji: '🔥' }, revision)
      }
      return r
    }
    owner = (await readClub(group, undefined, undefined, false, undefined, rt.now!(), read)).board!
    assert.equal(calls, 2)
    assert.equal(owner.group.games.length, 300)
    for (const batch of batches)
      assert.equal(owner.group.games.filter((m) => m.importBatch === batch).length, 100)
    assert.equal(new Set(owner.group.games.map((m) => m.id)).size, 300)
    assert.equal(owner.revision, revision + 1)
    const old = owner.group.games.at(-1)!
    const opened = (await readClub(group, owner, old.id, false, undefined, rt.now!(), read)).board!
    assert.equal(opened.group.games.at(-1)!.records.length, 1)
    assert.ok(await verifyRecords(opened.group.games.at(-1)!.records, opened.group.publicKey!))
    await admin.write({ type: 'post', game: id, text: 'Still playing?' }, owner.revision)
    const r = await admin.hit(undefined, '?group=' + group + '&sync=2&after=' + owner.revision)
    assert.equal(r.board!.group.games.length, 1)
    assert.equal(r.board!.group.games[0].messageCount, 1)
    assert.ok(!JSON.stringify(r).includes('Still playing?'))
    assert.equal(r.sync!.photos, false)
    const again = (await readClub(group, opened, id, false, undefined, rt.now!(), read)).board!
    assert.equal(again.group.games.find((m) => m.id === id)!.messages![0].text, 'Still playing?')
    assert.equal(again.group.games.at(-1)!.records.length, 0)
  } finally {
    db.close()
  }
})

test('An optional host allowance protects reviews and recovery, including on the first write after upgrade', async () => {
  const { rt, db, admin, first, group, members, revision, other, tablet } = await oldClub()
  try {
    assert.equal(archiveBudget(''), undefined)
    assert.throws(() => archiveBudget('0'))
    rt.archiveBudget = archiveBudget('1')
    const upload = {
      type: 'profile',
      name: 'Liv',
      alias: 'L',
      photo: 'data:image/jpeg;base64,/9j/'.padEnd(41000, 'b'),
    } as const
    const error = await admin.write(upload, revision, 400)
    assert.match(error.error!, /reserved/)
    assert.equal(await rt.store.revision(group), revision)
    const board = (await admin.get()).board!
    assert.equal(board.archiveBudget, 1000000)
    assert.equal((await members[1].get()).board!.archiveBudget, undefined)
    await admin.write(upload, board.revision, 400)
    await admin.write(
      { type: 'post', game: first.id, text: 'A longer message '.repeat(8) },
      board.revision,
      400,
    )
    assert.equal(await rt.store.revision(group), board.revision)
    await admin.write(
      { type: 'approve', game: first.id, round: first.review!.at, change: false },
      board.revision,
    )
    await admin.post({ op: 'revoke', id: other })
    await tablet.get(group, 403)
    assert.ok((await admin.post({ op: 'issue', kind: 'recovery' })).token)
    await admin.act({ ...upload, photo: '' })
    const after = (await admin.get()).board!
    assert.equal(after.group.games.length, 79)
    assert.ok(after.group.games[0].review!.acceptedAt)
    assert.ok(after.space!.photoBytes < board.space!.photoBytes)
    assert.equal(after.group.players[0].photo, undefined)
  } finally {
    db.close()
  }
})
test('Expanding the demo preserves bookings, works once and never changes a live squad', () => {
  const at = Date.parse('2028-02-29T18:00:00Z')
  const { group: g } = makeDemo(at)
  const initial = structuredClone(g)
  addDecade(g, at)
  addDecade(g, at)
  assert.equal(history(g, at).length, 1040)
  assert.equal(new Set(g.games.map((m) => m.id)).size, g.games.length)
  assert.deepEqual(
    g.games.filter((m) => !m.id.startsWith('decade-')),
    initial.games,
  )
  assert.deepEqual(g.cups, initial.cups)
  initial.id = 'live'
  const copy = structuredClone(initial)
  addDecade(initial, at)
  assert.deepEqual(initial, copy)
})

test('player and native profiles count declined games without returning stripped replies', async () => {
  const { squad, rt, advance, db } = make()
  try {
    const { group, admin, members } = await squad(5)
    for (const day of ['2026-11-05', '2026-11-06']) {
      const game = (
        await admin.act({
          type: 'book',
          booking: { day, time: '19:00', minutes: 90, link: '', court: '1', venue: 'North' },
        })
      ).game!
      for (const [i, p] of members.entries()) await p.act({ type: 'answer', game, yes: i !== 4 })
      await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
      await admin.act({ type: 'pair', game })
      advance(11 * 3600_000)
      await admin.act({ type: 'score', game, score: parseScore('6-1 6-4') })
      advance(13 * 3600_000)
    }
    const board = (await members[4].get()).board!
    const who = board.me
    const page = (await admin.hit(undefined, '?group=' + group + '&sync=2&visits=' + who)).board!
    assert.ok(page.group.games.every((m) => Object.keys(m.answers).length === 0))
    assert.equal(page.away?.[who]?.all, 2)
    assert.equal(page.away?.[who]?.['30'], 2)
    assert.deepEqual(Object.keys(page.away!), [who])
    assert.equal((await admin.hit(undefined, '?group=' + group + '&sync=2')).board?.away, undefined)
    const projection = await loadForNative(
      rt.store,
      board.group,
      new URL('https://example.test/?stats=1'),
      board.now,
    )
    assert.ok(board.group.games.every((m) => Object.keys(m.answers).length === 0))
    const season = view({ ...board, ...projection }, 0, 24, true, true).season!
    assert.equal(season.visits.all[season.roster.findIndex((p) => p.id === who)].away, 2)
    advance(31 * 86400000)
    const fresh = (
      await admin.hit(undefined, '?group=' + group + '&sync=2&after=' + page.revision + '&visits=' + who)
    ).board!
    assert.equal(fresh.away?.[who]?.['30'], 0)
    assert.equal(fresh.away?.[who]?.all, 2)
  } finally {
    db.close()
  }
})
