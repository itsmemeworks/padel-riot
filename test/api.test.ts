import test from 'node:test'
import { readClub } from '../src/history.js'
import assert from 'node:assert/strict'
import { make, data } from './host.js'
import { digest, secret } from '../server/api.js'
import { verifyRecords } from '../shared/rotation.js'
import type { Action } from '../shared/schema.js'
import { HOUR, uid, localTime } from '../shared/model.js'
import { validPush } from '../server/push.js'
test('bootstrap token is required, used once across a race and never returned', async () => {
  const { client, rt, db } = make()
  rt.operator = false
  const key = secret()
  rt.setupHash = await digest(key)
  const check = { op: 'verifySetup', link: true, setup: key }
  const first = client()
  await first.hit({ ...check, setup: secret() }, '', 400)
  assert.deepEqual(await first.hit(check), { verified: true })
  assert.deepEqual(await first.hit(check), { verified: true })
  assert.equal((await first.hit()).lobby?.operator, false)
  await client().create(undefined, 400)
  await client().create(secret(), 400)
  const requests = await Promise.allSettled([client().create(key), client().create(key)])
  assert.equal(requests.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM riot_groups').get()!.n, 1)
  assert.equal(JSON.stringify(db.prepare('SELECT * FROM riot_groups').all()).includes(key), false)
  await client().create(key, 400)
  const reused = await first.hit(check, '', 400)
  assert.match(reused.error!, /already used.*device or recovery link/)
  assert.equal(JSON.stringify(reused).includes(key), false)
  db.close()
})
test('same-origin header, strict input validation and delivery endpoint rules', async () => {
  const { client, db } = make()
  for (const headers of [
    { origin: 'https://other.example' },
    { 'X-Riot': '0' },
    { 'sec-fetch-site': 'cross-site' },
  ] as Record<string, string>[])
    await client().hit({ op: 'create', data }, '', 403, headers)
  await client().hit({ op: 'create', data: { ...data, owner: 'let-me-in' } }, '', 400)
  await client().hit({ op: 'create', data: { ...data, admin: 'a'.repeat(230000) } }, '', 400)
  for (const url of [
    'https://localhost/container',
    'https://test.invalid:1000',
    'http://web.push.apple.com/demonstration',
    'https://web.push.apple.com.rogue.invalid/token-here',
  ])
    assert.ok(!validPush(url))
  assert.ok(validPush('https://web.push.apple.com/token-here'))
  db.close()
})
test('group isolation, encrypted transport cookies and member permissions', async () => {
  const { client, squad, db } = make()
  const one = await squad(2),
    two = await squad(1)
  const [admin, member] = one.members
  await member.get(two.group, 403)
  assert.deepEqual(
    (await member.hit()).lobby?.groups.map((g) => g.id),
    [one.group],
  )
  await client().post({ op: 'join', name: 'Somebody', group: two.group, token: one.token }, 400)
  await member.post({ op: 'issue', kind: 'invite' }, 400)
  await member.post({ op: 'issue', kind: 'recovery' }, 400)
  await member.act({ type: 'prefs', name: 'Wrong', settings: data.settings }, 400)
  await member.post({ op: 'delete', confirm: data.name }, 400)
  const raw = JSON.stringify(await member.get())
  assert.doesNotMatch(raw, /privateKey|recovery|session|hash|bootstrap/)
  const row = JSON.stringify(db.prepare('SELECT * FROM riot_groups').all())
  assert.ok(!row.includes(one.token) && !row.includes(one.recovery))
  const another = await admin.create()
  assert.equal((await admin.hit()).lobby!.groups.length, 2)
  assert.notEqual(another.board!.group.id, one.group)
  db.close()
})
test('join approval, request rejection, reissue, expiration and invite cancellation', async () => {
  const { squad, client, advance, db } = make()
  const { admin, group, token } = await squad(1)
  const req = client()
  await req.post({ op: 'join', name: 'Someone', group, token })
  assert.equal((await req.get(group)).board, undefined)
  const id = (await admin.get()).board!.pending[0].id
  await admin.post({ op: 'decide', accept: false, id })
  await req.get(group, 403)
  const newer = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
  await req.post({ op: 'join', group, name: 'Other', token }, 400)
  await req.post({ op: 'join', group, name: 'Other', token: newer })
  await admin.post({ op: 'cancel', kind: 'invite' })
  await req.get(group, 403)
  const latest = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
  advance(49 * HOUR)
  await req.post({ op: 'join', group, name: 'Other', token: latest }, 400)
  db.close()
})
test('independent one-use device links, revocation, expiry and recovery', async () => {
  const { squad, advance, client, db } = make()
  const {
    members: [admin, friend],
    group,
    recovery,
  } = await squad(2)
  const a = (await admin.post({ op: 'issue', kind: 'link' })).token!.value,
    b = (await friend.post({ op: 'issue', kind: 'link' })).token!.value
  const phone = client(),
    tablet = client()
  const board = (await phone.post({ op: 'device', group, token: a })).board!
  assert.equal(board.me, board.group.owner)
  assert.notEqual((await tablet.post({ op: 'device', group, token: b })).board!.me, board.me)
  await client().post({ op: 'device', group, token: a }, 403)
  const id = board.devices.find((d) => d.current)!.id
  await friend.post({ op: 'revoke', id }, 400)
  await admin.post({ op: 'revoke', id })
  await phone.get(group, 403)
  const expired = (await friend.post({ op: 'issue', kind: 'link' })).token!.value
  advance(601000)
  await client().post({ op: 'device', group, token: expired }, 403)
  const recovered = await phone.post({ op: 'recover', group, token: recovery })
  assert.ok(recovered.token && recovered.token.value !== recovery)
  await admin.get(group, 403)
  await admin.post({ op: 'recover', group, token: recovery }, 403)
  await friend.get()
  db.close()
})
test('ownership transfer only by consent, predecessor loses recovery and moderation', async () => {
  const { client, squad, db } = make()
  const {
    members: [admin, friend],
    group,
    recovery,
  } = await squad(2)
  const me = (await friend.get()).board!.me
  await friend.post({ op: 'accept' }, 400)
  await admin.post({ op: 'transfer', player: me })
  assert.equal((await friend.get()).board!.handover?.to, me)
  const next = await friend.post({ op: 'accept' })
  assert.equal(next.board!.group.owner, me)
  await client().post({ op: 'recover', group, token: recovery }, 403)
  await admin.post({ op: 'issue', kind: 'invite' }, 400)
  await friend.act({ type: 'retire', player: (await admin.get()).board!.me })
  await admin.get(group, 403)
  await friend.post({ op: 'delete', confirm: 'no' }, 400)
  await friend.post({ op: 'delete', confirm: data.name })
  assert.deepEqual((await friend.hit()).lobby!.groups, [])
  assert.equal(db.prepare('SELECT body FROM riot_groups').get()?.body, '{"deleted":true}')
  db.close()
})
test('concurrent responses, signed single draw, hidden picks, score and review clock', async () => {
  const { squad, advance, db, rt } = make()
  const { members, admin } = await squad(5)
  const game = (
    await admin.act({
      type: 'book',
      booking: { ...localTime(rt.now!() + HOUR), minutes: 90, venue: 'Rally', link: '', court: '1' },
    })
  ).game!
  await Promise.all(members.map((p) => p.act({ type: 'answer', game, yes: true })))
  const rev = (await admin.get()).board!.revision
  const action: Action = { type: 'lock', game, mode: 'lottery', friendly: true }
  await admin.act(action, 200, rev)
  await members[1].act(action, 409, rev)
  await admin.act(action, 400)
  const board = (await admin.act({ type: 'pair', game })).board!
  const match = board.group.games[0]
  assert.equal(match.records.length, 2)
  assert.ok(await verifyRecords(match.records, board.group.publicKey!))
  match.records[1].actor = uid()
  assert.ok(!(await verifyRecords(match.records, board.group.publicKey!)))
  await admin.act({ type: 'predict', game, sets: [2, 1] })
  assert.equal(Object.keys((await members[1].get()).board!.group.games[0].predictions).length, 0)
  advance(HOUR)
  assert.equal(Object.keys((await members[1].get()).board!.group.games[0].predictions).length, 1)
  const ordered = match.slots.map((p) => members[board.group.players.findIndex((pl) => pl.id === p)])
  const off = members.find((p) => !ordered.includes(p))!
  const score: Action = {
    type: 'score',
    game,
    score: {
      sets: [
        [6, 1],
        [6, 4],
      ],
      timed: false,
      tiebreak: false,
    },
  }
  await off.act(score, 400)
  await ordered[0].act(score)
  assert.ok(!(await off.get()).board!.group.notices.some((n) => n.title === 'Score posted'))
  assert.ok((await ordered[1].get()).board!.group.notices.some((n) => n.title === 'Score posted'))
  const round = rt.now!()
  advance(12 * HOUR)
  await ordered[1].act({ type: 'approve', game, change: false, round }, 400)
  const reveal = { type: 'revealResult' as const, game, round }
  await off.act(reveal, 400)
  for (const member of ordered) {
    const view = (await member.get()).board!
    assert.equal(view.group.games[0].review!.reveal, undefined)
    assert.deepEqual(view.group.pendingResults, [game])
    const refreshed = async () =>
      (
        await readClub(view.group.id, view, undefined, false, undefined, rt.now!(), (q) =>
          member.hit(undefined, q),
        )
      ).board!
    assert.deepEqual((await refreshed()).group.pendingResults, [game])
    const attempts = await Promise.all([
      member.write(reveal, view.revision),
      member.write(reveal, view.revision),
    ])
    assert.equal(attempts.filter((r) => r.game === game).length, 1)
    assert.equal((await member.get()).board!.group.pendingResults, undefined)
    assert.equal((await refreshed()).group.pendingResults, undefined)
  }
  db.close()
})
test('hosted browser sessions remain bound to the same authenticated account', async () => {
  const { client, rt, db } = make()
  try {
    rt.identity = 'first-person'
    const tab = client()
    const created = await tab.create()
    const gid = created.board!.group.id
    assert.equal((await tab.get()).board!.group.id, gid)
    rt.identity = 'second-person'
    assert.deepEqual((await tab.hit()).lobby!.groups, [])
    await tab.get(gid, 403)
    await tab.post({ op: 'issue', kind: 'invite' }, 403)
    rt.identity = 'first-person'
    assert.equal((await tab.get(gid)).board!.me, created.board!.me)
  } finally {
    db.close()
  }
})
test('a last-minute request keeps its full day, without extending the invitation', async () => {
  const { squad, client, advance, db, rt } = make()
  try {
    const { admin, group, token } = await squad(1)
    const end = (await admin.get()).board!.inviteUntil
    assert.ok(end && rt.now)
    const requested = end - 60_000
    advance(requested - rt.now())
    const friend = client()
    const draft = (await friend.post({ op: 'join', group, name: 'Rio', token })).waiting!
    const id = (await admin.get()).board!.pending[0].id
    advance(23 * HOUR + 59 * 60_000)
    await client().post({ op: 'join', group, name: 'Jess', token }, 400)
    assert.equal((await admin.get()).board!.pending[0]?.id, id)
    assert.equal((await friend.get(group)).waiting?.code, draft.code)
    assert.equal(draft.until, requested + 24 * HOUR)
    await admin.post({ op: 'decide', accept: true, id })
    assert.equal((await friend.get(group)).board?.group.id, group)
  } finally {
    db.close()
  }
})

test('pending requests expire after a day even while the original invite is valid', async () => {
  const { client, squad, advance, db } = make()
  try {
    const { group, token, admin } = await squad(1)
    const waiting = client()
    const req = await waiting.post({ op: 'join', group, token, name: 'Rio' })
    assert.ok(req.waiting)
    const id = (await admin.get()).board!.pending[0].id
    advance(24 * HOUR)
    await waiting.get(group, 403)
    await admin.post({ op: 'decide', id, accept: true }, 400)
    assert.equal((await admin.get()).board!.pending.length, 0)
    assert.ok((await waiting.post({ op: 'join', group, token, name: 'Rio' })).waiting)
  } finally {
    db.close()
  }
})
test('the second of two stale permission changes cannot silently overwrite the first', async () => {
  const { client, db } = make()
  try {
    const browser = client()
    const created = await browser.create()
    const rev = created.board!.revision
    await browser.act({ type: 'prefs', name: 'Saturday Club', settings: data.settings }, 200, rev)
    const denied = await browser.act(
      { type: 'prefs', name: 'Nope', settings: { ...data.settings, history: true } },
      409,
      rev,
    )
    assert.equal(denied.errorCode, 'conflict')
    const snapshot = (await browser.get()).board!
    assert.equal(snapshot.group.name, 'Saturday Club')
    assert.equal(snapshot.group.settings.history, false)
  } finally {
    db.close()
  }
})

test('only the organiser sees actionable join alerts and can decide without a code', async () => {
  const { squad, client, db } = make()
  try {
    const { admin, members, group, token } = await squad(2)
    const member = members[1],
      friend = client()
    await friend.post({ op: 'join', group, token, name: 'Zoe' })
    const owner = (await admin.get()).board!,
      req = owner.pending[0]
    const notice = owner.group.notices.find((n) => n.id === req.noticeId)
    assert.ok(notice && notice.title === 'Join request')
    assert.doesNotMatch(notice.body, /code/i)
    assert.equal(notice.body.includes(req.code), false)
    const other = (await member.get()).board!
    assert.deepEqual(other.pending, [])
    assert.ok(!other.group.notices.some((n) => n.id === notice.id))
    await member.post({ op: 'decide', id: req.id, accept: true }, 400)
    assert.equal((await friend.get(group)).waiting!.code, req.code)
    await admin.post({ op: 'decide', id: req.id, accept: true })
    const completed = (await admin.get()).board!
    assert.equal(completed.pending.length, 0)
    assert.ok(completed.group.notices.find((n) => n.id === notice.id)?.read.includes(owner.me))
    assert.ok((await friend.get(group)).board)
    await admin.post({ op: 'decide', id: req.id, accept: true }, 400)
  } finally {
    db.close()
  }
})
