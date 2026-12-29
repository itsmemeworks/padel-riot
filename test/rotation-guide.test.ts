import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { booking, initial, shift, type Board } from '../shared/model.js'
import { parseScore } from '../shared/csv.js'
import { boardFor, change } from '../shared/play.js'
import { lineup, rotation } from '../shared/rotation.js'
import { view } from '../server/mobile-view.js'
import { data } from './host.js'

const now = Date.parse('2026-11-13T09:00Z')
function board() {
  const g = initial('club', 'Five friends', { id: 'a', name: 'Ari' }, data.settings)
  for (const id of ['b', 'c', 'd', 'e']) {
    g.players.push({ id, name: 'Member ' + id })
    g.order.push(id)
  }
  const match = (day: number) =>
    booking(
      'day' + day,
      {
        day: shift('2026-11-13', day),
        time: '19:00',
        minutes: 90,
        venue: 'West',
        court: 'One',
        link: '',
      },
      'a',
    )
  const past = (day: number, slots: string[]) => {
    const m = match(day)
    m.slots = slots
    m.paired = true
    m.score = parseScore('6-4 6-4')
    g.games.unshift(m)
    return m
  }
  const four = ['a', 'b', 'c', 'd']
  const other = ['b', 'c', 'd', 'e']
  past(-27, four)
  past(-26, other).rested = ['a']
  for (let i = -25; i <= -7; i++) past(i, four).imported = true
  past(-6, other).answers.a = false
  past(-5, other).imported = true
  past(-4, four).cancelled = true
  const upcoming = match(1)
  g.games.unshift(upcoming)
  const read = (me = 'a', rich = true, detail?: string) => {
    const snapshot: Board = {
      group: boardFor(g, me, now),
      me,
      now,
      revision: 1,
      pending: [],
      devices: [],
      detail,
    }
    return view(snapshot, 0, 24, false, rich)
  }
  return { g, upcoming, read }
}

test('a real rotation rest resets the count. Imports, a declined game and a missing reply are distinct', () => {
  const { g, read } = board()
  const line = rotation(g).find((r) => r.id === 'a')!
  assert.deepEqual([line.run, line.played, line.rests], [19, 20, 1])
  assert.deepEqual(
    read().restOrder!.find((r) => r.id === 'a'),
    { id: 'a', run: 19, rested: true },
  )
  g.games.find((m) => m.id === 'day-5')!.rested = ['a']
  assert.equal(rotation(g).find((r) => r.id === 'a')?.run, 0)
  assert.equal(read().restOrder!.find((r) => r.id === 'a')?.run, 0)
})

test('a Cup roster changes the next waiting player without changing the normal rest order', () => {
  const { g, read, upcoming: m } = board()
  g.players.find((p) => p.id === 'e')!.retired = true
  change(g, 'a', { type: 'cup', title: 'Winter', format: 'mini' }, now)
  g.players.push({ id: 'new', name: 'Nora' })
  g.order.push('new')
  m.answers = { a: true, b: true, c: true, d: true, new: true }
  const general = lineup(g, m, false, true, now)
  const official = lineup(g, m, false, false, now)
  assert.equal(general.four.includes('new'), true)
  assert.deepEqual(official.queue, ['new'])
  assert.deepEqual(g.cups[0].roster, ['a', 'b', 'c', 'd'])
  for (const id of ['new', 'a']) {
    const home = read(id)
    assert.equal(home.restOrder!.find((r) => r.id === 'new')!.run, 0)
    assert.deepEqual(home.restOrder![0].id, general.queue[0])
    assert.ok('restGuide' in home)
    assert.deepEqual(home.restGuide, {
      game: m.id,
      cup: g.cups[0].id,
      title: 'Winter',
      queue: ['new'],
      friendly: general.queue,
      outsideCup: ['new'],
    })
    const detail = read(id, true, m.id)
    const guide = detail.matches.find((x) => x.id === m.id)!.turnGuide!
    assert.deepEqual(guide.order.slice(4), official.queue)
    assert.deepEqual(guide.friendly.slice(4), general.queue)
    assert.ok('outsideCup' in guide)
    assert.deepEqual(guide.outsideCup, ['new'])
  }
  const old = JSON.parse(JSON.stringify(read('new', false, m.id)))
  assert.equal(old.restGuide, undefined)
  m.answers.a = false
  assert.equal(JSON.parse(JSON.stringify(read())).restGuide, undefined)
  m.answers.a = true
  change(g, 'a', { type: 'lock', game: m.id, mode: 'rotation', friendly: false }, now)
  assert.deepEqual(m.waiting, official.queue)
  const signed = structuredClone(m.records[0])
  const status = (id: string, rich = true) => read(id, rich).matches.find((x) => x.id === m.id)!
  for (const id of ['a', 'new']) {
    assert.deepEqual(status(id).outsideCup, ['new'])
    assert.deepEqual(status(id).draws[0].outsideCup, ['new'])
    assert.equal(status(id, false).outsideCup, undefined)
    assert.equal(status(id, false).draws[0].outsideCup, undefined)
  }
  // A late reply goes to the back and cannot be a reason for the original rest.
  g.players.push({ id: 'late', name: 'Kai' })
  g.order.push('late')
  change(g, 'late', { type: 'answer', game: m.id, yes: true }, now + 1)
  assert.deepEqual(status('late').waiting, ['new', 'late'])
  assert.deepEqual(status('late').outsideCup, ['new'])
  assert.deepEqual(m.records[0], signed)
  assert.equal(JSON.parse(JSON.stringify(read())).restGuide, undefined)
})
