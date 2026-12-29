import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { makeDemo } from '../shared/demo.js'
import { history } from '../shared/model.js'
import { connections } from '../shared/season.js'
import { parseScore } from '../shared/csv.js'

const at = Date.parse('2026-12-14T18:00:00Z')
test('profile comparisons need three appearances together or five on opposite sides', () => {
  const { group } = makeDemo(at, 8)
  const games = history(group, at).slice(0, 8)
  for (const [i, game] of games.entries()) {
    game.slots = i < 3 ? ['p0', 'p1', 'p3', 'p5'] : ['p0', 'p2', 'p4', 'p6']
    game.score = parseScore(i < 3 || i >= 6 ? '2-6 3-6' : '6-4 6-1')
  }
  const rivals = connections(games, group.players, 'p0', false)
  assert.deepEqual(
    rivals.rows.map((r) => r.total),
    [3, 3, 5, 5],
  )
  assert.equal(rivals.highlight?.other, 'p4')
  assert.equal(rivals.highlight?.wins, 3)
  assert.equal(rivals.highlight?.losses, 2)
  assert.ok('minimum' in rivals && rivals.minimum === 5)
  const pairs = connections(games, group.players, 'p0', true)
  assert.ok('minimum' in pairs && pairs.minimum === 3)
  assert.equal(pairs.highlight?.other, 'p2')
  const early = connections(games.slice(0, 2), group.players, 'p0', false)
  assert.equal(early.highlight?.total, 2)
  assert.equal(early.rows.length, 2)
})
