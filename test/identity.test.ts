import { mobile } from '../server/mobile.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { data, make } from './host.js'
import { invitationProof } from '../shared/protocol.js'
import { blankStyle, kitRule, squadKit, samples, greeting, type SquadKit } from '../shared/identity.js'
import { readClub } from '../src/history.js'
import { move } from '../shared/schema.js'
import { change } from '../shared/play.js'
import { makeDemo } from '../shared/demo.js'

// One coloured pixel, with a valid JPEG frame and scan.
const pic =
  'data:image/jpeg;base64,/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC8AIqO/9k='
const hugeFrame = () => {
  const bytes = Buffer.from(pic.split(',')[1], 'base64')
  const start = bytes.indexOf(Buffer.from([0xff, 0xc0]))
  assert.ok(start > 0)
  bytes.writeUInt16BE(65535, start + 5)
  return 'data:image/jpeg;base64,' + bytes.toString('base64')
}
const sound = Buffer.alloc(16000, 77).toString('base64')
function kit() {
  const style = blankStyle()
  style.badge = pic
  style.greetings = ['All right, {name}?']
  style.calls = ['Nice lob', 'Mine!']
  style.clips = [{ label: 'Winner', events: ['teams', 'score'] }]
  return squadKit('Cross court', style, [sound])
}
const save = (k: SquadKit | null, stamp = 0, original = data.name) => ({
  type: 'style' as const,
  kit: k,
  stamp,
  original,
})
test('portable kit accepts only bounded local media, legal events and plain content', () => {
  const good = kit()
  assert(kitRule.safeParse(good).success)
  assert.equal(samples(sound), 8000)
  assert.equal(greeting('Your shot {name}', '£$&'), 'Your shot £$&')
  for (const change of [
    { version: 0 },
    { format: 'fake' },
    { owner: 'random' },
    { permission: true },
    { audio: [] },
    { audio: ['A'.repeat(130000)] },
    { audio: ['A'.repeat(4004)] },
    { audio: ['https://example.org/clip'] },
    { audio: ['a'.repeat(3000) + '='] },
  ])
    assert.equal(kitRule.safeParse({ ...good, ...change }).success, false)
  for (const change of [
    { badge: 'https://example.org/pic' },
    { badge: 'data:image/jpeg;base64,/9j/ABCD' },
    { badge: pic.slice(0, -4) },
    { badge: hugeFrame() },
    { starters: [{ name: 'Maya', photo: hugeFrame() }] },
    { badge: 'data:image/svg+xml;base64,XXXXX' },
    { css: 'body{}' },
    { palette: 'url()' },
    { calls: ['A b c'] },
    { calls: ['12345678901'] },
    { calls: ['Lob', 'lob'] },
    { greetings: ['Hi\non another line'] },
    { clips: [{ label: 'yo', events: ['invalid'] }] },
    {
      starters: [
        { name: 'Ren', photo: pic },
        { name: 'REN', photo: pic },
      ],
    },
  ])
    assert.equal(kitRule.safeParse({ ...good, style: { ...good.style, ...change } }).success, false)
  assert(!move.safeParse({ ...save(good), settings: { photos: true } }).success)
})
test('only the organiser can style a squad, voices are opt-in and sync sends changes once', async () => {
  const { squad, client, rt, db } = make()
  try {
    const {
      group,
      members: [admin, mate],
      token,
    } = await squad(2)
    const extra = await squad(1)
    const pending = client()
    await pending.post({ op: 'join', name: 'Andy', group, token })
    const before = (await mate.get()).board!
    await mate.act(save(kit()), 400)
    await mate.hit(
      { op: 'action', action: save(kit()), group, revision: before.revision },
      '?kit=' + group,
      403,
    )
    const next = (await admin.act(save(kit()))).board!
    const stamp = next.group.styleAt!
    assert.equal(stamp, next.revision)
    assert.equal(next.group.name, 'Cross court')
    assert.equal(next.group.style?.badge, pic)
    assert.equal(next.group.audio, undefined)
    const head = (await rt.store.read(group))!.body
    assert(!head.includes(pic) && !head.includes('Nice lob') && !head.includes(sound))
    assert(next.space!.styleBytes! > sound.length)
    const audio = '?group=' + group + '&audio=' + stamp
    assert.deepEqual((await mate.hit(undefined, audio)).audio, [sound])
    await extra.admin.hit(undefined, audio, 403)
    await pending.hit(undefined, audio, 403)
    await client().hit(undefined, audio, 403)
    const read = async (query: string) => mate.hit(undefined, query)
    const latest = (await readClub(group, before, undefined, false, undefined, rt.now!(), read)).board!
    assert.equal(latest.group.style!.badge, pic)
    assert.equal(latest.group.audio, undefined)
    await admin.act(save(kit(), 0, 'Cross court'), 400)
    await admin.act({ type: 'prefs', name: 'Cross court', settings: data.settings })
    const delta = await read('?group=' + group + '&sync=2&after=' + latest.revision)
    assert.equal(delta.sync!.style, false)
    assert.equal(delta.board!.group.style, undefined)
    const merged = (await readClub(group, latest, undefined, false, undefined, rt.now!(), read)).board!
    assert.equal(merged.group.style!.badge, pic)
    await admin.act(save(null, stamp, 'Cross court'))
    const cleared = (await readClub(group, merged, undefined, false, undefined, rt.now!(), read)).board!
    assert.equal(cleared.group.style, undefined)
    assert.equal(await rt.store.audio(group), undefined)
    await mate.hit(undefined, audio, 400)
  } finally {
    db.close()
  }
})
test('starter photos wait for approval, respect player edits and disappear on photo reset', async () => {
  const { squad, client, rt, db } = make()
  try {
    const {
      admin,
      members: [, member],
      group,
      token,
    } = await squad(2)
    const pack = kit()
    pack.style.starters = ['liv', 'A1', 'Bela', 'Chris'].map((name) => ({ name, photo: pic }))
    await admin.act(save(pack), 400)
    const prefs = { ...data.settings, photos: true }
    await admin.act({ type: 'prefs', name: data.name, settings: prefs })
    await member.act({ type: 'profile', name: 'A1', alias: '', photo: '' })
    const after = (await admin.act(save(pack))).board!
    assert.equal(after.group.players[0].photo, pic)
    assert(!after.group.players[1].photo)
    assert.deepEqual(
      after.group.style?.starters.map((p) => p.name),
      ['Bela', 'Chris'],
    )
    assert.deepEqual((await member.get()).board!.group.style?.starters, [])
    const newcomer = client()
    await newcomer.post({ op: 'join', group, token, name: 'bela' })
    const { pending } = (await admin.get()).board!
    await admin.post({ op: 'decide', id: pending[0].id, accept: true })
    const approved = (await newcomer.get(group)).board!
    assert.equal(approved.group.players.at(-1)?.photo, pic)
    const now = (await admin.get()).board!
    assert.equal(now.group.style?.starters.length, 1)
    const size = async () =>
      Buffer.byteLength((await rt.store.style(group))!.body) +
      Buffer.byteLength((await rt.store.audio(group))!.audio)
    assert.equal(now.space!.styleBytes, await size())
    const cleared = (await admin.act({ type: 'prefs', name: 'Cross court', settings: data.settings }))
      .board!
    assert.equal(cleared.group.style?.starters.length, 0)
    assert.equal(cleared.space!.photoBytes, 0)
    assert.equal(cleared.space!.styleBytes, await size())
    assert.equal(cleared.group.style?.badge, pic)
    await admin.post({ op: 'delete', confirm: 'Cross court' })
    assert.equal(await rt.store.style(group), undefined)
  } finally {
    db.close()
  }
})
test('large voice packs require an organiser, count towards storage and respect limits', async () => {
  const { squad, db, rt } = make()
  try {
    const { group, admin } = await squad(1)
    const stamp = (await admin.get()).board!.revision
    const large = kit()
    large.audio = Array(8).fill(Buffer.alloc(96000).toString('base64'))
    large.style.clips = Array(8).fill(large.style.clips[0])
    assert(kitRule.safeParse(large).success)
    const op = { op: 'action', group, revision: stamp, action: save(large) }
    await admin.hit(op, '', 400)
    rt.archiveBudget = 1_000_000
    await admin.hit(op, '?kit=' + group, 400)
    assert(!(await rt.store.style(group)))
    rt.archiveBudget = 2_000_000
    await admin.hit(op, '?kit=' + group)
    assert((await admin.get()).board!.space!.styleBytes! > 1_000_000)
    await admin.hit(op, '?kit=' + group, 409)
  } finally {
    db.close()
  }
})
test('a registered call or a player catchphrase works like an emoji, arbitrary strings do not', () => {
  const { group: g, me } = makeDemo()
  change(g, me, save(kit(), 0, g.name))
  change(g, me, { type: 'profile', name: 'Maya', alias: 'Yours!' })
  const react = (emoji: string) => change(g, me, { type: 'react', game: 'next', emoji })
  for (const call of ['Nice lob', 'Yours!', '😂', '']) react(call)
  assert.throws(() => react('Anything'))
  assert.throws(() => change(g, 'p1', save(null, 1, g.name)))
})

test('the organiser’s photo survives setup and approval photos never overwrite a member’s own choice', async () => {
  const { client, db, rt } = make()
  try {
    const admin = client(),
      member = client(),
      other = client()
    const settings = { ...data.settings, photos: true }
    await admin.hit({ op: 'create', data: { ...data, photo: pic } }, '', 400)
    const created = await admin.hit({ op: 'create', data: { ...data, settings, photo: pic } }, '', 201)
    const group = created.board!.group.id
    const first = (await admin.get()).board!
    assert.equal(first.group.players[0].photo, pic)
    assert.equal(first.group.players[0].chosePhoto, true)
    assert.equal(first.space?.photoBytes, pic.length)
    assert.equal((await rt.store.photos(group)).length, 1)
    const token = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
    await member.post({ op: 'join', group, name: 'Sam', token })
    const [pending] = (await admin.get()).board!.pending
    assert.equal((await rt.store.photos(group)).length, 1)
    await admin.post({ op: 'decide', id: pending.id, accept: true, photo: pic })
    const sam = (await member.get(group)).board!
    const samId = sam.group.players[1].id
    assert.equal(sam.group.players[1].photo, pic)
    assert.equal((await rt.store.photos(group)).length, 2)
    assert.equal((await admin.get()).board!.space?.photoBytes, pic.length * 2)
    await member.act({ type: 'profile', name: 'Sam', alias: '', photo: '' })
    await admin.act({ type: 'starter', player: samId, photo: pic }, 400)
    assert.equal((await member.get()).board!.group.players[1].photo, undefined)
    await other.post({ op: 'join', group, name: 'Other', token })
    const [later] = (await admin.get()).board!.pending
    await admin.post({ op: 'decide', id: later.id, accept: true })
    const otherId = (await other.get(group)).board!.group.players[2].id
    const image = { type: 'starter' as const, player: otherId, photo: pic }
    await member.act(image, 400)
    await admin.act(image)
    assert.equal((await other.get()).board!.group.players[2].photo, pic)
    await admin.act(image, 400)
    await other.act({ type: 'profile', name: 'Other', alias: '', photo: pic })
    await admin.act(image, 400)
    await admin.act({ type: 'prefs', name: data.name, settings: data.settings })
    assert.equal((await rt.store.photos(group)).length, 0)
  } finally {
    db.close()
  }
})

test('Only explicit organiser editing can fetch the complete native kit. Revisions protect photos and recordings.', async () => {
  const { db, rt, squad } = make()
  try {
    const {
      group,
      admin,
      members: [, member],
    } = await squad(2)
    const another = await squad()
    const fetchKit = async (key: string, q: string, body?: unknown) => {
      const req = new Request('https://squad.example/api/mobile?' + q, {
        method: body ? 'POST' : 'GET',
        headers: {
          'X-Riot-Native': body ? 'Android' : 'iOS',
          'X-Riot-Devices': key,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      return mobile(req, rt)
    }
    const read = (stamp: number, key = admin.mobileHeader(group)) =>
      fetchKit(key, 'group=' + group + '&kitAt=' + stamp)
    assert.equal((await read(0, '')).status, 403)
    assert.equal((await read(0, member.mobileHeader(group))).status, 403)
    assert.equal((await read(0, another.admin.mobileHeader(another.group))).status, 403)
    assert.deepEqual(await (await read(0)).json(), { editingKit: squadKit(data.name, blankStyle(), []) })
    const post = async (
      action: ReturnType<typeof save>,
      revision: number,
      key = admin.mobileHeader(group),
    ) => fetchKit(key, 'kit=' + group, { op: 'action', action, group, revision })
    const initial = (
      await admin.act({ type: 'prefs', name: data.name, settings: { ...data.settings, photos: true } })
    ).board!
    const original = kit()
    original.style.palette = 'electric'
    original.style.starters = [{ name: 'Nina', photo: pic }]
    original.style.clips = Array(3).fill(original.style.clips[0])
    original.audio = Array(3).fill('A'.repeat(128000))
    assert.equal((await post(save(original), initial.revision, member.mobileHeader(group))).status, 403)
    assert.equal((await post(save(original), initial.revision)).status, 200)
    const edited = (await admin.get()).board!
    assert.equal((await read(0)).status, 400)
    const stamp = edited.group.styleAt!
    assert.equal((await read(stamp, member.mobileHeader(group))).status, 403)
    const payload = (await (await read(stamp)).json()) as { editingKit: SquadKit }
    assert.deepEqual(payload.editingKit, original)
    for (const p of [admin, member]) {
      const snapshot = await (await fetchKit(p.mobileHeader(group), 'group=' + group + '&lens=1')).text()
      const { club } = JSON.parse(snapshot)
      assert.equal(club.editStamp, p === admin ? stamp : undefined)
      assert.equal(club.look?.palette, original.style.palette)
      assert.equal(club.look.stamp, stamp)
      assert.equal(club.look.badge, original.style.badge)
      assert.deepEqual(club.look.clips, original.style.clips)
      assert.equal(club.look.starters, undefined)
      assert(
        !snapshot.includes('Nina') &&
          !snapshot.includes(original.audio[0]) &&
          !snapshot.includes('editingKit'),
      )
    }
    payload.editingKit.style.lines = ['Return of the lob']
    const a = save(payload.editingKit, stamp, edited.group.name)
    assert.equal((await post(a, edited.revision)).status, 200)
    assert.equal((await post(a, edited.revision)).status, 409)
    const saved = (await admin.get()).board!
    assert.equal((await post(a, saved.revision)).status, 400)
    assert.deepEqual(await (await read(saved.group.styleAt!)).json(), payload)
    assert.equal(
      (await post(save(null, saved.group.styleAt!, saved.group.name), saved.revision)).status,
      200,
    )
    const cleared = (await admin.get()).board!
    assert.deepEqual(await (await read(cleared.group.styleAt!)).json(), {
      editingKit: squadKit(saved.group.name, blankStyle(), []),
    })
  } finally {
    db.close()
  }
})

test('a valid invite can show only current squad photos while photo sharing is on', async (t) => {
  const { client, squad, db } = make()
  t.after(() => db.close())
  const { admin, group, members, token } = await squad(3)
  const guest = client()
  const preview = { op: 'previewInvite', group, proof: await invitationProof(token) }
  const enabled = { ...data.settings, photos: true }
  await admin.act({ type: 'prefs', name: data.name, settings: enabled })
  const pack = kit()
  pack.style.starters = [
    { name: 'Future', photo: pic },
    { name: 'liv', photo: pic },
  ]
  await admin.act(save(pack))
  const other = members[1]
  await other.act({ type: 'profile', name: 'A1', alias: '', photo: pic })
  const info = { squad: 'Cross court', organiser: 'Liv', players: 3, colour: 3 }
  assert.deepEqual(await guest.post(preview), { invitation: { ...info, photos: [pic, pic] } })
  await admin.act({ type: 'retire', player: (await other.get()).board!.me })
  assert.deepEqual(await guest.post(preview), {
    invitation: { ...info, players: 2, colour: 1, photos: [pic] },
  })
  await admin.act({ type: 'prefs', name: 'Cross court', settings: data.settings })
  assert.deepEqual(await guest.post(preview), { invitation: { ...info, players: 2, colour: 1 } })
  await admin.post({ op: 'issue', kind: 'invite' })
  const revoked = await guest.post(preview, 400)
  assert.equal(revoked.invitation, undefined)
  assert(!JSON.stringify(revoked).includes(pic))
})

test('an invitation and its waiting room can match the court without fetching private media', async (t) => {
  const { client, squad, db, rt } = make()
  t.after(() => db.close())
  const { admin, group, token } = await squad(2)
  const guest = client()
  const lookup = { op: 'previewInvite', group, proof: await invitationProof(token) }
  const pack = kit()
  pack.style.palette = 'clay'
  await admin.act(save(pack))
  const info = { squad: pack.name, organiser: data.admin, players: 2, colour: 2 }
  const { style, audio } = rt.store
  rt.store.style = rt.store.audio = async () => assert.fail('Joining should not open the kit')
  const saved = await rt.store.read(group)
  assert.deepEqual(await guest.post(lookup), { invitation: { ...info, palette: 'clay' } })
  assert.deepEqual(await rt.store.read(group), saved)
  const pending = await guest.post({ op: 'join', name: 'Kim', group, token })
  assert.equal(pending.waiting?.palette, 'clay')
  assert.equal((await guest.get(group)).waiting?.palette, 'clay')
  assert.doesNotMatch(JSON.stringify(pending), /image\/jpeg|Winner|Nice lob|greetings|starters|badge/)
  rt.store.style = style
  rt.store.audio = audio
  const club = async () => (await admin.get()).board!.group
  pack.style.palette = 'violet'
  await admin.act(save(pack, (await club()).styleAt!, pack.name))
  assert.equal((await guest.get(group)).waiting?.palette, 'violet')
  assert.deepEqual(await guest.post(lookup), { invitation: { ...info, palette: 'violet' } })
  await admin.act(save(null, (await club()).styleAt!, pack.name))
  assert.deepEqual(await guest.post(lookup), { invitation: info })
  assert.equal((await guest.get(group)).waiting?.palette, undefined)
})

test('issuing a new invite upgrades a previously saved court without moving its media', async (t) => {
  const { client, squad, db, rt } = make()
  t.after(() => db.close())
  const { admin, group } = await squad(2)
  const pack = kit()
  pack.style.palette = 'mint'
  await admin.act(save(pack))
  const original = await rt.store.style(group)
  db.prepare("UPDATE riot_groups SET body=json_remove(body, '$.invitePalette') WHERE id=?").run(group)
  const token = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
  assert.deepEqual(await rt.store.style(group), original)
  const lookup = { op: 'previewInvite', group, proof: await invitationProof(token) }
  const guest = client()
  assert.equal((await guest.post(lookup)).invitation?.palette, 'mint')
  assert.equal((await guest.post({ op: 'join', name: 'Kim', group, token })).waiting?.palette, 'mint')
  await admin.post({ op: 'cancel', kind: 'invite' })
  assert.equal((await guest.post(lookup, 400)).invitation, undefined)
})
