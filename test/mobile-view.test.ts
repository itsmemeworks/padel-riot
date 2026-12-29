import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { makeDemo } from '../shared/demo'
import { change, boardFor, filterBoard } from '../shared/play'
import { reservePosition } from '../shared/standby'
import { view } from '../server/mobile-view'

test('one mobile presentation for local examples and a filtered player board, independent of transport', () => {
  const at = Date.UTC(2026, 2, 20, 16)
  const b = makeDemo(at, 8)
  const read = (me: string) =>
    view({ ...b, group: boardFor(b.group, me, at), me }, 0, 144, true, true, true)
  const before = structuredClone(b)
  const player = read('p1')
  assert.deepEqual(b, before)
  assert.equal(player.admin, false)
  assert.equal(player.me, 'p1')
  assert.equal(player.standings.length, 8)
  assert.ok(player.season && player.results)
  assert.equal(read('p0').admin, true)
  change(b.group, 'p1', { type: 'answer', game: 'next', yes: false }, at)
  assert.equal(read('p1').matches.find((m) => m.id === 'next')?.reply, false)
  assert.notEqual(read('p0').matches.find((m) => m.id === 'next')?.reply, false)
  for (const path of ['mobile-view', 'season', 'insights']) {
    const text = readFileSync(new URL('../server/' + path + '.ts', import.meta.url), 'utf8')
    assert.doesNotMatch(
      text,
      /from ['"]\.\/(?:api|mobile|worker|node|archive|store)\.js|(?:\bfetch|localStorage|XMLHttpRequest)\s*[.(]/,
    )
  }
})

test('a disposable read gives each player the same board as an isolated copy', () => {
  const at = Date.UTC(2026, 2, 20, 16)
  const { group } = makeDemo(at, 8)
  const [host, member, third] = group.players
  member.muteChat = true
  third.blocked = [member.id]
  const original = structuredClone(group)
  for (const { id } of [member, host, third]) {
    const fresh = structuredClone(group)
    const result = filterBoard(fresh, id, at)
    assert.equal(result, fresh)
    assert.deepEqual(result, boardFor(group, id, at))
    assert.deepEqual(group, original)
  }
})

test('in-memory practice has every match detail without expanding server responses', () => {
  const at = Date.UTC(2026, 2, 20, 16)
  const b = makeDemo(at, 8)
  const board = { ...b, group: boardFor(b.group, b.me, at) }
  const list = (input: typeof board, local = false) =>
    view(input, 0, 144, true, true, true, undefined, local).matches
  const review = (items: ReturnType<typeof list>) => items.find((m) => m.id === 'review')?.scoreCheck
  const guide = (items: ReturnType<typeof list>) => items.find((m) => m.id === 'next')?.turnGuide
  assert.equal(review(list(board)), undefined)
  assert.equal(guide(list(board)), undefined)
  assert.equal(review(list(board, true))?.approved.length, 3)
  assert.equal(guide(list(board, true))?.runs.length, 7)
  const real = { ...board, group: { ...board.group, id: 'a-club' } }
  assert.equal(review(list(real, true)), undefined)
  assert.equal(guide(list(real, true)), undefined)
})

test('a rotation rest is visible from the lock, independently of the later team draw', () => {
  const at = Date.UTC(2026, 2, 20, 16)
  const b = makeDemo(at, 6)
  const g = b.group
  const m = g.games.find((f) => f.id === 'next')!
  const read = (me: string, rich = true) =>
    view({ ...b, group: boardFor(g, me, at), me }, 0, 24, false, rich).matches.find(
      (row) => row.id === m.id,
    )!
  assert.equal(read('p0').onBench, undefined)
  assert.equal(reservePosition(m, 'p0'), undefined)
  change(g, g.owner, { type: 'lock', mode: 'rotation', friendly: true, game: m.id }, at)
  assert.equal(m.paired, false)
  assert.equal(m.waiting.length, 1)
  const [resting] = m.waiting
  const [playing] = m.slots
  assert.equal(reservePosition(m, resting), 1)
  assert.equal(reservePosition(m, playing), undefined)
  assert.equal(read(resting).reply, true)
  assert.equal(read(resting).onBench, true)
  assert.equal(read(playing).onBench, false)
  assert.equal(read(resting, false).onBench, undefined)
  assert.equal(read(resting).canPair, resting === g.owner || resting === m.by)
  assert.equal(read(resting).canPredict, false)
  assert.equal(read(resting).calls, undefined)
  change(g, 'p5', { type: 'answer', yes: true, game: m.id }, at + 1)
  assert.deepEqual(read('p5').waiting, [resting, 'p5'])
  assert.equal(read('p5').onBench, false)
  assert.equal(reservePosition(m, 'p5'), 2)
  change(g, g.owner, { type: 'pair', game: m.id }, at + 2)
  assert.equal(read(resting).onBench, true)
  assert.equal(read(resting).canPredict, true)
  change(g, playing, { type: 'answer', yes: false, game: m.id }, at + 3)
  assert.equal(read(resting).onBench, false)
  assert.ok(read(resting).slots.includes(resting))
  assert.deepEqual(read('p5').waiting, ['p5'])
  assert.equal(reservePosition(m, resting), undefined)
  assert.equal(reservePosition(m, 'p5'), 1)
})

test('a past free period belongs only to its player and never becomes current access', () => {
  const at = Date.UTC(2026, 2, 20, 16)
  const b = makeDemo(at, 5)
  const ended = at - 60000
  const mine = view({ ...b, freeEnded: ended, passes: { mine: false, ready: {} } }, 0, 24, false, true)
  assert.equal(mine.freeThrough, undefined)
  assert.equal(mine.freeEnded, ended)
  assert.equal(mine.passes?.mine, false)
  assert.equal(JSON.stringify(mine.standings).includes(String(ended)), false)
  assert.equal('freeEnded' in JSON.parse(JSON.stringify(view(b))), false)
})

test('former players stay in historical results with no current league place', () => {
  const at = Date.UTC(2026, 2, 20, 16)
  const b = makeDemo(at, 6)
  const former = b.group.players.at(-1)!
  former.retired = true
  const club = view(b, 0, 24, true, true)
  const book = club.season!
  const i = book.roster.findIndex((r) => r.id === former.id)
  assert.ok(i >= 0 && book.results.some((m) => m.four.includes(i)))
  assert.equal(book.roster[i].retired, true)
  assert.equal(book.roster.filter((r) => r.retired).length, 1)
  assert.equal(
    club.standings.some((r) => r.id === former.id),
    false,
  )
  assert.equal(book.progress[former.id], undefined)
})
