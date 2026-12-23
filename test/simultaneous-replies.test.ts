import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { make } from './host.js'

const booking = { day: '2026-11-05', time: '19:00', minutes: 90, link: '', venue: 'Harbour', court: '4' }
test('sixteen replies arrive on one revision with 15 ms write latency and each lands once', async () => {
  const h = make(':memory:', 16)
  try {
    const { members, admin } = await h.squad(16)
    const game = (await admin.act({ type: 'book', booking })).game!
    const before = (await admin.get()).board!
    const save = h.rt.store.save
    let writes = 0,
      active = 0,
      peak = 0
    h.rt.store.save = async (...args) => {
      peak = Math.max(peak, ++active)
      await wait(15)
      active--
      const ok = await save(...args)
      if (ok) writes++
      return ok
    }
    const results = await Promise.allSettled(
      members.map((p, i) => p.write({ type: 'answer', game, yes: i % 3 !== 0 }, before.revision)),
    )
    assert.ok(peak > 1)
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 16)
    assert.equal(writes, 16)
    const after = (await admin.get()).board!
    assert.equal(after.revision, before.revision + 16)
    const answers = after.group.games.find((m) => m.id === game)!.answers
    assert.equal(Object.keys(answers).length, 16)
    for (const [i, c] of members.entries()) assert.equal(answers[(await c.get()).board!.me], i % 3 !== 0)
  } finally {
    h.db.close()
  }
})

test('only an uncommitted reply may be retried by the app after contention', async () => {
  const h = make()
  try {
    const { admin } = await h.squad(4)
    const game = (await admin.act({ type: 'book', booking })).game!
    const rev = (await admin.get()).board!.revision
    let writes = 0
    h.rt.store.save = async () => {
      writes++
      return false
    }
    const busy = await admin.write({ type: 'answer', game, yes: true }, rev, 409)
    assert.equal(busy.errorCode, 'retryReply')
    assert.ok(writes > 1 && writes <= 16)
    writes = 0
    const post = await admin.write({ type: 'post', game, text: 'Running late' }, rev, 409)
    assert.equal(post.errorCode, undefined)
    assert.equal(writes, 6)
    assert.equal((await admin.get()).board!.revision, rev)
  } finally {
    h.db.close()
  }
})
