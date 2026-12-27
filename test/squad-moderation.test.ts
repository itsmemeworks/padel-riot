import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { data, make } from './host.js'
import { notificationLabel } from '../server/push.js'
import { safePost } from '../shared/safety.js'
import { view } from '../server/mobile.js'
const booking = {
  day: '2026-11-05',
  time: '14:00',
  minutes: 90,
  venue: 'West Wall',
  court: 'Court 8',
  link: '',
  timeZone: 'Europe/London',
}
test('blocks remove chats, receipts, photos and reactions in both directions across Web and native, preserving match access', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { admin, members, group } = await h.squad()
  const [, a, b, c] = members
  const id = (await a.get()).board!.me,
    who = (await b.get()).board!.me
  await admin.act({ type: 'prefs', name: data.name, settings: { ...data.settings, photos: true } })
  await b.act({ type: 'profile', name: 'Nina', alias: 'Ace', photo })
  const game = (await admin.act({ type: 'book', booking })).game!
  await a.act({ type: 'post', game, text: 'Early?' })
  await b.act({ type: 'react', game, emoji: '👏' })
  const second = await b.act({ type: 'post', game, text: 'Sure!' })
  const post = second.board!.group.games[0].messages![1].id
  await b.act({ type: 'seen', message: post, game })
  const old = (await a.get()).board!
  const blocked = await a.act({ type: 'block', player: who, blocked: true })
  const g = blocked.board!.group
  assert.equal(g.games[0].messages?.length, 1)
  assert.equal(g.games[0].seen?.[who], undefined)
  assert.equal(g.games[0].reactions[who], undefined)
  const reactions = (board: typeof old) =>
    view({ ...board, detail: game }, 0, 24, false, true).matches[0].reactionBy
  assert.deepEqual(reactions(old), { [who]: '👏' })
  assert.deepEqual(reactions(blocked.board!), {})
  assert.equal(g.players.find((p) => p.id === who)?.photo, undefined)
  assert.equal(g.players.find((p) => p.id === who)?.alias, undefined)
  assert.equal(
    g.notices.some((n) => n.chatBy === who),
    false,
  )
  assert.equal(view(blocked.board!).standings.find((p) => p.id === who)?.blocked, true)
  const delta = await a.hit(
    undefined,
    '?group=' + group + '&sync=2&after=' + old.revision + '&focus=' + game,
  )
  assert.equal(delta.sync?.after, 0)
  assert.equal(delta.sync?.photos, true)
  assert.equal(delta.board!.group.games[0].messages?.length, 1)
  assert.equal(
    (await a.act({ type: 'seen', message: post, game })).board!.revision,
    blocked.board!.revision,
  )
  assert.equal((await b.get()).board!.group.games[0].messages?.length, 1)
  assert.equal((await c.get()).board!.group.games[0].messages?.length, 2)
  assert.equal((await admin.get()).board!.group.players.find((p) => p.id === id)?.blocked, undefined)
  await b.act({ type: 'post', game, text: 'Good morning' })
  assert.equal(
    (await a.get()).board!.group.notices.some((n) => n.chatBy === who),
    false,
  )
  assert.equal(
    (await a.act({ type: 'answer', game, yes: true })).board!.group.games[0].answers[id],
    true,
  )
  const back = await a.act({ type: 'block', player: who, blocked: false })
  assert.equal(back.board!.group.games[0].messages?.length, 3)
  assert.equal(back.board!.group.players.find((p) => p.id === who)?.photo, photo)
})
test('no automatic bans, only the organiser can act on a report, an appeal can restore posting', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { admin, members } = await h.squad()
  const [, a, b, c] = members
  const id = (await b.get()).board!.me
  await admin.act({ type: 'prefs', name: data.name, settings: { ...data.settings, photos: true } })
  await b.act({ type: 'profile', name: 'Nina', alias: 'Ace', photo })
  const game = (await admin.act({ type: 'book', booking })).game!
  const m = await b.act({ type: 'post', game, text: 'Message' })
  const post = m.board!.group.games[0].messages![0].id
  const report = { type: 'reportPost' as const, game, message: post }
  await a.act(report)
  await a.act(report)
  await a.act({ type: 'reportMember', player: id, kind: 'photo' })
  await a.act({ type: 'reportMember', player: m.board!.group.owner, kind: 'profile' }, 400)
  for (const member of [a, b, c]) assert.equal((await member.get()).board!.group.concerns, undefined)
  const g = (await admin.get()).board!.group
  assert.equal(g.concerns?.length, 2)
  await b.act({ type: 'post', game, text: 'Still can post' })
  const freeze = { type: 'restrict' as const, player: id, limited: true }
  await a.act(freeze, 400)
  await admin.act({ type: 'hidePhoto', player: id })
  assert.equal((await b.get()).board!.group.players.find((p) => p.id === id)?.photo, undefined)
  await admin.act({ type: 'erase', message: post, game })
  await admin.act(freeze)
  await b.act({ type: 'post', game, text: 'Blocked' }, 400)
  await b.act({ type: 'profile', name: 'Nina', alias: 'Tee', photo }, 400)
  await b.act({ type: 'react', game, emoji: '👏' }, 400)
  await b.act({ type: 'answer', game, yes: true })
  await admin.act({ type: 'resolveReport', id: g.concerns![0].id })
  assert.equal((await admin.get()).board!.group.concerns?.length, 1)
  await admin.act({ ...freeze, limited: false })
  await b.act({ type: 'post', game, text: 'Back on' })
})
test('push headings avoid names and addresses, unsafe posts and private invite links stay out of chat', async () => {
  const n = { at: 1, read: [], id: 'aa', title: 'Alex is in', body: 'Sensitive location' }
  assert.equal(notificationLabel(n), 'Your squad has an update')
  assert.equal(notificationLabel({ ...n, chatBy: 'member' }), 'Match chat')
  assert.equal(notificationLabel({ ...n, title: 'Score posted' }), 'Score posted')
  assert.equal(safePost('We’re on for 7!'), true)
  assert.equal(safePost('https://app.playtomic.com/matches/00000000-0000-4000-8000-000000000000'), true)
  for (const start of ['a', '-', '_']) {
    const example = start + 'b'.repeat(42)
    assert.equal(safePost('My link is ' + example + '.'), false)
    assert.equal(safePost('My link is ' + example.slice(0, 20) + '\u200B' + example.slice(20)), false)
  }
  assert.equal(safePost('I’ll kill you'), false)
  assert.equal(safePost('https://example.invalid/#join/abc123'), false)
})
const photo =
  'data:image/jpeg;base64,/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC8AIqO/9k='

test('a private block while reviewing does not defeat a moderator action, a changed profile or decision does', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const {
    admin,
    members: [, a, b],
  } = await h.squad()
  const player = (await b.get()).board!.me
  await a.act({ type: 'reportMember', player, kind: 'profile' })
  const old = (await admin.get()).board!.revision
  const decision = { type: 'restrict', player, limited: true } as const
  await a.act({ type: 'block', player, blocked: true })
  await a.act({ type: 'muteChat', muted: true })
  const result = await admin.act(decision, 200, old)
  assert.ok(result.board!.group.players.find((p) => p.id === player)?.limited)
  await admin.act({ ...decision, limited: false }, 409, old)
  const beforeEdit = (await admin.act({ ...decision, limited: false })).board!.revision
  await b.act({ type: 'profile', name: 'New nickname', alias: '' })
  await admin.act(decision, 409, beforeEdit)
  assert.equal((await admin.get()).board!.group.players.find((p) => p.id === player)?.limited, false)
})
