import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo'
import { due, hasFour } from '../shared/model'
import { homeOpponents, onCourt } from '../src/home-game'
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

test('A saved vote waits for the others behind playable games and ahead of future bookings', () => {
  const b = makeDemo(now)
  const g = b.group
  const waiting = g.games.find((m) => needsAgreement(m, b.me, now))!
  waiting.review!.approved = [b.me, waiting.slots.find((id) => id !== b.me)!]
  const next = g.games.find((m) => !m.score && m.starts > now)!
  const live = { ...next, starts: now, minutes: 90, paired: true, slots: [...waiting.slots] }
  g.games = [waiting, next]
  assert.equal(homeGame(g, b.me, now), waiting)
  assert.equal(needsAgreement(waiting, b.me, now), false)
  g.games.push(live)
  assert.equal(onCourt(live, now - 1), false)
  assert.equal(onCourt(live, now), true)
  assert.equal(onCourt(live, now + 90 * 60000 - 1), true)
  assert.equal(onCourt(live, now + 90 * 60000), false)
  assert.equal(homeGame(g, b.me, now), live)
  waiting.review!.approved.shift()
  assert.equal(homeGame(g, b.me, now), waiting)
  waiting.review!.approved.push(b.me)
  waiting.review!.acceptedAt = now
  live.cancelled = true
  assert.equal(onCourt(live, now), false)
  assert.equal(homeGame(g, b.me, now), next)
})

test('the comparison uses only known opponents, including after a withdrawal', () => {
  const b = makeDemo(now)
  const game = b.group.games.find((m) => m.id === 'next')!
  const [a, b1, c, d, e] = b.group.order
  game.answers = { [a]: true, [b1]: true, [c]: false }
  const opponents = (viewer: string) => [...homeOpponents(game, viewer, now)]
  assert.deepEqual(opponents(a), [b1])
  game.slots = [a, b1, c, d]
  assert.deepEqual(opponents(a), [b1, c, d])
  assert.deepEqual(opponents(e), [])
  game.paired = true
  // No record on an older summary leaves the teams sealed.
  assert.deepEqual(opponents(a), [])
  game.drawPreview = null
  assert.deepEqual(opponents(a), [c, d])
  assert.deepEqual(opponents(d), [a, b1])
  assert.deepEqual(opponents(e), [])
  game.slots[2] = ''
  assert.deepEqual(opponents(a), [d])
  game.slots[1] = ''
  assert.deepEqual(opponents(a), [d])
  assert.deepEqual(opponents(d), [a])
  game.slots[1] = b1
  game.slots[2] = e
  assert.deepEqual(opponents(a), [e, d])
  assert.deepEqual(opponents(c), [])
  game.cancelled = true
  assert.deepEqual(opponents(a), [])
})
