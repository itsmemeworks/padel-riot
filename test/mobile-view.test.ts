import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { makeDemo } from '../shared/demo'
import { change, boardFor } from '../shared/play'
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
