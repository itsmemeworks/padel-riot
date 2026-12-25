import { test } from 'node:test'
import assert from 'node:assert/strict'
import { data, make } from './host.js'
import { view } from '../server/mobile.js'
import { name, type Player } from '../shared/model.js'
import { columns, parseCSV } from '../shared/csv.js'
import { exampleGroup } from '../shared/demo.js'

test('both names survive creation, invitation, approval, mobile refresh, and an old client edit', async () => {
  const { client, db } = make()
  try {
    const admin = client(),
      visitor = client()
    const created = await admin.hit(
      { op: 'create', data: { ...data, admin: 'Maristella Night', courtName: '  Star    A  ' } },
      '',
      201,
    )
    const g = created.board!.group,
      group = g.id
    assert.equal(g.players[0].name, 'Maristella Night')
    assert.equal(name(g, g.owner), 'Star A')
    const token = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
    for (const courtName of [
      'Marylyn',
      '🎾',
      'E\u2060ve',
      'x\u0303'.repeat(7),
      'a'.padEnd(300, '\u0308'),
      'x🧑‍🤝‍🧑‍',
      'x\\w',
    ]) {
      await visitor.post({ op: 'join', name: 'Skye Alder', group, token, courtName }, 400)
    }
    const join = await visitor.post({ op: 'join', name: 'Skye Alder', group, token, courtName: 'SKY🦊' })
    assert.equal(join.waiting!.courtName, 'SKY🦊')
    const { id, name: full, courtName } = (await admin.get()).board!.pending[0]
    assert.equal(full, 'Skye Alder')
    assert.equal(courtName, 'SKY🦊')
    const clash = await admin.act(
      { type: 'profile', name: 'Maristella Night', courtName: 'Sky🦊', alias: '' },
      400,
    )
    assert.equal(clash.errorCode, 'courtTaken')
    await admin.post({ op: 'decide', id, accept: true })
    const me = (await visitor.get(group)).board!
    const m = view(me)
    assert.equal(m.nickname, 'Skye Alder')
    const row = m.standings.find((r) => r.id === me.me)!
    assert.equal(row.name, 'Skye Alder')
    assert.equal(row.courtName, 'SKY🦊')
    assert.equal(name(me.group, me.me), 'SKY🦊')
    await visitor.act({ type: 'profile', name: 'Skye Rowan', alias: '' })
    const still = (await visitor.get()).board!
    assert.equal(still.group.players[1].name, 'Skye Rowan')
    assert.equal(name(still.group, me.me), 'SKY🦊')
    await visitor.act({ type: 'profile', name: 'Skye Rowan', alias: '', courtName: 'Sky' })
    assert.equal(name((await admin.get()).board!.group, me.me), 'Sky')
    await visitor.post({ op: 'eraseProfile', confirm: 'Sky' }, 400)
  } finally {
    db.close()
  }
})

test('legacy clients get a unique suggestion, with one private confirmation saved on the server', async () => {
  const { client, db } = make()
  try {
    const a = client(),
      b = client()
    const created = await a.hit({ op: 'create', data: { ...data, admin: 'Finn North' } }, '', 201)
    const group = created.board!.group.id
    const token = (await a.post({ op: 'issue', kind: 'invite' })).token!.value
    await b.post({ op: 'join', group, name: 'Finn Birch', token })
    const req = (await a.get()).board!.pending[0]
    await a.post({ op: 'decide', id: req.id, accept: true })
    const own = (await b.get(group)).board!.group.players[1]
    assert.equal(own.courtName, 'Finn B')
    assert.equal(own.confirmCourtName, true)
    assert.equal((await a.get()).board!.group.players[1].confirmCourtName, undefined)
    await b.act({ type: 'profile', name: own.name, alias: '', courtName: own.courtName })
    const p = (await b.get()).board!.group.players[1]
    assert.equal(p.name, 'Finn Birch')
    assert.equal(p.courtName, 'Finn B')
    assert.equal(p.confirmCourtName, undefined)
  } finally {
    db.close()
  }
})
test('two concurrent requests cannot reserve the same court name or learn the other person’s name', async () => {
  const { squad, client, db } = make()
  try {
    const { group, admin, token } = await squad(1)
    const a = client(),
      b = client()
    const send = async (c: typeof a, full: string, courtName: string) => {
      try {
        return await c.post({ op: 'join', group, token, name: full, courtName })
      } catch (e) {
        assert.match(String(e), /court name/i)
        return {}
      }
    }
    const results = await Promise.all([send(a, 'Noa Pine', 'NoÉ'), send(b, 'Noa Royce', 'noe\u0301')])
    assert.equal(results.filter((r) => 'waiting' in r).length, 1)
    const requests = (await admin.get()).board!.pending
    assert.equal(requests.length, 1)
    const response = await client().post(
      { op: 'join', group, token, name: 'Noa Tree', courtName: 'NOÉ' },
      400,
    )
    assert.equal(response.errorCode, 'courtTaken')
    assert.ok(response.courtSuggestions?.includes('NOÉ T'))
    assert.doesNotMatch(JSON.stringify(response), /Pine|Royce|Liv|session|hash|photo/i)
  } finally {
    db.close()
  }
})
test('imports accept court names, but a possible match to two people needs clarification', () => {
  const g = exampleGroup(4)
  const roster: Player[] = g.players.map((p, i) => ({
    ...p,
    name: ['Lina North', 'Quinn Leaf', 'Tara June', 'Dee Stone'][i],
    courtName: ['Lina', 'Leaf', 'June', 'Stone'][i],
  }))
  g.players = roster
  const raw =
    columns.join(',') +
    '\n' +
    '2025-06-01,20:00,90,Court club,2,Lina,Quinn Leaf,June,Stone,6-3 6-4,no,,Europe/London,'
  assert.deepEqual(
    parseCSV(raw, g, Date.UTC(2026, 0, 1))[0].slots,
    roster.map((p) => p.id),
  )
  roster[1].name = 'Lina'
  assert.throws(() => parseCSV(raw, g, Date.UTC(2026, 0, 1)), /two players/)
})
