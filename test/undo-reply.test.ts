import assert from 'node:assert/strict'
import test from 'node:test'
import { mobile } from '../server/mobile.js'
import { make } from './host.js'
test('an Undo crossing a live draw cannot undo a place or a prediction', async () => {
  const h = make()
  try {
    const { group, members, admin } = await h.squad(4)
    const booking = {
      day: '2026-11-09',
      time: '19:00',
      minutes: 90,
      venue: 'Centre',
      court: 'South',
      timeZone: 'Europe/London',
      link: '',
    }
    const game = (await admin.act({ type: 'book', booking })).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    const { revision } = (await admin.get()).board!
    const payload = { op: 'action', group, action: { type: 'answer', game, yes: false }, revision }
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    const board = (await admin.get()).board!
    assert.equal(board.group.games[0].slots.length, 4)
    const stale = await admin.hit(payload, '?sync=2', 412, { 'If-Match': '"' + revision + '"' })
    assert.equal(stale.errorCode, 'conflict')
    for (const platform of ['Android', 'iOS']) {
      const req = new Request('https://squad.example/api/mobile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Riot-Native': platform,
          'X-Riot-Devices': admin.mobileHeader(group),
          'If-Match': '"' + revision + '"',
        },
        body: JSON.stringify(payload),
      })
      assert.equal((await mobile(req, h.rt)).status, 412)
    }
    const latest = (await admin.get()).board!
    assert.deepEqual(latest.group.games[0].slots, board.group.games[0].slots)
    assert.equal(latest.group.games[0].answers[latest.me], true)
    // Ordinary changes must keep working on legacy clients.
    await admin.hit(payload, '?sync=2')
    assert.equal((await admin.get()).board!.group.games[0].answers[latest.me], false)
  } finally {
    h.db.close()
  }
})
test('an unchanged open match accepts Undo', async () => {
  const h = make()
  try {
    const { admin, group } = await h.squad(2)
    const booking = {
      day: '2026-11-09',
      time: '19:00',
      minutes: 90,
      venue: 'Centre',
      court: 'South',
      timeZone: 'Europe/London',
      link: '',
    }
    const game = (await admin.act({ type: 'book', booking })).game!
    await admin.act({ type: 'answer', game, yes: false })
    const { me, revision } = (await admin.get()).board!
    await admin.hit(
      { op: 'action', group, action: { type: 'answer', game, yes: true }, revision },
      '?sync=2',
      200,
      { 'If-Match': '"' + revision + '"' },
    )
    assert.equal((await admin.get()).board!.group.games[0].answers[me], true)
  } finally {
    h.db.close()
  }
})
