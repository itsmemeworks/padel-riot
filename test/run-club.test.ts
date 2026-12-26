import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HOUR, localTime, type Group } from '../shared/model.js'
import { view } from '../server/mobile.js'
import { make } from './host.js'
import {
  movePlace,
  removalBlock,
  ruleTotals,
  yearInMatches,
  reviewIsCurrent,
} from '../shared/run-club.js'

for (const cloud of [false, true])
  test(
    'a chat deletion needs the count being confirmed · ' + (cloud ? 'hosted' : 'install'),
    async () => {
      const h = make()
      try {
        h.rt.publicBeta = cloud
        const { admin, members } = await h.squad(2)
        const game = (
          await admin.act({
            type: 'book',
            booking: {
              ...localTime(h.rt.now!() + HOUR),
              minutes: 90,
              venue: 'Riverside',
              court: '3',
              link: '',
            },
          })
        ).game!
        const before = (await admin.get()).board!
        const disable = {
          type: 'prefs' as const,
          name: before.group.name,
          settings: { ...before.group.settings, chat: false },
        }
        await members[1].act({ type: 'post', game, text: 'Are you on the way?' })
        assert.equal((await admin.act(disable, 409, before.revision)).errorCode, 'conflict')
        const current = (await admin.get()).board!
        assert.equal(ruleTotals(current.group).messages, 1)
        assert.equal(current.group.settings.chat, true)
        assert.equal(view(current, 0, 1, false, true).operations?.messages, 1)
        const other = (await members[1].get()).board!
        assert.equal(view(other, 0, 1, false, true).operations, undefined)
        assert.equal(view(current).operations, undefined)
        await admin.act(disable, 200, current.revision)
        assert.equal((await admin.get()).board!.group.settings.chat, false)
      } finally {
        h.db.close()
      }
    },
  )

test('deleting photos can’t reuse a count from an earlier revision either', async () => {
  const h = make()
  try {
    const { admin, members } = await h.squad(2)
    const board = (await admin.get()).board!
    const draft = { type: 'prefs' as const, name: board.group.name, settings: board.group.settings }
    await admin.act({ ...draft, settings: { ...draft.settings, photos: true } })
    const before = (await admin.get()).board!
    await members[1].act({ type: 'block', player: board.me, blocked: true })
    assert.equal((await admin.act(draft, 409, before.revision)).errorCode, 'conflict')
    assert.equal((await admin.get()).board!.group.settings.photos, true)
  } finally {
    h.db.close()
  }
})

test('changing the tie-break order leaves the original alone and does not wrap', () => {
  const start = ['ash', 'uma', 'sky', 'jay']
  assert.equal(movePlace(start, 0, -1), start)
  assert.equal(movePlace(start, 3, 4), start)
  assert.deepEqual(movePlace(start, 3, 0), ['jay', 'ash', 'uma', 'sky'])
  assert.deepEqual(start, ['ash', 'uma', 'sky', 'jay'])
})
test('all months visible, active Cup and pending score take priority over removal', () => {
  const months = yearInMatches(
    [{ day: '2025-04-13' }, { day: '2025-04-15' }, { day: '2025-12-12' }, { day: '2026-03-05' }],
    '2025',
  )
  assert.deepEqual(months, [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1])
  const g = {
    cups: [{ id: 'a', title: 'Beach', roster: ['b'], rounds: 4, appearances: 4 }],
    games: [
      {
        id: 'court',
        day: '2026-03-01',
        slots: ['a', 'b', 'c', 'd'],
        score: [[6, 3]],
        review: { at: 12, change: {} },
      },
    ],
  } as unknown as Group
  assert.equal(removalBlock(g, 20, 'b')?.kind, 'cup')
  assert.equal(removalBlock(g, 20, 'a')?.kind, 'score')
  assert.equal(removalBlock(g, 20, 'e'), undefined)
})

test('only apply a chat preview from this period and revision, within five minutes', () => {
  const preview = { cutoff: 40, revision: 7 }
  const now = 90 * 86400000 + 40
  assert.equal(reviewIsCurrent(preview, 7, now, 90), true)
  assert.equal(reviewIsCurrent(preview, 6, now, 90), false)
  assert.equal(reviewIsCurrent(preview, 7, now, 365), false)
  assert.equal(reviewIsCurrent(preview, 7, now, 0), false)
  assert.equal(reviewIsCurrent(preview, 7, now + 300001, 90), false)
})
