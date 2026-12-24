import { test } from 'node:test'
import assert from 'node:assert/strict'
import { data, make } from './host.js'
import { view } from '../server/mobile.js'
import { nextChange } from '../shared/clock.js'
import { initial, shift } from '../shared/model.js'
import { boardFor, change } from '../shared/play.js'
import { move } from '../shared/schema.js'
import {
  dayRange,
  fitsSlot,
  newWindow,
  nextWindow,
  openWindows,
  partFor,
  pollRange,
  removeFromPolls,
  timeSlots,
  windowBooking,
  windowResults,
} from '../shared/windows.js'

const at = Date.parse('2026-12-22T12:00:00Z')
const from = '2026-12-27',
  to = '2026-12-31'
const sun = from + '-am',
  mon = '2026-12-28-eve',
  tue = '2026-12-29-pm'
function fixture() {
  const g = initial('club', 'New Club', { id: 'aa', name: 'Alex' }, data.settings)
  for (const id of ['bb', 'cc', 'dd', 'ee']) g.players.push({ id, name: id })
  g.order = g.players.map((p) => p.id)
  return { g, act: (id: string, a: object, time = at) => change(g, id, move.parse(a), time) }
}

test('court calendar spans either clock change, month ends, leap days and a one-day poll', () => {
  assert.equal(dayRange('2028-02-28', '2028-03-01').length, 3)
  assert.deepEqual(dayRange('2027-02-29', '2027-03-01'), [])
  assert.deepEqual(dayRange('2026-13-01', '2026-13-01'), [])
  assert.equal(dayRange(from, shift(from, 30)).length, 31)
  assert.deepEqual(dayRange(from, shift(from, 31)), [])
  assert.deepEqual(dayRange(to, from), [])
  assert.deepEqual(dayRange(from, from), [from])
  assert.equal(pollRange(Date.parse('2027-01-01T00:30Z'), 'America/New_York').today, '2026-12-31')
  const london = 'Europe/London'
  for (const [day, utc] of [
    ['2027-03-28', '11:00'],
    ['2027-10-31', '12:00'],
  ]) {
    const early = Date.parse(day + 'T00:30:00Z')
    assert.equal(nextWindow(early, london), Date.parse(day + 'T' + utc + 'Z'))
    const range = { from: day, to: day, timeZone: london }
    assert.deepEqual(
      timeSlots(range, early).map((s) => s.time),
      ['09:00', '14:00', '19:00'],
    )
    const noon = Date.parse(day + 'T' + utc + 'Z')
    assert.deepEqual(
      timeSlots(range, noon).map((s) => s.part),
      ['pm', 'eve'],
    )
    assert.deepEqual(
      timeSlots(range, noon + 5 * 3600_000).map((s) => s.part),
      ['eve'],
    )
    assert.equal(timeSlots(range, noon + 9 * 3600_000)[0].time, '21:15')
    assert.equal(timeSlots(range, noon + 12 * 3600_000).length, 0)
  }
  assert.deepEqual(['11:59', '12:00', '16:59', '17:00'].map(partFor), ['am', 'pm', 'pm', 'eve'])
})
test('rejects bad dates, repeated, stale or fabricated slots and unauthorised closes', () => {
  const { g, act } = fixture()
  const action = { type: 'findGame', from, to }
  for (const bad of [
    { from: '2026-12-21' },
    { from: to, to: from },
    { to: '2027-03-01' },
    { to: '2026-12-32' },
    { choices: ['2026-12-26-am'] },
    { choices: [mon, mon] },
    { choices: ['not-a-slot'] },
    { choices: [mon], votes: { aa: [mon] } },
  ]) {
    assert.throws(() => act('aa', { ...action, ...bad }))
    assert.equal(g.windows, undefined)
  }
  const poll = act('bb', action).windowId
  assert.throws(() => act('cc', action), /already/)
  assert.throws(() => act('dd', { type: 'closePoll', poll }), /organiser/)
  const vote = { type: 'windowVote', poll, previous: null, choices: [tue, mon] }
  act('cc', vote)
  const p = g.windows![0]
  assert.deepEqual(p.votes.cc, [mon, tue])
  assert.ok(act('cc', vote).unchanged)
  assert.throws(() => act('cc', { ...vote, choices: [sun] }), /another device/)
  assert.throws(
    () => act('cc', { ...vote, previous: [mon, tue], choices: [sun] }, Date.parse(from + 'T12:00:00Z')),
    /passed/,
  )
  assert.deepEqual(p.votes.cc, [mon, tue])
  act('cc', { ...vote, previous: [mon, tue], choices: [] })
  assert.deepEqual(windowResults(g, p, at).unavailable, ['cc'])
  act('bb', { type: 'closePoll', poll })
  assert.throws(() => act('dd', vote), /closed/)
  assert.deepEqual(g.windows, [])
  assert.equal(g.games.length, 0)
})
test('the 27th is out, Monday works. Private quorum alert once, even if a player changes their mind', () => {
  const { g, act } = fixture()
  const poll = act('bb', { type: 'findGame', from, to, choices: [sun, mon] }).windowId
  const p = g.windows![0]
  const vote = (id: string, choices: string[]) =>
    act(id, { type: 'windowVote', poll, choices, previous: p.votes[id] ?? null })
  vote('cc', [mon, tue])
  vote('dd', [mon, tue])
  vote('aa', [mon])
  const { best, pending, unavailable } = windowResults(g, p, at)
  assert.deepEqual(
    best.map((s) => [s.key, s.players.length]),
    [
      [mon, 4],
      [tue, 2],
      [sun, 1],
    ],
  )
  assert.deepEqual(pending, ['ee'])
  assert.deepEqual(unavailable, [])
  vote('ee', [])
  vote('aa', [])
  assert.deepEqual(windowResults(g, p, at).unavailable, ['aa', 'ee'])
  const booking = windowBooking(g, p, best[0])
  const book = { type: 'book', poll, slot: mon, booking }
  assert.throws(() => act('bb', book), /Fewer/)
  assert.equal(g.games.length, 0)
  vote('aa', [mon])
  // The creator sees the quorum, never their own invitation.
  assert.equal(boardFor(g, 'bb', at).notices.filter((n) => n.windowId === poll).length, 1)
  assert.equal(boardFor(g, 'cc', at).notices.filter((n) => n.windowId === poll).length, 1)
  assert.throws(() => act('dd', book), /organiser/)
  assert.throws(() => act('aa', { ...book, slot: undefined }))
  assert.throws(() => act('bb', { ...book, poll: undefined }))
  assert.ok(!fitsSlot({ ...booking, timeZone: 'Europe/Paris' }, p, mon))
  for (const wrong of [{ day: to }, { time: '16:59' }, { timeZone: 'Europe/Paris' }]) {
    assert.throws(() => act('aa', { ...book, booking: { ...booking, ...wrong } }), /selected slot/)
  }
  assert.equal(g.windows!.length, 1)
  assert.equal(g.games.length, 0)
  act('aa', { ...book, booking: { ...booking, time: '18:30', court: 'Court 3' } })
  const game = g.games[0]
  assert.equal(game.time, '18:30')
  assert.equal(game.day, '2026-12-28')
  assert.deepEqual(game.answers, {})
  assert.deepEqual(game.slots, [])
  assert.deepEqual(game.records, [])
  assert.deepEqual(g.order, ['aa', 'bb', 'cc', 'dd', 'ee'])
  assert.deepEqual(g.windows, [])
  assert.throws(() => act('bb', book))
  assert.equal(g.games.length, 1)
})
test('expired slots roll off across a year boundary, after a squad moves, and on account removal', () => {
  const { g, act } = fixture()
  const p = newWindow(g, 'aa', at, to, '2027-01-01', [to + '-eve'])
  g.settings.timeZone = 'Australia/Perth'
  const t = Date.parse('2027-01-01T10:00Z')
  const result = windowResults(g, p, t)
  assert.equal(p.timeZone, 'Europe/London')
  assert.equal(result.slots.length, 3)
  assert.equal(result.best.length, 0)
  assert.equal(nextChange(g, t), Date.parse('2027-01-01T12:00Z'))
  const after = Date.parse('2027-01-02T00:00Z')
  assert.deepEqual(openWindows(g, after), [])
  assert.equal(nextChange(g, after), undefined)
  assert.deepEqual(boardFor(g, 'aa', after).windows, [])
  assert.throws(
    () => act('bb', { type: 'windowVote', poll: p.id, choices: [], previous: null }, after),
    /closed/,
  )
  const other = newWindow(g, 'bb', at, from, to)
  p.votes.bb = ['2027-01-01-eve']
  removeFromPolls(g, 'bb')
  assert.deepEqual(g.windows, [p])
  assert.notEqual(other.id, p.id)
  assert.deepEqual(p.votes, { aa: [to + '-eve'] })
})
test('expiry clears availability from the next saved snapshot and keeps later polls', async () => {
  const h = make()
  try {
    const { admin, group } = await h.squad(4)
    const first = '2026-11-06'
    const last = '2026-11-07'
    const a = await admin.act({ type: 'findGame', from: first, to: first, choices: [first + '-eve'] })
    const b = await admin.act({ type: 'findGame', from: last, to: last, choices: [last + '-eve'] })
    const saved = async () => {
      const row = await h.rt.store.read(group, true)
      assert(row?.availability)
      return JSON.parse(row.availability).windows as Array<{
        id: string
        votes: Record<string, string[]>
      }>
    }
    assert.deepEqual(
      (await saved()).map((p) => p.id),
      [b.windowId, a.windowId],
    )
    h.advance(2 * 24 * 60 * 60 * 1000)
    assert.deepEqual(
      (await admin.get()).board!.group.windows!.map((p) => p.id),
      [b.windowId],
    )
    await admin.act({
      type: 'windowVote',
      poll: b.windowId!,
      choices: [last + '-pm'],
      previous: [last + '-eve'],
    })
    const remaining = await saved()
    assert.deepEqual(
      remaining.map((p) => p.id),
      [b.windowId],
    )
    assert.deepEqual(Object.values(remaining[0].votes), [[last + '-pm']])
  } finally {
    h.db.close()
  }
})

test('independent replies merge from the same revision. Native and web see the same choices and booking', async () => {
  const h = make()
  try {
    const { members, admin } = await h.squad(5)
    const { windowId: poll } = await admin.act({ type: 'findGame', from, to })
    assert.ok(poll)
    const rev = (await admin.get()).board!.revision
    await Promise.all(
      members.map((client, i) =>
        client.act(
          { type: 'windowVote', poll, choices: i === 4 ? [] : [mon], previous: null },
          200,
          rev,
        ),
      ),
    )
    const latest = (await members[2].get()).board!
    const mobile = view(latest)
    const p = latest.group.windows![0]
    const { best } = windowResults(latest.group, p, latest.now)
    assert.equal(best[0].players.length, 4)
    assert.deepEqual(mobile.windows[0].pending, [])
    assert.equal(mobile.windows[0].unavailable.length, 1)
    assert.deepEqual(
      mobile.windows[0].slots.find((s) => s.key === mon),
      best[0],
    )
    assert.deepEqual(mobile.windows[0].votes, p.votes)
    assert.equal(mobile.windows[0].id, poll)
    const booking = windowBooking(latest.group, p, best[0])
    await admin.act({ type: 'book', booking, poll, slot: mon })
    const after = (await members[1].get()).board!
    assert.deepEqual(view(after).windows, [])
    assert.deepEqual(after.group.games[0].answers, {})
    assert.deepEqual(after.group.games[0].slots, [])
  } finally {
    h.db.close()
  }
})

test('a web alert routes an existing authenticated tab or a new window to the same poll', async () => {
  const { alertScript } = await import('../scripts/alert-worker.js')
  const { runInNewContext } = await import('node:vm')
  const group = crypto.randomUUID(),
    windowId = crypto.randomUUID()
  for (const foreground of [true, false]) {
    const events: Record<string, (e: object) => void> = {}
    let url = '',
      focused = false
    const self = {
      location: { href: 'https://club.example/alerts.js', origin: 'https://club.example' },
      clients: {
        matchAll: async () =>
          foreground
            ? [
                {
                  url: 'https://club.example/#s/' + group,
                  focus: async () => {
                    focused = true
                  },
                  postMessage: ({ hash }: { hash: string }) => {
                    url = 'https://club.example/' + hash
                  },
                },
              ]
            : [],
        openWindow: async (href: string) => {
          url = href
        },
      },
      addEventListener: (key: string, cb: (e: object) => void) => {
        events[key] = cb
      },
    }
    runInNewContext(alertScript(), { self, URL })
    let ready: Promise<void> | undefined
    events.notificationclick({
      notification: { data: { group, windowId }, close() {} },
      waitUntil: (p: Promise<void>) => {
        ready = p
      },
    })
    await ready
    assert.equal(focused, foreground)
    assert.equal(url, 'https://club.example/#s/' + group + '/find/' + windowId)
  }
})
