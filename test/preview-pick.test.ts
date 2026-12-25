import assert from 'node:assert/strict'
import { test } from 'node:test'
import { make } from './host.js'
import { view, checkPickChain } from '../server/mobile.js'
import { type Board } from '../shared/model.js'

function current(board: Board, id: string) {
  const club = view({ ...board, detail: id }, 0, 24, false, true)
  return club.matches.find((x) => x.id === id)!
}
for (const n of [5, 9]) {
  test('Mobile picks use the actual server order and are read-only for ' + n + ' players', async () => {
    const h = make(':memory:', 12)
    try {
      const { admin, members } = await h.squad(n)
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
          secondCourt: n > 8 ? 'South' : undefined,
        })
      ).game!
      const board = async () => (await admin.get()).board!
      for (const p of members) await p.act({ type: 'answer', game, yes: true })
      const before = await board()
      const reads = structuredClone(before)
      const projected = current(reads, game)
      assert.deepEqual(reads, before)
      assert.equal(projected.booker, before.me)
      assert.equal(projected.turnGuide?.runs.length, n)
      assert.equal(projected.turnGuide?.order.length, n)
      assert.equal(projected.turnGuide?.friendly.length, n)
      assert.equal(projected.turnGuide?.reason, '')
      assert.equal(projected.pairGuide, undefined)
      assert.equal(view(before).matches[0].turnGuide, undefined)
      await admin.act({ type: 'lock', game, mode: 'rotation', friendly: true })
      const after = await board()
      const saved = current(after, game)
      const lead = saved.draws[0]
      assert.deepEqual(
        [...lead.four, ...(lead.companion?.four ?? []), ...lead.queue],
        projected.turnGuide?.order,
      )
      assert.equal(saved.turnGuide, undefined)
      assert.equal(saved.pairGuide?.options.length, 3)
      assert.deepEqual(
        saved.pairGuide?.options.map((x) => x.repeats),
        [0, 0, 0],
      )
      assert.equal(saved.pairGuide?.chosen.basis.variety, true)
      assert.equal(saved.pairGuide?.sample.length, 4)
      assert.deepEqual(
        saved.pairGuide?.sample.map((v) => v.wins),
        [0, 0, 0, 0],
      )
      await admin.act({ type: 'pair', game, mode: 'closer' })
      const complete = await board()
      const last = current(complete, game)
      assert.equal(last.pairGuide, undefined)
      assert.equal(last.draws[1].actor, complete.me)
      assert.deepEqual(last.draws[1].basis, saved.pairGuide?.chosen.basis)
      assert.deepEqual(last.draws[1].four, saved.pairGuide?.chosen.four)
      assert.equal(await checkPickChain(complete), undefined)
      complete.detail = game
      assert.equal(await checkPickChain(complete), true)
      complete.group.games.find((x) => x.id === game)!.records[0].at++
      assert.equal(await checkPickChain(complete), false)
    } finally {
      h.db.close()
    }
  })
}
