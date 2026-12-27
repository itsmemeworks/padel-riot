import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo'
import { due, hasFour } from '../shared/model'
import { homeGame, gameStage, needsAgreement, nightJobs } from '../src/stage'
const now = Date.UTC(2026, 10, 14, 12)

test('Home asks for agreement before showing the next fixture, with no duplicate job', () => {
  const b = makeDemo(now),
    g = b.group
  const m = g.games.find((m) => needsAgreement(m, b.me, now))!
  assert.ok(m)
  assert.equal(homeGame(g, b.me, now), m)
  assert.equal(gameStage(g, m, b.me, now), 'agree')
  assert.ok(!nightJobs(b, m, now).some((j) => j.game === m))
  m.review!.approved.push(b.me)
  assert.notEqual(homeGame(g, b.me, now), m)
})
test('Only participants have a score to approve and a dispute never expires by silence', () => {
  const b = makeDemo(now),
    g = b.group
  const m = g.games.find((m) => needsAgreement(m, b.me, now))!
  assert.equal(needsAgreement(m, 'absent', now), false)
  assert.equal(needsAgreement(m, b.me, due(m)), false)
  m.review!.change = { by: m.by, at: now, score: m.score!, approved: [] }
  assert.equal(needsAgreement(m, b.me, due(m)), true)
})
test('Missing results outrank replies but a cancelled match never does', () => {
  const b = makeDemo(now),
    g = b.group
  const m = g.games.find((m) => !!m.score && m.slots.includes(b.me) && hasFour(m))!
  const next = g.games.find((m) => !m.score && m.starts > now)!
  delete m.score
  delete m.review
  m.paired = true
  g.games = [next, m]
  assert.equal(homeGame(g, b.me, now), m)
  m.cancelled = true
  assert.equal(homeGame(g, b.me, now), next)
  next.cancelled = true
  assert.equal(homeGame(g, b.me, now), undefined)
})
