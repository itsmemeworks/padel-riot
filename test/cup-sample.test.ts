import test from 'node:test'
import assert from 'node:assert/strict'
import { seasonLines } from '../shared/cup-desk.js'
import { cupSample } from '../src/cupSample.js'

test('Cup examples always fill four spaces, rotate equally and count only the sample fixtures', () => {
  for (const count of [...Array.from({ length: 16 }, (_, index) => index + 1), 17, 25, 64]) {
    const ids = Object.freeze(Array.from({ length: count }, (_, i) => 'p' + i))
    for (const format of ['mini', 'full'] as const) {
      const sample = cupSample(ids, format, Infinity)
      const quota = format === 'mini' ? 4 : 12
      const size = Math.max(4, count)
      assert.equal(sample.total, (size * quota) / 4)
      assert.equal(sample.guests.size, size - count)
      assert.equal(sample.rows.length, size)
      assert.deepEqual(
        sample.rows.map((r) => r.total),
        Array(size).fill(quota),
      )
      assert.ok(sample.leaders.length)
      assert.ok(sample.rows.every((r) => r.points === 3 * r.wins + r.draws))
      assert.equal(
        sample.rows.reduce((s, r) => s + r.setDiff, 0),
        0,
      )
      assert.equal(
        sample.rows.reduce((s, r) => s + r.gameDiff, 0),
        0,
      )
      const fixtures = new Set(sample.rows.flatMap((r) => r.played))
      assert.equal(fixtures.size, sample.total)
      for (const match of fixtures) {
        assert.equal(new Set(match.slots).size, 4)
        assert.equal(match.slots.length, 4)
      }
    }
  }
})

test('forward, backward and replay agree on points, draws, open spots and the title', () => {
  const ids = ['open-1', 'other']
  const replay = cupSample(ids, 'mini', 0)
  assert.equal(replay.played, 0)
  assert.equal(replay.last, undefined)
  assert.deepEqual(replay.leaders, [])
  assert.ok(replay.rows.every((r) => !r.total && !replay.earned(r.id)))
  const first = cupSample(ids, 'mini', 1)
  assert.equal(first.played, 1)
  assert.equal(first.guests.has(ids[0]), false)
  assert.equal(first.leaders.length, 2)
  assert.deepEqual(
    first.rows.map((r) => r.points),
    [3, 3, 0, 0],
  )
  for (let step = 2; step <= 4; step++) {
    const prior = cupSample(ids, 'mini', step - 1)
    const current = cupSample(ids, 'mini', step)
    for (const row of current.rows) {
      const change = row.points - prior.rows.find((p) => p.id === row.id)!.points
      assert.equal(change, current.earned(row.id))
      if (step === 3) assert.equal(change, 1)
    }
    if (step === 4) assert.equal(current.leaders[0], ids[0])
  }
  const full = cupSample(ids, 'full', 12)
  assert.deepEqual(full.leaders, ['other'])
  assert.equal(full.rows[0].points, 23)
  assert.deepEqual(cupSample(ids, 'mini', 1).rows, first.rows)
})

test('a first practice win leaves the other pair third, regardless of the waiting list', () => {
  const ids = Array.from({ length: 8 }, (_, i) => String(i))
  const sample = cupSample(ids, 'mini', 1)
  assert.deepEqual(
    seasonLines(sample.rows, sample.quota).map((r) => r.place),
    [1, 1, 3, 3, null, null, null, null],
  )
})
