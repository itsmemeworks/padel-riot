import { test } from 'node:test'
import assert from 'node:assert/strict'
import { change } from '../shared/play.js'
import { move } from '../shared/schema.js'
import { kickoff, initial, booking, HOUR, possibleStarts } from '../shared/model.js'
import { rematch, conflict, availability, openPolls } from '../shared/schedule.js'
import { make, data } from './host.js'
const first = {
  day: '2027-03-25',
  time: '19:30',
  minutes: 75,
  venue: 'West Wall',
  court: 'Court 8',
  link: 'https://app.playtomic.com/t/Example1',
  timeZone: 'Europe/London',
}
const at = kickoff(first)
test('a rematch keeps the court clock across DST, drops identifiers and skips weeks that passed', () => {
  const m = booking('fixture', first, 'aa')
  m.answers.aa = true
  m.slots = ['aa', 'bb', 'cc', 'dd']
  m.messages = []
  const original = structuredClone(m)
  const next = rematch(m, at)
  assert.equal(kickoff(next) - at, 167 * HOUR)
  assert.deepEqual(next, { ...first, day: '2027-04-01', court: '', link: '', later: false })
  assert.equal(rematch(m, kickoff(next) - 1).day, next.day)
  assert.equal(rematch(m, kickoff(next)).day, '2027-04-08')
  assert.equal(rematch(m, Date.parse('2028-01-05T12:00Z')).day, '2028-01-06')
  const spring = rematch({ ...first, day: '2027-03-21', time: '01:30' }, 0)
  assert.deepEqual(possibleStarts(spring), [])
  const autumn = rematch({ ...first, day: '2027-10-24', time: '01:30' }, 0)
  assert.equal(possibleStarts(autumn).length, 2)
  assert.deepEqual(m, original)
})
test('poll conversion requires author or organiser. It cannot transfer attendance, turns or links', () => {
  const g = initial('club', 'West', { id: 'aa', name: 'Maia' }, data.settings)
  g.players.push({ id: 'bb', name: 'Bea' }, { id: 'cc', name: 'Leo' })
  g.order.push('bb', 'cc')
  const act = (id: string, a: object, t = at - 1000) => change(g, id, move.parse(a), t)
  act('bb', { type: 'ask', booking: first })
  const p = g.polls![0]
  assert.equal(g.games.length, 0)
  assert.equal(p.link + p.court, '')
  assert.deepEqual(p.votes, {})
  assert.throws(() => act('bb', { type: 'ask', booking: first }))
  const poll = p.id
  assert.throws(() => act('cc', { type: 'closePoll', poll }))
  assert.throws(() => act('cc', { type: 'book', poll, booking: first }))
  assert.throws(() => act('cc', { type: 'vote', poll, yes: true }, at))
  assert.equal(availability(g, at, poll), undefined)
  assert.deepEqual(openPolls(g, at), [])
  act('cc', { type: 'vote', poll, yes: true })
  assert.equal(act('cc', { type: 'vote', poll, yes: true }).unchanged, true)
  const b = availability(g, at - 1000, poll)!
  assert.ok(b)
  assert.equal(b.link + b.court, '')
  act('aa', { type: 'book', poll, booking: b })
  assert.deepEqual(g.polls, [])
  const m = g.games[0]
  assert.deepEqual(m.answers, {})
  assert.deepEqual(m.slots, [])
  assert.deepEqual(m.records, [])
  assert.deepEqual(g.order, ['aa', 'bb', 'cc'])
  assert.equal(conflict(g, b)?.id, m.id)
  m.link = first.link
  assert.equal(conflict(g, { ...first, day: '2027-04-01' })?.id, m.id)
  assert.throws(() =>
    act('bb', { type: 'book', poll, booking: { ...first, day: '2027-04-01', link: '' } }),
  )
})
test('Availability goes through persistent storage and leaves no stale votes on new visits', async () => {
  const h = make()
  try {
    const { members, admin } = await h.squad(6)
    await admin.act({ type: 'ask', booking: first })
    const poll = (await members[1].get()).board!.group.polls![0].id
    for (const [i, client] of members.entries()) await client.act({ type: 'vote', poll, yes: i !== 2 })
    const current = (await admin.get()).board!,
      p = current.group.polls![0]
    assert.equal(Object.values(p.votes).filter(Boolean).length, 5)
    await admin.act({ type: 'vote', poll, yes: true })
    assert.equal((await admin.get()).board!.revision, current.revision)
    await admin.act({ type: 'book', booking: first, poll })
    const after = (await members[3].get()).board!.group
    assert.equal(after.polls!.length, 0)
    assert.deepEqual(after.games[0].answers, {})
    assert.equal(after.games.length, 1)
  } finally {
    h.db.close()
  }
})

test('a cancelled booking names the actual caller and keeps the match behind its notice', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { admin, members } = await h.squad()
  const game = (await members[1].act({ type: 'book', booking: first })).game!
  await members[2].act({ type: 'remove', game }, 400)
  await admin.act({ type: 'remove', game })
  const g = (await members[2].get()).board!.group
  const ended = g.games.find((m) => m.id === game)!
  assert.equal(ended.cancelled, true)
  assert.ok('cancelledBy' in ended && ended.cancelledBy === g.owner)
  assert.notEqual(ended.by, g.owner)
  assert.equal(ended.venue, first.venue)
  assert.equal(ended.time, first.time)
  assert.equal(ended.day, first.day)
  const notice = g.notices.find((n) => n.title === 'Match cancelled')!
  assert.equal(notice.game, game)
  assert.equal(notice.body.includes(first.link), false)
})
