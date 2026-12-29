import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  booking,
  confirmed,
  initial,
  ids,
  history,
  HOUR,
  shift,
  kickoff,
  type Game,
  type Group,
  type ID,
} from '../shared/model.js'
import { change, boardFor, round } from '../shared/play.js'
import { cupQuota, cupLength, rotation, unique, lineup } from '../shared/rotation.js'
import { cupRows, predictPoints, record, recap } from '../shared/stats.js'
import { shareBooking, calendarBooking } from '../shared/import.js'
import { move } from '../shared/schema.js'
const score = {
  sets: [
    [6, 3],
    [6, 4],
  ] as [number, number][],
  tiebreak: false,
  timed: false,
}
const other = {
  ...score,
  sets: [
    [6, 3],
    [5, 7],
    [2, 6],
  ] as [number, number][],
}
const at = Date.parse('2027-01-01T11:00Z')
const book = { venue: 'Northside', court: '2', minutes: 90, time: '14:00', day: '2027-01-02', link: '' }
export function group(n: number) {
  const g = initial(
    'club',
    'Testing',
    { id: 'u0', name: 'Sun' },
    { capacity: 16, chat: false, photos: false, venue: '', history: false },
  )
  for (let i = 1; i < n; i++) {
    g.players.push({ id: 'u' + i, name: 'P' + i })
    g.order.push('u' + i)
  }
  return g
}
function fixture(g: Group, i = 0, willing = ids(g)) {
  const game = booking('m' + i, { ...book, day: shift(book.day, i) }, 'u0')
  for (const id of willing) game.answers[id] = true
  g.games.push(game)
  return game
}
function draw(g: Group, m: Game, mode: 'rotation' | 'lottery' = 'rotation') {
  change(g, 'u0', { type: 'lock', mode, game: m.id, friendly: false }, at)
  change(g, 'u0', { type: 'pair', game: m.id }, at)
}
test('Wrapped only awards a pair after a win and a hot streak after consecutive wins', () => {
  const g = group(4)
  const add = (day: number) => {
    const m = fixture(g, day)
    m.slots = ['u0', 'u1', 'u2', 'u3']
    m.score = score
  }
  const now = at + 7 * 24 * HOUR
  add(0)
  const loser = recap(g, '2027-01', 'u3', now)
  assert.equal(loser.games.length, 1)
  assert.equal(loser.pair, undefined)
  assert.equal(loser.longest, undefined)
  const winner = recap(g, '2027', 'u1', now)
  assert.equal(winner.pair?.wins, 1)
  assert.equal(winner.longest, undefined)
  add(1)
  const squad = recap(g, '2027-01', undefined, now)
  assert.equal(squad.longest?.peak, 2)
  assert.equal(squad.pair?.wins, 2)
  assert.equal(recap(g, '2027', 'u2', now).pair, undefined)
})
for (let n = 4; n <= 16; n++) {
  test(n + ' friends get equal court time through a complete rotation', () => {
    const g = group(n)
    for (let i = 0; i < n; i++) {
      const m = fixture(g, i)
      draw(g, m)
      assert.equal(m.rested.length, n - 4)
      assert.equal(m.slots.length, 4)
      assert(unique([...m.slots, ...m.waiting]))
      m.score = score
    }
    const total = rotation(g).map((r) => r.played)
    assert.deepEqual(total, Array(n).fill(4))
  })
  for (const format of ['mini', 'full'] as const)
    test(n + ' players · ' + format + ' season reserves every place fairly', () => {
      const g = group(n)
      change(g, g.owner, { type: 'cup', title: 'Ladder', format }, at)
      const cup = g.cups[0]
      for (let i = 0; i < cupLength(cup); i++) {
        const m = fixture(g, i)
        draw(g, m, i % 3 ? 'lottery' : 'rotation')
        assert.equal(m.cup, cup.id)
        m.score = score
      }
      assert.deepEqual(
        cupRows(g, cup, at).map((p) => p.total),
        Array(n).fill(cupQuota(cup)),
      )
      const next = fixture(g, 99)
      assert.equal(lineup(g, next, false, false, at).cup, undefined)
    })
}
test('Overlap, late replies, two replacements and no reroll', () => {
  const g = group(9),
    m = fixture(g, 0, ids(g).slice(0, 7))
  draw(g, m)
  const before = [...m.slots],
    waiting = [...m.waiting]
  const answer = (p: ID, yes: boolean) => change(g, p, { type: 'answer', game: m.id, yes }, at + 3000)
  change(g, 'u0', { type: 'predict', game: m.id, sets: [2, 0] }, at)
  answer('u7', true)
  answer('u8', false)
  assert.deepEqual(m.slots, before)
  answer(before[1], false)
  assert.equal(m.slots[1], waiting[0])
  assert.equal(Object.keys(m.predictions).length, 0)
  answer(before[1], true)
  answer(before[2], false)
  assert.equal(m.slots[2], waiting[1])
  assert.equal(m.waiting.at(-1), before[1])
  assert(m.paired)
  assert.throws(() => draw(g, m), /locked/)
  assert.throws(() => change(g, g.owner, { type: 'pair', game: m.id }, at), /locked/)
  assert.equal(m.records.length, 4)
  assert(!m.rested.includes('u7'))
  assert(!m.rested.includes('u8'))
})
test('Declining after a four-player lock reopens just one spot', () => {
  const g = group(6),
    m = fixture(g, 0, ids(g).slice(0, 4))
  draw(g, m)
  const k = m.slots[1]
  change(g, k, { type: 'answer', yes: false, game: m.id }, at)
  assert.equal(m.slots[1], '')
  change(g, 'u5', { type: 'answer', yes: true, game: m.id }, at)
  assert.equal(m.slots[1], 'u5')
  assert(m.paired)
  assert.equal(rotation(g).find((p) => p.id === k)?.rests, 0)
})
test('Prediction stays private until the first serve and settles only once', () => {
  const g = group(7),
    m = fixture(g)
  draw(g, m)
  change(g, 'u3', { type: 'predict', game: m.id, sets: [2, 0] }, at)
  assert.deepEqual(boardFor(g, 'u4', at).games[0].predictions, {})
  assert.deepEqual(boardFor(g, 'u4', at).games[0].picked, ['u3'])
  assert.equal(boardFor(g, 'u4', m.starts).games[0].predictions['u3'].winner, 0)
  assert.throws(() => change(g, 'u3', { type: 'predict', game: m.id, sets: [1, 1] }, m.starts))
  change(g, m.slots[0], { type: 'score', game: m.id, score }, m.starts)
  assert(!confirmed(m, m.starts + 12 * HOUR - 1))
  assert(confirmed(m, m.starts + 12 * HOUR))
  assert.equal(predictPoints(m, m.predictions.u3), 5)
  assert.equal(history(g, m.starts + 12 * HOUR).length, 1)
})
test('Only players can review or challenge. A challenge suspends the timer and invalidates stale votes.', () => {
  const g = group(8),
    m = fixture(g)
  draw(g, m)
  const game = m.id
  assert.throws(() => change(g, m.waiting[0], { type: 'score', game, score }, m.starts))
  change(g, m.slots[0], { type: 'score', game, score }, m.starts)
  change(g, m.slots[1], { type: 'suggest', game, score: other, round: m.starts }, m.starts + 1)
  assert(!confirmed(m, m.starts + 24 * HOUR))
  assert.throws(
    () => change(g, m.slots[3], { type: 'approve', game, change: false, round: m.starts }, m.starts + 2),
    /newer/,
  )
  for (const p of m.slots)
    if (!confirmed(m))
      change(g, p, { type: 'approve', game, round: round(m), change: true }, m.starts + 24 * HOUR)
  assert(confirmed(m, m.starts + 24 * HOUR))
  assert.equal(record([m], m.slots[2]).wins, 1)
})
test('An unauthorised admin or fake action cannot change history or the roster', () => {
  const g = group(8)
  assert.throws(() => change(g, 'u3', { type: 'prefs', settings: g.settings, name: 'Rogue' }, at))
  assert.throws(() =>
    change(
      g,
      'u3',
      { type: 'history', rows: [{ booking: book, slots: ids(g).slice(0, 4), score }] },
      at + 72 * HOUR,
    ),
  )
  assert(!move.safeParse({ type: 'answer', game: 'm1', yes: true, as: 'u2' }).success)
})
test('Shared booking drops names and levels, supports calendar, catches missing UK hour', () => {
  const b = shareBooking(
    '*MATCH IN NORTHSIDE PADEL*\n📅 Wednesday 23 Dec, 15:30 (90min)\n✅ Jo Example (2.7)\nhttps://app.playtomic.com/t/example',
    '2026-12-01',
  )
  assert.equal(b.time, '15:30')
  assert.equal(b.day, '2026-12-23')
  assert.equal(b.minutes, 90)
  assert(!JSON.stringify(b).includes('Jo'))
  const cal = calendarBooking(
    'BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:20270601T163000Z\nDTEND:20270601T180000Z\nEND:VEVENT\nEND:VCALENDAR',
  )
  assert.equal(cal.time, '17:30')
  assert.equal(cal.minutes, 90)
  assert.throws(() => kickoff({ day: '2027-03-28', time: '01:30' }))
})

test('a Playtomic share uses the sender’s language, but the group still picks the four', () => {
  const today = '2026-12-01'
  const spanish = shareBooking(
    '*PARTIDO EN PÁDEL NORTE*\n📅 miércoles 23 de diciembre de 2026, 15:30 a 17:00\n📍 Madrid\nPista 4\n✅ Dani (2.6)\nhttps://app.playtomic.com/t/example',
    today,
  )
  assert.deepEqual(spanish, {
    venue: 'Pádel Norte',
    court: 'Pista 4',
    day: '2026-12-23',
    time: '15:30',
    minutes: 90,
    link: 'https://app.playtomic.com/t/example',
  })
  for (const [date, day] of [
    ['23 dic.', '2026-12-23'],
    ['23 dicembre', '2026-12-23'],
    ['23 février', '2027-02-23'],
    ['23 de março', '2027-03-23'],
    ['23 maart', '2027-03-23'],
    ['23. März', '2027-03-23'],
    ['23 maj', '2027-05-23'],
    ['23. oktober', '2027-10-23'],
    ['23. kesäkuuta', '2027-06-23'],
    ['mañana', '2026-12-02'],
    ['hoy', '2026-12-01'],
  ])
    assert.equal(shareBooking('📅 ' + date + ', 19:30 (90 min)', today).day, day, date)
  assert.deepEqual(shareBooking('4/4 jugadores\n✅ Toni (3.5)', today), {})
})

test('a January Playtomic share pasted in December books next year without player details', () => {
  const january = shareBooking(
    '*PARTIDO EN CLUB DEL MAR*\n📅 sábado 2 de enero, 10:00 (90 min)\n📍 Valencia\nPista 3\n✅ Alex Ejemplo (2.1)\nhttps://app.playtomic.com/t/example',
    '2026-12-29',
  )
  assert.deepEqual(january, {
    venue: 'Club Del Mar',
    court: 'Pista 3',
    day: '2027-01-02',
    time: '10:00',
    minutes: 90,
    link: 'https://app.playtomic.com/t/example',
  })
})
