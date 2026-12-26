import { test } from 'node:test'
import assert from 'node:assert/strict'
import { make } from './host.js'
import { readClub } from '../src/history.js'
import { view } from '../server/mobile.js'
import { nextChange } from '../shared/clock.js'
import { localTime, HOUR } from '../shared/model.js'

test('Kick-off unmasks picks on open web and native screens without another write', async () => {
  const { squad, db, rt, advance } = make()
  try {
    const { members, admin, group } = await squad()
    const at = rt.now!()
    const starts = at + HOUR
    const { game } = await admin.act({
      type: 'book',
      booking: { ...localTime(starts), minutes: 90, venue: 'Club', court: '4', link: '' },
    })
    assert.ok(game)
    for (const player of members) await player.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'lottery', friendly: true })
    await admin.act({ type: 'pair', game })
    const call = await members[2].act({ type: 'predict', game, sets: [1, 2] })
    const tip = call.board!.me
    const read = (q: string) => admin.hit(undefined, q)
    const before = (await readClub(group, undefined, game, false, undefined, at, read)).board!
    const sealed = view(before)
    // A late volunteer can be waiting without drawing this turn out.
    const copy = structuredClone(before)
    copy.group.games[0].waiting = [copy.me]
    copy.group.games[0].rested = []
    assert.equal(view(copy, 0, 24, true, true).matches[0].onBench, false)
    copy.group.games[0].rested = [copy.me]
    const watching = view(copy, 0, 24, true, true).matches[0]
    assert.equal(watching.onBench, true)
    assert.equal(view(copy).matches[0].onBench, undefined)
    assert.deepEqual(
      watching.calls?.map((p) => p.sets),
      [undefined],
    )
    assert.equal(sealed.wake, starts)
    assert.deepEqual(
      sealed.matches[0].calls?.map((x) => x.sets),
      [undefined],
    )
    const early = (
      await read(
        '?group=' +
          group +
          '&sync=2&wait=1&rev=' +
          before.revision +
          '&wake=' +
          at +
          '&focus=' +
          game +
          '&reveal=' +
          game,
      )
    ).board!
    assert.deepEqual(early.group.games[0].predictions, {})
    advance(HOUR - 500)
    const refreshed = await readClub(group, before, undefined, true, undefined, rt.now!(), (q) => {
      const query = new URLSearchParams(q)
      assert.equal(Number(query.get('wake')), starts)
      assert.equal(query.get('reveal'), game)
      advance(500)
      return read(q)
    })
    const after = refreshed.board!
    assert.equal(after.revision, before.revision)
    assert.deepEqual(after.group.games[0].predictions[tip].sets, [1, 2])
    assert.equal(after.group.games[0].picked, undefined)
    const fresh = (await read('?group=' + group + '&sync=2&focus=' + game)).board!
    assert.deepEqual(view(fresh).matches[0].calls, [{ id: tip, sets: [1, 2] }])
    assert.equal(nextChange(fresh.group, starts), starts + 90 * 60_000)
    const four = await Promise.all(members.map(async (c) => ({ c, id: (await c.get()).board!.me })))
    await four
      .find((p) => p.id === after.group.games[0].slots[0])!
      .c.act({
        type: 'score',
        game,
        score: {
          sets: [
            [6, 2],
            [6, 3],
          ],
          timed: false,
          tiebreak: false,
        },
      })
    const posted = (await admin.get()).board!
    assert.equal(nextChange(posted.group, starts), starts + 12 * HOUR)
    assert.equal(nextChange(posted.group, starts + 12 * HOUR), undefined)
  } finally {
    db.close()
  }
})
test('Limit expiry can seek the index without scanning other devices', () => {
  const { db } = make()
  try {
    const [step] = db
      .prepare('EXPLAIN QUERY PLAN DELETE FROM riot_limits WHERE until<=?')
      .all(Date.now())
    assert.match(String(step.detail), /SEARCH.*riot_limit_expiry/)
  } finally {
    db.close()
  }
})
