import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOUR, localTime } from '../shared/model.js'
import { make } from './host.js'

test('only an organiser can enable match chat, and stale requests cannot undo a newer setting', async () => {
  const h = make()
  try {
    const { admin, members } = await h.squad(2)
    const { name, settings } = (await admin.get()).board!.group
    await admin.act({ type: 'prefs', name, settings: { ...settings, chat: false } })
    const off = (await members[1].get()).board!
    const enable = { type: 'enableChat' } as const
    await members[1].act(enable, 400)
    assert.equal((await admin.get()).board!.group.settings.chat, false)
    await admin.act(enable)
    const on = (await members[1].get()).board!
    assert.deepEqual(on.group.settings, { ...settings, chat: true })
    assert.deepEqual(on.group.notices, off.group.notices)
    await admin.act(enable)
    assert.equal((await admin.get()).board!.revision, on.revision)
    await admin.act({ type: 'prefs', name, settings: { ...settings, chat: false } })
    await admin.act(enable, 409, off.revision)
    assert.equal((await admin.get()).board!.group.settings.chat, false)
  } finally {
    h.db.close()
  }
})

test('one conversation follows the booking through replies, team selection, review and a confirmed score', async () => {
  const h = make()
  try {
    const { members, admin } = await h.squad(5)
    const game = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(h.rt.now!() + HOUR),
          minutes: 90,
          venue: 'Harbour',
          court: '1',
          link: '',
        },
      })
    ).game!
    await members[1].act({ type: 'post', game, text: 'Who has the balls?' })
    const before = (await admin.get()).board!.group.games[0]
    assert.deepEqual(before.answers, {})
    assert.deepEqual(before.slots, [])
    assert.equal(before.messages?.[0]?.text, 'Who has the balls?')
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'lottery', friendly: true })
    const g = (await admin.act({ type: 'pair', game })).board!.group
    const locked = g.games[0]
    const players = locked.slots.map((id) => members[g.players.findIndex((p) => p.id === id)])
    assert.equal(players.length, 4)
    const reserve = members.find((p) => !players.includes(p))!
    await reserve.act({ type: 'post', game, text: 'Leaving them with the desk.' })
    h.advance(HOUR)
    await players[0].act({
      type: 'score',
      game,
      score: {
        sets: [
          [6, 4],
          [6, 3],
        ],
        timed: false,
        tiebreak: false,
      },
    })
    await players[1].act({ type: 'post', game, text: 'Good game!' })
    h.advance(13 * HOUR)
    await players[2].act({ type: 'post', game, text: 'Next Friday?' })
    for (const person of [reserve, players[3]]) {
      const after = (await person.get()).board!.group.games[0]
      assert.deepEqual(
        after.messages?.map((m) => m.text),
        ['Who has the balls?', 'Leaving them with the desk.', 'Good game!', 'Next Friday?'],
      )
      assert.deepEqual(after.slots, locked.slots)
      assert.deepEqual(after.records, locked.records)
      assert.deepEqual(after.score?.sets, [
        [6, 4],
        [6, 3],
      ])
    }
  } finally {
    h.db.close()
  }
})
