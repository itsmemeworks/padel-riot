import { test } from 'node:test'
import assert from 'node:assert/strict'
import { make } from './host.js'
import { HOUR, localTime } from '../shared/model.js'
import { readClub } from '../src/history.js'

const day = 24 * HOUR
async function fixture() {
  const h = make()
  const { admin, members, group } = await h.squad()
  const slots = await Promise.all(members.slice(0, 4).map(async (c) => (await c.get()).board!.me))
  const booking = { minutes: 90, venue: 'Test', court: 'One', link: '' }
  const score = {
    sets: [
      [6, 3],
      [6, 4],
    ] as [number, number][],
    timed: false,
    tiebreak: false,
  }
  const rows = [1, 2, 3, 4].map((n) => ({
    slots,
    score,
    booking: { ...booking, ...localTime(h.rt.now!() - n * day) },
  }))
  await admin.act({ type: 'history', rows })
  const old = (await admin.get()).board!.group.games
  const user = members[1],
    reader = members[2]
  const post = async (n: number, text: string) => user.act({ type: 'post', game: old[n].id, text })
  for (const i of old.keys()) await post(i, 'Testing a rally ' + i + ' 🎾')
  const id = (
    await admin.act({ type: 'book', booking: { ...booking, ...localTime(h.rt.now!() + day) } })
  ).game!
  await user.act({ type: 'post', game: id, text: 'Still open' })
  const plan = async (days: number) => (await admin.post({ op: 'storage', days })).storage!
  const total = () =>
    h.db
      .prepare('SELECT coalesce(sum(length(cast(body AS BLOB))),0) AS n FROM riot_chats WHERE squad=?')
      .get(group)!.n
  const count = () => h.db.prepare('SELECT count(*) AS n FROM riot_chats WHERE squad=?').get(group)!.n
  const read = (q: string) => reader.hit(undefined, q)
  return { ...h, group, admin, old, user, reader, read, plan, post, total, count }
}
test('Chat retention needs a current organiser preview and protects recent, open and reported threads', async () => {
  const { db, group, admin, user, old, reader, read, plan, post, total, count, advance, rt } =
    await fixture()
  try {
    assert.equal(count(), 5)
    assert.equal((await plan(90)).count, 0)
    advance(91 * day)
    const first = await plan(90)
    assert.equal(first.count, 4)
    assert.equal((await plan(365)).count, 0)
    await user.post({ op: 'storage', days: 90 }, 400)
    await user.post({ op: 'storage', days: 90, apply: first }, 400)
    await admin.post({ op: 'storage', days: 365, apply: first }, 409)
    await admin.post({ op: 'storage', days: 90, apply: { ...first, count: 1 } }, 409)
    advance(6 * 60_000)
    await admin.post({ op: 'storage', days: 90, apply: first }, 409)
    const before = await plan(90)
    await post(1, 'How was that point even legal?')
    await admin.post({ op: 'storage', days: 90, apply: before }, 409)
    const game = old[2].id
    const message = (await reader.get()).board!.group.games.find((m) => m.id === game)!.messages![0]
    await reader.act({ type: 'reportPost', game, message: message.id })
    const prepared = await plan(90)
    assert.equal(prepared.count, 2)
    const loaded = (await readClub(group, undefined, old[0].id, false, undefined, rt.now!(), read))
      .board!
    assert.equal(loaded.group.games.find((m) => m.id === old[0].id)!.messages!.length, 1)
    assert.equal(count(), 5)
    await admin.post({ op: 'storage', days: 90, apply: prepared })
    const fresh = (await admin.get()).board!
    assert.equal(fresh.group.retainDays, 90)
    assert.equal(fresh.space?.chatBytes, total())
    assert.equal(count(), 3)
    const after = await readClub(group, loaded, old[0].id, false, undefined, rt.now!(), read)
    assert.equal(after.sync?.after, 0)
    const games = after.board!.group.games
    assert.equal(games.length, 5)
    assert.equal(games.filter((m) => m.score).length, 4)
    assert.ok(!games.find((m) => m.id === old[0].id)!.messages?.length)
    assert.equal(games.find((m) => m.id === game)!.messageCount, 1)
    assert.equal(games.find((m) => m.id === old[1].id)!.messageCount, 2)
    assert.ok(!games.find((m) => m.id === old[3].id)!.messageCount)
    // Leave the chat idle for 400 days while both devices still open
    // their squad. Each visit stays within the 180-day session lifetime.
    for (let visit = 0; visit < 4; visit++) {
      advance(100 * day)
      await admin.get()
      await user.get()
    }
    assert.equal(count(), 3)
    await post(1, 'New season?')
    assert.equal(count(), 2)
    assert.equal((await admin.get()).board!.space?.chatBytes, total())
    await admin.post({ op: 'storage', days: 0, apply: await plan(0) })
    advance(100 * day)
    await post(0, 'Rematch')
    assert.equal(count(), 3)
    assert.equal((await admin.get()).board!.group.retainDays, undefined)
  } finally {
    db.close()
  }
})
