import {
  booking,
  initial,
  localTime,
  zone,
  shift,
  uid,
  confirmed,
  HOUR,
  counts,
  type Board,
  type Game,
  type Group,
  type Player,
  type Score,
  type ID,
} from './model.js'
import { audit, shuffle, assign, lock, cupLength, cupGames, currentCup, splits } from './rotation.js'
import { timeSlots, openWindows } from './windows.js'
import { change, notify, message, refreshCupFinish } from './play.js'

export const examples: Player[] = [
  'Maya',
  'Finn',
  'Jay',
  'Ruby',
  'Liv',
  'Nico',
  'Zoe',
  'Max',
  'Ada',
  'Eli',
  'Bea',
  'Alex',
  'Sam',
  'Kit',
  'Noor',
  'Val',
].map((name, i) => ({ name, courtName: name, id: 'p' + i, colour: i, avatar: i < 9 ? i : undefined }))
export function exampleGroup(size = 8, timeZone = zone) {
  const g = initial('sample', 'The Thursday Club', examples[0], {
    timeZone,
    capacity: 16,
    history: false,
    chat: true,
    photos: true,
    venue: 'Riverside Padel',
  })
  g.players = structuredClone(examples.slice(0, size))
  g.order = g.players.map((p) => p.id)
  return g
}
const fixed = (seed: number) => (n: number) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((seed / 2 ** 32) * n)
}
export function sampleScore(random: (n: number) => number, flip = false): Score {
  const sets: [number, number][] = [
    random(3) ? [6, random(5)] : [4, 6],
    random(3) ? [6, random(5)] : [7, 6],
  ]
  if (sets[0][0] < sets[0][1]) sets.push(random(2) ? [7, 5] : [6, random(5)])
  return { sets: flip ? sets.map(([a, b]) => [b, a]) : sets, timed: false, tiebreak: false }
}
const bet = (m: Game, i: number, id: string) => {
  const c = counts(m.score!)
  const sets: [number, number] =
    i < 2 ? [c.sets[0], c.sets[1]] : i % 3 === 0 ? [2, 0] : i % 2 ? [1, 2] : [0, 2]
  m.predictions[id] = { sets, winner: sets[0] > sets[1] ? 0 : 1 }
}
function fixture(g: Group, day: string, id: string, time = '19:00') {
  const m = booking(
    id,
    {
      day,
      time,
      timeZone: g.settings.timeZone,
      minutes: 90,
      link: '',
      venue: g.settings.venue,
      court: 'Court 2',
    },
    g.owner,
  )
  g.games.unshift(m)
  return m
}
export function sampleHistory(at: number, size = 8, timeZone = zone): Group {
  const g = exampleGroup(size, timeZone),
    r = fixed(777),
    today = localTime(at, timeZone).day
  const list = g.order
  for (let i = 0; i < 96; i++) {
    const m = fixture(
      g,
      shift(today, -3 - (95 - i) * 3),
      'demo-' + i,
      i % 7 === 0 ? '20:30' : i % 4 === 0 ? '10:00' : '19:00',
    )
    const queue = shuffle(list, r)
    if (i >= 91 && list.length >= 6) {
      const partner = i % 2 === 0 ? 'p2' : 'p3'
      const next = ['p0', partner, ...queue.filter((id) => id !== 'p0' && id !== partner)]
      queue.splice(0, queue.length, ...next)
    }
    m.slots = queue.slice(0, 4)
    m.paired = true
    m.waiting = queue.slice(4, 4 + r(size - 3))
    m.rested = [...m.waiting]
    m.answers = Object.fromEntries(list.map((p) => [p, m.slots.includes(p) || m.waiting.includes(p)]))
    const strength = (ids: ID[]) => ids.reduce((acc, p) => acc + (['p0', 'p2'].includes(p) ? 1 : 0), 0)
    const flip = i < 91 && r(7) + strength(m.slots.slice(0, 2)) < 3 + strength(m.slots.slice(2))
    m.score = sampleScore(r, flip)
    if (i === 95)
      m.score = {
        sets: [
          [6, 3],
          [4, 6],
          [7, 5],
        ],
        timed: false,
        tiebreak: false,
      }
    for (const p of list) if (r(4)) bet(m, r(9), p)
    if (i % 3 === 0) m.reactions = { p1: '👏', p3: '🔥' }
  }
  return g
}
export function makeDemo(at = Date.now(), size = 8, timeZone = zone): Board {
  const g = sampleHistory(at, size, timeZone),
    today = localTime(at, timeZone).day,
    players = g.order
  const make = (n: number, id: string, stage: number) => {
    const m = fixture(g, shift(today, n), id)
    m.answers = Object.fromEntries(players.map((p, i) => [p, i < Math.max(4, players.length - 1)]))
    if (stage) {
      m.slots = players.slice(0, 4)
      m.rested = m.waiting = players.slice(4, -1)
      audit(g, m, 'rotation', 'p1', m.starts - 2 * 24 * HOUR)
      m.paired = true
      m.slots = ['p0', 'p2', 'p1', 'p3']
      audit(g, m, 'shuffle', 'p2', Math.min(at - 2 * HOUR, m.starts - HOUR))
      m.predictions = { p2: { sets: [2, 0], winner: 0 }, p3: { sets: [1, 2], winner: 1 } }
      if (size > 4) m.predictions.p4 = { sets: [2, 1], winner: 0 }
    }
    if (stage === 2) {
      m.score = {
        sets: [
          [6, 1],
          [6, 4],
        ],
        timed: false,
        tiebreak: false,
      }
      m.review = { by: 'p2', at: at - 2 * HOUR, approved: ['p2', 'p1', 'p3'] }
    }
    return m
  }
  const review = make(-2, 'review', 2)
  make(-1, 'score', 1)
  const next = make(2, 'next', 0),
    later = make(6, 'predict', 1)
  next.by = 'p1'
  next.reactions = { p1: '🔥', p3: '🫡', p2: '🔥' }
  next.messages = [
    { id: 'one', at: at - 2 * HOUR, by: 'p1', text: 'Losers buy the chips? 🍟' },
    {
      id: 'two',
      at: at - 1.8 * HOUR,
      by: 'p3',
      text: 'Very generous of you, Finn.',
      replyTo: 'one',
      reactions: { p1: '😂', p2: '😂' },
    },
    { id: 'three', at: at - 1.75 * HOUR, by: 'p2', text: 'Big talk before the draw 😂' },
  ]
  // A fictional podium in the demo, using the normal chat and loss
  // checks. Removal, blocking and reactions work just as on a real night.
  const excuses = ['The sun was in it.', 'Thought it was first to five.', 'I was playing the long game.']
  const authors = new Set<string>()
  for (const m of g.games
    .filter((m) => m.score && !m.review && m.slots.includes(g.owner))
    .sort((x, y) => y.starts - x.starts)) {
    const { winner } = counts(m.score!)
    if (winner < 0) continue
    const by = m.slots.slice(2 * (1 - winner), 2 * (1 - winner) + 2).find((p) => !authors.has(p))
    if (!by) continue
    const i = authors.size
    const id = 'demo-line-' + i
    const reactions = Object.fromEntries(
      g.order
        .filter((p) => p !== by)
        .slice(0, Math.min(6, g.order.length - 1) - i)
        .map((p) => [p, '😂']),
    )
    m.messages = [
      { id, by, text: excuses[i], at: m.starts + m.minutes * 60000, excuse: true, reactions },
    ]
    m.seen = Object.fromEntries(g.order.map((p) => [p, id]))
    authors.add(by)
    if (authors.size === excuses.length) break
  }
  const finn = g.players.find((p) => p.id === 'p1')
  if (finn) finn.phrases = ['Vamos!', 'Bandeja!']
  next.seen = { p1: 'three', p3: 'three', p2: 'two' }
  notify(g, 'One vote left', 'Check the 6–1  6–4 score from Jay.', at - 2 * HOUR, review, review.slots)
  notify(g, 'Teams are locked', 'Your prediction is still open.', at - HOUR, later)
  notify(
    g,
    'Ready for the draw',
    'The squad has replied. Lock the four when you’re ready.',
    at - 600000,
    next,
  )
  return { group: g, me: g.owner, revision: 1, pending: [], devices: [], now: at }
}
// Test drive an entire season through the same eligibility and review rules.
// Simulated matches use unused historical slots and never leave this browser.
export function simulateCup(g: Group, at: number, all = false) {
  const c = currentCup(g, at)
  if (!c) throw Error('Start a Cup first.')
  const random = fixed(397 + cupGames(g, c).length)
  const done = () => cupGames(g, c).filter((m) => confirmed(m, at)).length
  const n = all ? cupLength(c) - done() : 1
  for (let turn = 0; turn < n; turn++) {
    let m = cupGames(g, c).find((m) => !confirmed(m, at))
    if (!m) {
      const start = at + HOUR * (cupGames(g, c).length + 1)
      const b = localTime(start, g.settings.timeZone)
      m = fixture(g, b.day, uid(), b.time)
      m.answers = Object.fromEntries(c.roster.map((p) => [p, true]))
      lock(g, m, g.owner, at, 'rotation')
    }
    if (m.slots.some((id) => !id)) throw Error('Fill the open place first.')
    if (!m.paired) assign(g, m, g.owner, at, splits(g, m.slots, m)[0].four[1])
    let day = localTime(at - HOUR * 24, m.timeZone).day
    while (g.games.some((x) => x !== m && x.day === day && x.time === '14:00')) day = shift(day, -1)
    delete m.later
    const minutes = booking(m.id, { ...m, day, time: '14:00' }, g.owner)
    m.day = day
    m.time = '14:00'
    m.starts = minutes.starts
    m.score = sampleScore(random, !!random(2))
    m.review = { by: m.slots[0], at, approved: [...m.slots], acceptedAt: at }
    for (const p of c.roster) bet(m, random(9), p)
    refreshCupFinish(g, c, at, m.id)
  }
  notify(
    g,
    'Demo Cup updated',
    n === 1 ? '1 simulated result added.' : message('{0} simulated results added.', n),
    at,
  )
}

// Expand the fictional season in place. Keep the open bookings, Cup and
// any practice imports, and never shift the dates of the original demo.
export function addDecade(g: Group, at = Date.now()) {
  if (g.id !== 'sample' || g.games.some((m) => m.id.startsWith('decade-'))) return
  const rng = fixed(712),
    today = localTime(at, g.settings.timeZone).day
  const days = new Set(g.games.map((m) => m.day))
  const roster = g.players.map((p) => p.id)
  const extra: Game[] = []
  for (let i = 0; i < 944; i++) {
    let day = shift(today, -292 - Math.floor((i * 3357) / 943))
    while (days.has(day)) day = shift(day, -1)
    days.add(day)
    const m = booking(
      'decade-' + i,
      {
        day,
        timeZone: g.settings.timeZone,
        time: i % 4 === 0 ? '10:00' : '19:00',
        minutes: 90,
        venue: 'Riverside Padel',
        court: 'Court ' + ((i % 4) + 1),
        link: '',
      },
      g.owner,
    )
    const players = shuffle(roster, rng)
    m.slots = players.slice(0, 4)
    m.waiting = players.slice(4, 4 + rng(players.length - 3))
    m.rested = [...m.waiting]
    m.answers = Object.fromEntries(
      players.map((id) => [id, m.slots.includes(id) || m.rested.includes(id)]),
    )
    m.paired = true
    m.score = sampleScore(rng, rng(2) === 1)
    for (const id of players) if (rng(3)) bet(m, rng(9), id)
    extra.push(m)
  }
  g.games.push(...extra)
}

// Only fictional members who have not answered yet. Keep edited replies in
// place when switching players to walk through a vote.
export function simulateReplies(g: Group, me: string, poll: string, now: number) {
  if (g.id !== 'sample') return
  const p = openWindows(g, now).find((p) => p.id === poll)
  if (!p) return
  const slots = timeSlots(p, now)
  const others = g.players.filter((x) => x.id !== me && !x.retired && !p.votes[x.id])
  const popular =
    slots.find((s) => p.votes[me]?.includes(s.key)) ?? slots.find((s) => s.part === 'eve') ?? slots[0]
  others.forEach(({ id }, i) => {
    const choices =
      i === 4
        ? []
        : slots
            .filter((s, k) =>
              s === popular ? i < 4 : k === (i + 1) % slots.length || k === (i + 3) % slots.length,
            )
            .map((s) => s.key)
    change(g, id, { type: 'windowVote', poll, choices, previous: null }, now)
  })
}
