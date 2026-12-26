import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOUR, localTime } from '../shared/model.js'
import { callOptions } from '../shared/identity.js'
import { view } from '../server/mobile.js'
import { make } from './host.js'

async function conversation(h: ReturnType<typeof make>) {
  const { admin, members } = await h.squad(3)
  const [, first, other] = members
  const game = (
    await admin.act({
      type: 'book',
      booking: { ...localTime(h.rt.now!() + HOUR), minutes: 90, venue: 'City', court: '1', link: '' },
    })
  ).game!
  const post = await first.act({ type: 'post', game, text: 'Bringing the balls?' })
  const by = post.board!.me
  const message = post.board!.group.games[0].messages![0].id
  return { game, admin, first, other, message, by }
}

test('A reply stores only the original id. Each player can change their own reaction on each post without touching the match.', async () => {
  const h = make()
  try {
    const { game, first, other, admin, message, by } = await conversation(h)
    const before = (await first.get()).board!.group.notices.length
    await first.act({ type: 'react', game, emoji: '🔥' })
    await other.act({ type: 'react', game, message, emoji: '👏' })
    await first.act({ type: 'react', game, message, emoji: '🏆' })
    await first.act({ type: 'react', game, message, emoji: '🤣' })
    const now = (await first.get()).board!
    assert.equal(now.group.notices.length, before)
    assert.deepEqual(now.group.games[0].reactions, { [by]: '🔥' })
    const detail = { ...now, detail: game }
    const nowShowing = view(detail, 0, 24, false, true).matches[0]
    assert.deepEqual(nowShowing.reactionBy, { [by]: '🔥' })
    assert.deepEqual(nowShowing.reactions, ['🔥'])
    // The older projection stays byte-compatible. Don't duplicate owner IDs
    // on every booking or expose them outside the member's match detail.
    assert.equal(view(detail).matches[0].reactionBy, undefined)
    assert.equal(view(now, 0, 24, false, true).matches[0].reactionBy, undefined)
    assert.deepEqual(
      Object.values(now.group.games[0].messages![0].reactions!).sort(),
      ['👏', '🤣'].sort(),
    )
    await first.act({ type: 'react', game, message, emoji: '' })
    await other.act({ type: 'post', game, text: 'New tin!', replyTo: message })
    const m = (await admin.get()).board!.group.games[0]
    assert.deepEqual(Object.values(m.messages![0].reactions!), ['👏'])
    assert.equal(m.messages![1].replyTo, message)
    assert.equal(JSON.stringify(m.messages).split('Bringing').length, 2)
    assert.equal(view((await admin.get()).board!).threadFeatures, 1)
    await first.act({ type: 'erase', game, message })
    const quotes = (await other.get()).board!.group.games[0].messages!
    assert.equal(quotes.length, 1)
    assert.equal(quotes[0].replyTo, '')
    assert.ok(!JSON.stringify(quotes).includes('Bringing'))
    await other.act({ type: 'react', game, message, emoji: '🫡' }, 400)
    await other.act({ type: 'post', game, text: 'Still there?', replyTo: message }, 400)
  } finally {
    h.db.close()
  }
})

test('Personal favourites survive previous clients, reject duplicates and stale writes and disappear on block or erasure', async () => {
  const h = make()
  try {
    const { game, admin, first, other, by, message } = await conversation(h)
    const basic = { type: 'profile', name: 'A1', alias: 'Hello' } as const
    const profile = { ...basic, phrases: { before: [''], values: ['Lovely     lob', 'Deuce'] } }
    for (const invalid of [
      ['a b c'],
      ['01234567890'],
      ['Hello'],
      ['Hi', 'hi'],
      ['d’bois', "d'bois"],
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    ]) {
      await first.act({ ...profile, phrases: { before: [''], values: invalid } }, 400)
    }
    await first.act(profile)
    await first.act({ ...basic, phrases: { before: [''], values: ['Again'] } }, 400)
    await first.act(basic)
    assert.deepEqual(callOptions((await other.get()).board!.group), ['Hello', 'Lovely lob', 'Deuce'])
    await other.act({ type: 'react', game, message, emoji: 'Lovely lob' })
    const target = (await other.act({ type: 'post', game, replyTo: message, text: 'Indeed.' })).board!
      .group.games[0].messages![1].id
    await first.act({ type: 'react', game, message: target, emoji: '👏' })
    await other.act({ type: 'block', player: by, blocked: true })
    const quiet = (await other.get()).board!.group
    assert.deepEqual(callOptions(quiet), [])
    assert.equal(quiet.games[0].messages!.length, 1)
    assert.equal(quiet.games[0].messages![0].replyTo, '')
    assert.deepEqual(quiet.games[0].messages![0].reactions, {})
    await other.act({ type: 'react', game, message, emoji: '👏' }, 400)
    await other.act({ type: 'post', game, replyTo: message, text: 'Who?' }, 400)
    await other.act({ type: 'react', game, emoji: 'Deuce' }, 400)
    await first.act({ type: 'react', game, message: target, emoji: '🔥' }, 400)
    assert.equal((await admin.get()).board!.group.games[0].messages![1].replyTo, message)
    await other.act({ type: 'block', player: by, blocked: false })
    await first.post({ op: 'eraseProfile', confirm: 'A1' })
    const fresh = (await admin.get()).board!.group
    assert.deepEqual(callOptions(fresh), [])
    assert.equal(fresh.games[0].messages![0].replyTo, '')
    assert.deepEqual(fresh.games[0].messages![0].reactions, {})
  } finally {
    h.db.close()
  }
})

test('Reply pointers cannot cross matches and disabling chat removes stored reactions and replies', async () => {
  const h = make()
  try {
    const { admin, first, game, message } = await conversation(h)
    const second = (
      await admin.act({
        type: 'book',
        booking: {
          ...localTime(h.rt.now!() + 4 * HOUR),
          minutes: 90,
          venue: 'City',
          court: '2',
          link: '',
        },
      })
    ).game!
    await first.act({ type: 'post', game: second, text: 'Hello', replyTo: message }, 400)
    await first.act({ type: 'react', game: second, message, emoji: '👏' }, 400)
    await first.act({ type: 'post', game, text: 'Hi', replyTo: message })
    await first.act({ type: 'react', game, message, emoji: '👏' })
    const { settings, name } = (await admin.get()).board!.group
    await admin.act({ type: 'prefs', settings: { ...settings, chat: false }, name })
    await first.act({ type: 'react', game, message, emoji: '🏆' }, 400)
    await admin.act({ type: 'enableChat' })
    assert.equal(
      (await first.get()).board!.group.games.find((g) => g.id === game)?.messages?.length ?? 0,
      0,
    )
  } finally {
    h.db.close()
  }
})
