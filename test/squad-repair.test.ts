import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backup, DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { mkdtempSync, rmSync, existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { repair } from '../scripts/riot-restore.js'
import { sqliteStore } from '../server/local.js'
import { HOUR, history, localTime, type Board } from '../shared/model.js'
import { leaderboard } from '../shared/stats.js'
import { verifyRecords } from '../shared/rotation.js'
import { make } from './host.js'

test('Restore one signed result on a clean copy while keeping the second squad’s newer result, chat and access', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'riot-repair-'))
  const before = join(dir, 'backup.sqlite'),
    now = join(dir, 'current.sqlite'),
    out = join(dir, 'restored.sqlite')
  const h = make()
  const table = (b: Board) => leaderboard(b.group.players, history(b.group, h.rt.now!()))
  try {
    const one = await h.squad(),
      two = await h.squad()
    const play = async ({ admin, members }: typeof one) => {
      const booking = {
        ...localTime(h.rt.now!() + HOUR),
        minutes: 90,
        venue: 'The hall',
        court: 'One',
        link: '',
      }
      const game = (await admin.act({ type: 'book', booking })).game!
      for (const p of members) await p.act({ type: 'answer', game, yes: true })
      await admin.act({ type: 'lock', game, mode: 'lottery', friendly: true })
      const b = (await admin.act({ type: 'pair', game })).board!
      const roster = await Promise.all(members.map(async (p) => ({ p, id: (await p.get()).board!.me })))
      const scorer = roster.find((r) => b.group.games[0].slots.includes(r.id))!.p
      h.advance(HOUR)
      await scorer.act({
        type: 'score',
        game,
        score: {
          sets: [
            [6, 3],
            [6, 0],
          ],
          timed: false,
          tiebreak: false,
        },
      })
      h.advance(13 * HOUR)
      await admin.act({ type: 'post', game, text: 'What a match!' })
      return (await admin.get()).board!
    }
    const first = await play(one)
    await backup(h.db, before)
    const second = await play(two)
    assert.equal(history(second.group, h.rt.now!()).length, 1)
    await two.members[4].post({ op: 'leave' })
    const untouched = h.db.prepare('SELECT * FROM riot_groups WHERE id=?').get(two.group)
    h.db.prepare('DELETE FROM riot_matches WHERE squad=?').run(one.group)
    h.db.prepare('DELETE FROM riot_draws WHERE squad=?').run(one.group)
    await backup(h.db, now)
    assert.deepEqual(await repair(before, now, one.group, out), { matches: 1, draws: 2 })
    assert.equal(statSync(out).mode & 0o777, 0o600)
    const result = sqliteStore(out)
    h.rt.store = result.store
    try {
      // Measure the repair before the first authenticated read renews a
      // device that has now been away for 28 simulated hours.
      assert.equal(await result.store.revision(one.group), first.revision + 1)
      const repaired = (await one.admin.get()).board!
      assert.deepEqual(table(repaired), table(first))
      assert.deepEqual(repaired.group.games[0].records, first.group.games[0].records)
      assert.ok(await verifyRecords(repaired.group.games[0].records, repaired.group.publicKey!))
      assert.equal(repaired.revision, first.revision + 2)
      assert.equal(repaired.group.games[0].messages?.[0].text, 'What a match!')
      assert.deepEqual(
        result.db.prepare('SELECT * FROM riot_groups WHERE id=?').get(two.group),
        untouched,
      )
      const upToDate = (await two.members[1].get()).board!
      assert.deepEqual(table(upToDate), table(second))
      assert.deepEqual(upToDate.group.games[0].records, second.group.games[0].records)
      assert.equal(upToDate.group.games[0].messages?.[0].text, 'What a match!')
      await two.members[4].get(two.group, 403)
    } finally {
      result.db.close()
    }
    assert.equal(
      h.db.prepare('SELECT COUNT(*) AS n FROM riot_matches WHERE squad=?').get(one.group)?.n,
      0,
    )
    await assert.rejects(repair(before, now, one.group, out), /EEXIST/)
    const refused = join(dir, 'refused.sqlite')
    await assert.rejects(repair(before, now, two.group, refused), /target squad changed/)
    assert.ok(!existsSync(refused))
    const edited = new DatabaseSync(before)
    try {
      edited
        .prepare(
          "UPDATE riot_draws SET body=json_set(body,'$.signature',replace(hex(zeroblob(44)),'0','x')) WHERE squad=? AND seq=0",
        )
        .run(one.group)
    } finally {
      edited.close()
    }
    await assert.rejects(repair(before, now, one.group, refused), /verification failed|Saved sizes/)
    assert.ok(!existsSync(refused))
  } finally {
    h.db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
