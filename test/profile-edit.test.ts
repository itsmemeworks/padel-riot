import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import type { Board } from '../shared/model.js'
import { data, make } from './host.js'

const own = (b: Board) => b.group.players.find((p) => p.id === b.me)!
const draft = (b: Board) => {
  const { name, courtName, alias } = own(b)
  return {
    type: 'profile' as const,
    name: 'Maya Ramos',
    courtName: 'Maya',
    alias: 'Nice one',
    ...(b.profileCheck ? { before: { name, courtName, alias } } : {}),
  }
}
async function linked(t: TestContext) {
  const h = make()
  t.after(() => h.db.close())
  const { admin, members, group } = await h.squad(3, true)
  const second = h.client()
  const token = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
  const original = (await second.post({ op: 'device', token, group })).board!
  const latest = async () => (await admin.get()).board!
  return { admin, members, second, original, latest, store: h.rt.store }
}

test('the profile editor can detect support without probing a write', async (t) => {
  const { latest, second, original } = await linked(t)
  assert.equal(original.profileCheck, true)
  assert.equal((await latest()).profileCheck, true)
  const page = await second.hit(undefined, '?sync=2&group=' + original.group.id)
  assert.equal(page.board?.profileCheck, true)
})

for (const [field, value] of [
  ['name', 'Liv Taylor'],
  ['courtName', 'Livia'],
  ['alias', 'Vamos'],
] as const) {
  test('changing ' + field + ' on a second device preserves both choices', async (t) => {
    const { admin, second, original, latest } = await linked(t)
    const p = own(original)
    const pending = draft(original)
    const other = await admin.act({
      type: 'profile',
      name: p.name,
      courtName: p.courtName,
      alias: p.alias ?? '',
      [field]: value,
    })
    const reply = await second.act(pending, 409, original.revision)
    assert.equal(reply.errorCode, 'conflict')
    assert.equal(reply.courtSuggestions, undefined)
    assert.doesNotMatch(JSON.stringify(reply), /Taylor|Livia|Vamos/)
    const fresh = await latest()
    assert.equal(fresh.revision, other.board!.revision)
    assert.equal(own(fresh)[field], value)
    const saved = (await second.act({ ...pending, before: draft(fresh).before })).board!
    assert.equal(own(saved).name, pending.name)
    assert.equal(own(saved).courtName, pending.courtName)
    assert.equal(own(saved).alias, pending.alias)
  })
}

test('a lost write compares the same original draft against the new winning profile', async (t) => {
  const { admin, second, original, latest, store } = await linked(t)
  const save = store.save
  store.save = async (...args) => {
    store.save = save
    await admin.act({ type: 'profile', name: 'Robin New', courtName: 'Robin', alias: 'Lob' })
    return save(...args)
  }
  const result = await second.write(draft(original), original.revision, 409)
  assert.equal(result.errorCode, 'conflict')
  assert.equal(own(await latest()).name, 'Robin New')
})

test('profile conflicts take priority over a taken court name and a simultaneous phrase change', async (t) => {
  const { admin, second, original, latest } = await linked(t)
  const occupied = original.group.players.find((p) => p.id !== original.me)!
  const first = own(original)
  await admin.act({
    type: 'profile',
    name: 'Liv Green',
    alias: '',
    phrases: { before: [''], values: ['Hello'] },
  })
  const booking = await second.act({ ...draft(original), courtName: occupied.courtName }, 409)
  assert.equal(booking.errorCode, 'conflict')
  assert.equal(booking.courtSuggestions, undefined)
  const fresh = await latest()
  const changed = await second.act(
    { ...draft(fresh), phrases: { before: [first.alias ?? ''], values: ['Ace'] } },
    409,
  )
  assert.equal(changed.errorCode, 'conflict')
  assert.deepEqual(own(await latest()).phrases, ['Hello'])
  const taken = await second.act({ ...draft(fresh), courtName: occupied.courtName }, 400)
  assert.equal(taken.errorCode, 'courtTaken')
})

test('other players and squad preferences do not invalidate a saved identity comparison', async (t) => {
  const { admin, members, second, original, latest } = await linked(t)
  await members[1].act({ type: 'profile', name: 'Jo', alias: 'Ace' })
  await admin.act({ type: 'prefs', name: 'The Club', settings: data.settings })
  const saved = (await second.act(draft(original), 200, original.revision)).board!
  assert.equal(own(saved).courtName, 'Maya')
  const old = await admin.act({ type: 'profile', name: 'Maya S', alias: '' })
  assert.equal(own(old.board!).name, 'Maya S')
  assert.equal((await latest()).group.name, 'The Club')
})

test('a settings draft retains its original guard and can be resubmitted against fresh values', async (t) => {
  const { admin, second, original, latest } = await linked(t)
  const changes = {
    type: 'prefs' as const,
    name: 'The North Court',
    settings: { ...data.settings, venue: 'North' },
  }
  await admin.act({
    type: 'prefs',
    name: 'The South Court',
    settings: { ...data.settings, venue: 'South' },
  })
  assert.equal((await second.act(changes, 409, original.revision)).errorCode, 'conflict')
  const fresh = await latest()
  assert.equal(fresh.group.settings.venue, 'South')
  assert.equal((await second.act(changes, 200, fresh.revision)).board!.group.settings.venue, 'North')
})
