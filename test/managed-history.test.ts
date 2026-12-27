import assert from 'node:assert/strict'
import test from 'node:test'
import { oldClub, season } from './season.js'
import { view } from '../server/mobile.js'
import { make } from './host.js'
import { readClub } from '../src/history.js'
import { history, type Group } from '../shared/model.js'
import { leaderboard } from '../shared/stats.js'
import { decode, encode, track, type Archive } from '../server/archive.js'

test('Hosted squads expose no disk settings, even with a legacy host allocation', async () => {
  const h = make(':memory:', 8)
  try {
    h.rt.publicBeta = true
    h.rt.archiveBudget = 16_000_000
    const { admin } = await h.squad(4, true)
    const b = (await admin.get()).board!
    assert.equal(b.space, undefined)
    assert.equal(b.archiveBudget, undefined)
    assert.equal(view(b).space, undefined)
    assert.equal(view(b).archiveBudget, undefined)
  } finally {
    h.db.close()
  }
})

test('An existing hosted squad keeps its seasons, photos, chat and writes past the former allowance and each uplift', async () => {
  const { rt, db, admin, group, first } = await oldClub()
  try {
    await admin.get()
    const at = rt.now!()
    const fixtures = 79 + 80 * 14
    for (let offset = 79; offset < fixtures; offset += 80) {
      const row = (await rt.store.read(group))!
      const draft = decode<{ group: Group; privateKey: JsonWebKey; archive: Archive }>(row.body)
      const collect = track(draft)
      await season(draft.group, draft.privateKey, at, 80, offset)
      for (const game of draft.group.games)
        for (const note of game.messages!) note.text = note.text.padEnd(360, '!')
      draft.archive.allowance = 32_000_000
      const delta = collect(row.rev + 1)
      assert.ok(await rt.store.save(group, row.rev, encode(draft), delta))
    }
    const before = (await rt.store.read(group))!
    const bytes = decode<{ group: Group; archive: Archive }>(before.body).archive.space.chatBytes
    assert.ok(bytes > 32_000_000)
    rt.archiveBudget = 16_000_000
    rt.publicBeta = true
    const page = async () => (await admin.hit(undefined, '?group=' + group + '&sync=2')).board!
    const b = await page()
    assert.equal(b.revision, before.rev)
    const read = async () => {
      const g = (
        await readClub(group, undefined, undefined, false, undefined, at, (q) => admin.hit(undefined, q))
      ).board!.group
      const games = history(g, at)
      assert.equal(g.games.length, fixtures)
      return leaderboard(g.players, games).map((x) => [x.id, x.wins, x.total, x.rate])
    }
    const stats = await read()
    await admin.write(
      {
        type: 'profile',
        name: 'Liv',
        alias: 'L',
        photo: 'data:image/jpeg;base64,/9j/'.padEnd(41000, 'j'),
      },
      b.revision,
    )
    await admin.write(
      { type: 'post', game: first.id, text: 'Same time next week?' },
      (await page()).revision,
    )
    const end = await page()
    assert.equal(end.revision, before.rev + 2)
    assert.equal(end.space, undefined)
    assert.equal(end.archiveBudget, undefined)
    const persisted = decode<{
      group: Group
      archive: Archive
    }>((await rt.store.read(group))!.body)
    assert.equal(persisted.archive.space.matches, fixtures)
    assert.ok(persisted.archive.space.chatBytes > 32_000_000)
    assert.deepEqual(await read(), stats)
    assert.equal(
      db.prepare('SELECT count(*) AS n FROM riot_matches WHERE squad=?').get(group)!.n,
      fixtures,
    )
    // The legacy unpaged response guard remains independent of disk policy.
    assert.match((await admin.get(group, 400)).error!, /Reload/)
  } finally {
    db.close()
  }
})
