import assert from 'node:assert/strict'
import { test } from 'node:test'
import { make } from './host.js'
import { view } from '../server/mobile.js'
import { HOUR, type Board } from '../shared/model.js'
import { parseScore } from '../shared/csv.js'
test('A vote sheet is limited to the selected match and never includes unread receipts', async () => {
  const h = make()
  try {
    const { admin, members } = await h.squad(4)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          day: '2026-11-05',
          time: '14:00',
          minutes: 90,
          venue: 'Harbour',
          court: 'North',
          link: '',
        },
      })
    ).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
    await admin.act({ type: 'pair', game })
    h.advance(5 * HOUR)
    await members[2].act({ type: 'score', game, score: parseScore('6-4 2-6 6-0') })
    const read = async () => (await admin.get()).board!
    function lens(b: Board, focus = true, rich = true) {
      return view({ ...b, detail: focus ? game : undefined }, 0, 24, false, rich).matches.find(
        (m) => m.id === game,
      )!
    }
    const b = await read()
    const who = b.group.games[0].review!.by
    b.group.games[0].review!.reveal = ['private']
    assert.equal(lens(b, false).scoreCheck, undefined)
    assert.equal(lens(b, true, false).scoreCheck, undefined)
    const start = lens(b)
    assert.deepEqual(start.scoreCheck?.approved, [who])
    assert.equal(start.scoreCheck?.by, who)
    assert.equal(start.scoreCheck?.due, start.round + 12 * HOUR)
    assert.ok(!JSON.stringify(start.scoreCheck).includes('private'))
    const change = parseScore('6-4 2-6 6-1')
    await members[1].act({ type: 'suggest', game, round: start.round, score: change })
    const dispute = lens(await read())
    assert.deepEqual(dispute.scoreCheck?.approved, [who])
    assert.deepEqual(dispute.scoreCheck?.change?.score, change)
    assert.equal(dispute.scoreCheck?.due, undefined)
    assert.equal(dispute.scoreCheck?.change?.approved.length, 1)
    await admin.act({ type: 'resolveFriendly', game, round: dispute.round, score: change })
    const settled = lens(await read())
    assert.equal(settled.scoreCheck?.settledByOrganiser, true)
    assert.equal(settled.scoreCheck?.due, undefined)
    assert.ok(settled.scoreCheck?.acceptedAt)
  } finally {
    h.db.close()
  }
})
