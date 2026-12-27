import assert from 'node:assert/strict'
import test from 'node:test'
import { make } from './host.js'
import { digest } from '../server/api.js'
import { HOUR } from '../shared/model.js'

const preview = async (group: string, token: string) => ({
  op: 'previewInvite',
  group,
  proof: await digest('padel-riot/invite-preview/v1/' + (await digest(token))),
})

test('invitation preview is read-only and reveals only the invitation details when photos are off', async (t) => {
  const { client, rt, squad, db, advance } = make()
  t.after(() => db.close())
  const { admin, group, token } = await squad(2)
  const guest = client()
  const lookup = await preview(group, token)
  const info = { squad: 'The Test Club', organiser: 'Liv', players: 2, colour: 2 }
  assert.deepEqual(await guest.post(lookup), { invitation: info })
  await admin.act({
    type: 'book',
    booking: {
      day: '2026-11-06',
      time: '23:30',
      minutes: 90,
      timeZone: 'America/New_York',
      venue: 'Private club',
      court: 'Court 9',
      link: '',
    },
  })
  const before = await rt.store.read(group)
  // Friday evening in New York is Saturday in this squad’s time zone.
  assert.deepEqual(await guest.post(lookup), { invitation: { ...info, nextDay: 6 } })
  assert.deepEqual(await rt.store.read(group), before)
  assert.deepEqual((await guest.hit()).lobby!.groups, [])
  await guest.get(group, 403)
  advance(43 * HOUR)
  assert.deepEqual(await guest.post(lookup), { invitation: info })
})

test('expired, invalid, rotated, non-join and missing-squad previews all fail alike', async (t) => {
  const { client, squad, db, advance } = make()
  t.after(() => db.close())
  const { admin, group, token, recovery } = await squad(1)
  const guest = client()
  const invalid = await guest.post(await preview(group, 'x'.repeat(43)), 400)
  assert.deepEqual(invalid, {
    error: 'This invitation has expired or been revoked. Ask for a new link.',
    errorCode: 'validation',
  })
  const other = crypto.randomUUID()
  const fresh = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
  for (const key of [
    await preview(group, token),
    await preview(other, fresh),
    await preview(group, recovery),
  ]) {
    assert.deepEqual(await guest.post(key, 400), invalid)
  }
  advance(48 * HOUR)
  assert.deepEqual(await guest.post(await preview(group, fresh), 400), invalid)
})

test('preview and join share the same access limit', async (t) => {
  const { client, squad, db, advance } = make()
  t.after(() => db.close())
  const { group, token } = await squad(1)
  const lookup = await preview(group, token)
  const guest = client()
  advance(60000)
  for (let i = 0; i < 30; i++) await guest.post(lookup)
  await guest.post({ op: 'join', name: 'Kim', group, token }, 429)
  await guest.post(lookup, 429)
  advance(61000)
  assert.ok((await guest.post({ op: 'join', name: 'Kim', group, token })).waiting)
})

test('a checked invitation tells a visitor when the last place has gone and opens again on a departure', async (t) => {
  const h = make(':memory:', 4)
  t.after(() => h.db.close())
  const { admin, members, group, token } = await h.squad(4)
  const guest = h.client()
  const lookup = await preview(group, token)
  const before = await h.rt.store.read(group)
  const info = { squad: 'The Test Club', organiser: 'Liv', players: 4, full: true }
  assert.deepEqual((await guest.post(lookup)).invitation, info)
  assert.deepEqual(await h.rt.store.read(group), before)
  assert.equal(
    (await guest.post({ op: 'join', group, token, name: 'Mila' }, 400)).error,
    'This squad is full.',
  )
  assert.equal((await guest.post(await preview(group, 'x'.repeat(43)), 400)).invitation, undefined)
  await admin.act({ type: 'retire', player: (await members[3].get()).board!.me })
  assert.deepEqual((await guest.post(lookup)).invitation, {
    squad: 'The Test Club',
    organiser: 'Liv',
    players: 3,
    colour: 3,
  })
  assert.ok((await guest.post({ op: 'join', group, token, name: 'Mila' })).waiting)
})
