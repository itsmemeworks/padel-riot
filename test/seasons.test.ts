import { highlights, storyIndex } from '../shared/highlights.js'
import { runBook } from '../shared/runs.js'
import {
  connections,
  attendance,
  rosterAttendance,
  series,
  cumulative,
  ledger,
  months,
  matchRecords,
  partnerships,
  frequencies,
  scoreSplits,
} from '../shared/season.js'
import { carry } from '../shared/stats.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo } from '../shared/demo.js'
import { type Game, type Score, history, HOUR } from '../shared/model.js'
import { change, boardFor } from '../shared/play.js'
import { move } from '../shared/schema.js'
import { nextTarget, catalogue, badgeId } from '../shared/badges.js'
import { record, targets, selectPeriod } from '../shared/stats.js'
import { view } from '../server/mobile.js'
import { blankStyle } from '../shared/identity.js'
const now = Date.parse('2026-12-20T18:00Z')
const base = history(makeDemo(now, 5).group, now)[0]
function game(i: number, sets: Score['sets'], tiebreak = false, slots = ['p0', 'p1', 'p2', 'p3']): Game {
  return {
    ...base,
    id: 'g' + i,
    day: '2026-12-' + String(i).padStart(2, '0'),
    starts: now - (20 - i) * 24 * HOUR,
    minutes: 90,
    time: '10:00',
    slots,
    rested: [],
    predictions: {},
    score: { sets, tiebreak, timed: false },
    review: undefined,
  }
}
test('existing links, personal pins, backfills and correction dates', () => {
  const { group: g, me } = makeDemo(now, 5)
  const first = game(1, [
      [6, 2],
      [6, 1],
    ]),
    other = game(2, [
      [6, 3],
      [6, 4],
    ])
  g.games = [other]
  assert.equal(new Set(catalogue.map(badgeId)).size, 70)
  const list = () => targets(g, me, now)
  assert.equal(list()[0].title, 'First serve')
  assert.equal(list().find((t) => t.key === 'won-1')!.game, 'g2')
  g.games.push(first)
  assert.equal(list()[1].game, 'g1')
  first.cancelled = true
  assert.equal(list()[1].game, 'g2')
  const notifications = g.notices.length
  change(g, me, move.parse({ type: 'pinBadge', key: 'winsRun-3' }), now)
  assert.equal(g.players[0].pin, 'winsRun-3')
  assert.equal(nextTarget(list(), g.players[0].pin)?.key, 'winsRun-3')
  assert.equal(g.players[1].pin, undefined)
  assert.equal(g.notices.length, notifications)
  assert(!move.safeParse({ type: 'pinBadge', key: 'x' }).success)
  assert(!move.safeParse({ type: 'pinBadge', key: 'won-1', player: 'p1' }).success)
  first.cancelled = false
  g.games.push(
    game(3, [
      [6, 1],
      [7, 5],
    ]),
  )
  assert.equal(list().find((b) => b.key === 'winsRun-3')?.game, 'g3')
  assert.notEqual(nextTarget(list(), g.players[0].pin)?.key, 'winsRun-3')
  change(g, me, { type: 'pinBadge', key: '' }, now)
  assert.equal(g.players[0].pin, undefined)
})
test('preview is reversible. Reviews do not grant badges and a correction never times out', () => {
  const { group: g, me } = makeDemo(now, 5)
  const m = game(19, [
    [6, 4],
    [6, 4],
  ])
  m.review = {
    by: me,
    approved: [me],
    at: now - 13 * HOUR,
    change: {
      at: now - 12 * HOUR,
      by: 'p1',
      approved: ['p1'],
      score: {
        sets: [
          [2, 6],
          [3, 6],
        ],
        timed: false,
        tiebreak: false,
      },
    },
  }
  g.games = [m]
  assert.equal(selectPeriod(g, 'all', now, true).length, 1)
  assert.equal(selectPeriod(g, 'all', now).length, 0)
  assert.equal(targets(g, me, now).filter((b) => b.earned).length, 0)
  delete m.review.change
  assert.equal(targets(g, me, now)[1].game, m.id)
})
test('a reserve, tie-break, timed draw, spare third set and change of partner follow the original rules', () => {
  const { group: g, me } = makeDemo(now, 5)
  const out = game(
    2,
    [
      [6, 4],
      [6, 2],
    ],
    false,
    ['p1', 'p2', 'p3', 'p4'],
  )
  out.rested = [me]
  out.predictions[me] = { winner: 0, sets: [2, 0] }
  g.games = [
    out,
    game(1, [
      [6, 0],
      [6, 0],
    ]),
    game(
      3,
      [
        [0, 6],
        [7, 6],
        [12, 10],
      ],
      true,
      ['p0', 'p2', 'p1', 'p3'],
    ),
    game(4, [
      [6, 2],
      [6, 4],
      [6, 4],
    ]),
    game(5, [
      [6, 2],
      [4, 6],
    ]),
  ]
  const badges = targets(g, me, now)
  for (const key of [
    'double-1',
    'turncoat-1',
    'bounce-1',
    'exact-1',
    'bakeryReturn-1',
    'twoTies-1',
    'super-1',
    'extended-1',
    'stolen-1',
    'mirror-1',
    'winsRun-3',
  ]) {
    assert(badges.find((b) => b.key === key)?.earned, key)
  }
  const r = record(g.games, me)
  assert.equal(r.deciders, 1)
  assert.equal(r.tiebreaks, 2)
  assert.equal(r.draws, 1)
  assert.equal(r.streak, 0)
  assert.equal(badges.find((b) => b.key === 'games-250')!.count, r.gamesFor)
  assert.equal(badges.find((b) => b.key === 'deciders-10')!.count, 1)
  assert.equal(badges.find((b) => b.key === 'winsRun-3')!.best, 3)
})
test('rich mobile snapshots are opt-in and carry no booking, chat, private audio, unclaimed photo or prediction text', () => {
  for (const size of [4, 5, 6, 16]) {
    const b = makeDemo(now, size),
      g = b.group
    g.style = blankStyle()
    g.style.starters = [{ name: 'PrivateStarter', photo: 'SecretImage' }]
    g.style.greetings = ['Hello {name}']
    g.audio = ['SecretAudio']
    const match = history(g, now)[0]
    match.venue = 'PrivateCourt'
    match.link = 'PrivateURL'
    match.messages = [{ id: 'm', by: b.me, text: 'PrivateChat', at: now }]
    b.group = boardFor(g, b.me, now)
    const standard = view(b, 0, 24, true)
    assert.equal(standard.season, undefined)
    const rich = view(b, 0, 24, true, true),
      book = rich.season!
    assert.equal(book.results.filter((m) => !m.pending).length, history(g, now).length)
    assert.equal(book.roster.length, size)
    assert.equal(rich.stats?.badges.length, 70)
    assert.equal(book.visits.all.length, size)
    assert.deepEqual(book.visits.all[0], attendance(history(g, now), book.roster[0].id))
    assert.deepEqual(
      rich.unlocks?.map((b) => b.key),
      targets(g, b.me, now)
        .filter((b) => b.earned)
        .map((b) => b.key),
    )
    assert.deepEqual(rich.look?.greetings, ['Hello {name}'])
    assert.doesNotMatch(
      JSON.stringify([book, rich.look]),
      /Private|Secret|predictions|messages|venue|booking|approved|responses|guest/,
    )
    assert.deepEqual(
      book.results.find((r) => r.id === match.id)?.four.map((i) => book.roster[i].id),
      match.slots,
    )
    for (const p of g.players) {
      const goals = targets(g, p.id, now)
      for (const [i, [n, best, at]] of book.progress[p.id].entries()) {
        assert.equal(n, goals[i].count)
        assert.equal(best, goals[i].best)
        assert.equal(book.results[at]?.id, goals[i].game)
      }
    }
  }
})

test('exact team series survive swaps, and the running ledger excludes match tie-break points', () => {
  const a = game(
    1,
    [
      [6, 3],
      [5, 7],
      [11, 9],
    ],
    true,
  )
  const b = game(
    2,
    [
      [6, 0],
      [6, 1],
    ],
    false,
    ['p3', 'p2', 'p1', 'p0'],
  )
  const c = game(
    3,
    [
      [6, 0],
      [2, 6],
    ],
    false,
    ['p0', 'p2', 'p3', 'p1'],
  )
  const d = game(4, [
    [6, 1],
    [2, 2],
  ])
  d.score!.timed = true
  const rows = series([b, c, a])
  assert.equal(rows.length, 2)
  assert.deepEqual([rows[0].line.total, rows[0].line.wins, rows[0].line.losses], [2, 1, 1])
  assert.deepEqual(rows[0].line.played, [a, b])
  for (const unit of ['games', 'sets', 'matches'] as const) {
    const current = ledger(rows[0].line, unit)
    assert.deepEqual(cumulative(rows[0].line.played, 'p0', unit).at(-1), {
      left: current.won,
      right: current.lost,
    })
  }
  assert.deepEqual(cumulative(rows[0].line.played, 'p0', 'games').at(-1), { left: 12, right: 22 })
  const hist = frequencies([a, b, c, d])
  assert.equal(
    hist.reduce((n, [, count]) => n + count, 0),
    7,
  )
  assert.equal(
    hist.some(([key]) => key === '11–9' || key === '2–2'),
    false,
  )
  assert.equal(matchRecords([a, b, c, d]).splits, 2)
  assert.equal(matchRecords([a, b, c, d]).biggest.leaders[0], b)
})
test('monthly totals and partnership boosts agree with the whole history', () => {
  const { group: g } = makeDemo(now, 8)
  const games = history(g, now)
  assert.equal(
    months(games, g.players).reduce((n, m) => n + m.games.length, 0),
    games.length,
  )
  for (const s of partnerships(g.players, games)) {
    const ref = carry(games, s.a.id, s.b.id)
    assert.deepEqual(
      [s.enough, s.carrier, s.liftA, s.liftB],
      [ref.enough, ref.carrier, ref.liftA, ref.liftB],
    )
  }
})

test('Home keeps the same form when the match also shows the head-to-head challenge', () => {
  const squad = ['p0', 'p1', 'p2', 'p3', 'p4']
  const win: Score['sets'] = [
    [6, 2],
    [6, 1],
  ]
  const one = game(1, win)
  const two = game(2, win, false, ['p1', 'p0', 'p3', 'p2'])
  const rest = game(3, win, false, ['p2', 'p3', 'p4', 'p1'])
  const scratch = { ...game(4, win), cancelled: true }
  const next = { ...game(5, win), score: undefined }
  const games = [next, scratch, rest, two, one]
  const solo = runBook(games, [], squad)
  const withMatch = runBook(games, [next, one], squad)
  assert.deepEqual(solo.home, withMatch.home)
  assert.equal(solo.byGame.size, 0)
  assert.equal(withMatch.byGame.size, 2)
  assert.equal(solo.home.find((r) => r.ids.length === 1 && r.ids[0] === 'p0')?.run, 2)
  const goal = withMatch.byGame.get(next.id)!.find((r) => r.ids.includes('p0') && r.goal)?.goal
  assert.equal(goal?.label, 'Win {0} in a row together')
  assert.equal(goal?.n, 3)
  const played = record(games, 'p0').played
  assert.deepEqual(
    played.map((m) => m.id),
    [one.id, two.id],
  )
  for (const rival of squad.slice(1)) {
    assert.deepEqual(record(played, 'p0', rival, 'against'), record(games, 'p0', rival, 'against'))
  }
})

test('a pair keeps a run across a sit-out and a change of partner. Only confirmation settles the bet', () => {
  const codes = ['p0', 'p1', 'p2', 'p3', 'p4']
  const win: Score['sets'] = [
    [6, 1],
    [6, 4],
  ]
  const loss: Score['sets'] = [
    [3, 6],
    [2, 6],
  ]
  const one = game(1, win)
  const two = game(2, win)
  const off = game(3, loss, false, ['p2', 'p4', 'p1', 'p3'])
  const split = game(4, loss, false, ['p0', 'p3', 'p2', 'p4'])
  const upcoming = game(5, loss, false, ['p1', 'p0', 'p3', 'p2'])
  const previous = [one, two, off, split]
  const story = (games: Game[]) =>
    runBook(games, [upcoming], codes)
      .byGame.get(upcoming.id)!
      .find((r) => r.ids.length === 2 && r.ids.includes('p1'))!
  const before = story(previous)
  assert.equal(before.run, 2)
  assert.equal(before.label, 'One more win sets a squad record of {0}.')
  assert.equal(before.n, 3)
  assert.equal(story([...previous, { ...upcoming, cancelled: true }]).label, before.label)
  const recap = story([...previous, upcoming])
  assert.equal(recap.label, 'Winning run ended at {0}')
  assert.equal(recap.n, 2)
  assert.deepEqual(recap.form, ['W', 'W', 'L'])
  const outcome = { ...upcoming, score: { ...upcoming.score!, sets: win } }
  const won = runBook([...previous, outcome], [outcome], codes)
  assert.equal(won.byGame.get(upcoming.id)![0].label, 'New squad record · {0} wins in a row')
  assert.equal(won.home.find((r) => r.ids.length === 2)?.run, 3)
  const draw = {
    ...upcoming,
    score: {
      sets: [
        [6, 3],
        [3, 6],
      ] as Score['sets'],
      timed: true,
      tiebreak: false,
    },
  }
  assert.equal(runBook([...previous, draw], [draw], codes).byGame.get(draw.id)![0].run, 0)
  const sameTime = { ...two, starts: upcoming.starts }
  assert.equal(story([one, sameTime]).run, 1)
})

test('player breakdown separates replies, rotation, missing data and multi-court sessions', () => {
  const board = makeDemo(now, 8)
  const id = 'p4'
  const a = game(1, [
      [6, 3],
      [6, 1],
    ]),
    b = game(2, [
      [6, 3],
      [6, 1],
    ]),
    c = game(3, [
      [6, 3],
      [6, 1],
    ])
  a.answers = { [id]: false }
  b.rested = [id]
  b.answers = { [id]: true }
  c.answers = {}
  const other = { ...a, id: 'peer', session: { lead: false, label: 'Court 2', other: a.id } }
  const cancelled = { ...a, id: 'cancelled', cancelled: true }
  const batch = [a, b, c, other, cancelled]
  assert.deepEqual(attendance(batch, id), { turns: 1, away: 1, last: b.day })
  board.group.games = batch
  const data = view(board, 0, 24, true, true).season!
  const who = data.roster.findIndex((p) => p.id === id)
  assert.deepEqual(data.visits['30'][who], { turns: 1, away: 1, last: b.day })
  assert.ok(data.results.every((m) => !('answers' in m)))
})
test('the full attendance table preserves per-player replies, shared courts and partial periods', () => {
  const roster = Array.from({ length: 16 }, (_, n) => 'p' + n)
  const batch = Array.from({ length: 160 }, (_, i) => {
    const m = game(
      1 + (i % 19),
      [
        [6, 2],
        [6, 3],
      ],
      false,
      roster.slice(i % 13, (i % 13) + 4),
    )
    m.id = 'visit-' + i
    m.answers = Object.fromEntries(roster.map((id, j) => [id, (i + j) % 3 !== 0]))
    m.rested = roster.filter((_, j) => (j + i) % 5 === 0)
    m.session = undefined
    if (i % 13 === 1) m.cancelled = true
    if (i % 11 === 2) m.score = undefined
    if (i % 7 === 4) m.answers = {}
    return m
  })
  for (let i = 0; i < batch.length - 1; i += 8) {
    const first = batch[i],
      next = batch[i + 1]
    first.session = { lead: true, label: 'Court 1', other: next.id }
    next.session = { lead: false, label: 'Court 2', other: first.id }
    first.answers.p15 = false
    next.rested.push('p15')
  }
  const original = structuredClone(batch)
  for (const games of [
    [],
    batch,
    batch.slice(1, 97),
    batch.slice(3),
    batch.slice().reverse(),
    [...batch, ...batch],
  ]) {
    for (const players of [
      [],
      ['p7'],
      roster.slice(2, 6),
      roster,
      [...roster].reverse(),
      ['former', ...roster],
    ]) {
      assert.deepEqual(
        rosterAttendance(games, players),
        players.map((id) => attendance(games, id)),
      )
    }
  }
  assert.deepEqual(batch, original)
})

test('attendance keeps a single reply per person when older rosters and court lists overlap', () => {
  const roster = Array.from({ length: 60 }, (_, i) => 'member-' + i)
  const games = Array.from({ length: 180 }, (_, i) => {
    const group = i % (roster.length - 8)
    const slots = roster.slice(group, group + 4)
    const m = game(1 + (i % 19), [[6, 1]], false, slots)
    m.id = 'match-' + i
    m.session = undefined
    const [playing, missed, absent] = roster.slice(group + 3)
    m.rested = [missed, playing, missed, 'guest']
    m.answers = { [playing]: false, [missed]: false, [absent]: false, guest: false }
    if (i % 4 === 0) m.answers = {}
    if (i % 9 === 2) m.cancelled = true
    if (i % 7 === 3) m.score = undefined
    return m
  })
  const before = structuredClone(games)
  const people = [roster[4], ...roster, 'former', roster[4]]
  for (const period of [games, games.slice(7, 57), games.slice().reverse()]) {
    const totals = rosterAttendance(period, people)
    assert.deepEqual(
      totals,
      people.map((id) => attendance(period, id)),
    )
    assert.notEqual(totals[0], totals.at(-1))
  }
  assert.deepEqual(games, before)
})

test('one-off wins never outrank established partners, score conversions reflect the side played', () => {
  const roster = makeDemo(now, 5).group.players
  const games = [
    game(1, [
      [4, 6],
      [6, 3],
      [6, 4],
    ]),
    game(2, [
      [0, 6],
      [6, 1],
      [3, 6],
    ]),
    game(
      3,
      [
        [4, 6],
        [6, 4],
        [6, 3],
      ],
      false,
      ['p3', 'p2', 'p1', 'p0'],
    ),
    game(
      4,
      [
        [6, 0],
        [6, 1],
      ],
      false,
      ['p0', 'p2', 'p1', 'p3'],
    ),
  ]
  const row = record(games, 'p0')
  assert.equal(row.openers, 2)
  assert.equal(row.conversions, 1)
  assert.equal(row.bagelsAgainst, 1)
  assert.equal(row.bagels, 1)
  assert.equal(connections(games, roster, 'p0', true).highlight?.other, 'p1')
  assert.equal(connections(games, roster, 'p0', false).highlight?.other, 'p2')
  assert.equal(connections([], roster, 'p0', true).highlight, undefined)
})

test('Wrapped counts the bench pick separately, excludes a deciding tie-break from games and shares records', () => {
  const { group: g, me } = makeDemo(now, 5)
  const a = game(
    1,
    [
      [3, 6],
      [6, 4],
      [10, 6],
    ],
    true,
  )
  const b = game(
    2,
    [
      [7, 6],
      [6, 4],
    ],
    false,
    ['p2', 'p3', 'p0', 'p1'],
  )
  const c = game(
    3,
    [
      [6, 0],
      [6, 0],
    ],
    false,
    ['p4', 'p2', 'p3', 'p1'],
  )
  const old = game(4, [
    [6, 0],
    [6, 0],
  ])
  old.day = '2026-11-30'
  old.starts = a.starts - 24 * HOUR
  c.predictions[me] = { winner: 0, sets: [2, 0] }
  const waiting = game(5, [
    [7, 6],
    [6, 7],
    [7, 6],
  ])
  waiting.review = { by: 'p1', approved: ['p1'], at: now - 20 }
  const cancelled = game(6, [
    [7, 6],
    [6, 7],
    [7, 6],
  ])
  cancelled.cancelled = true
  g.cups = []
  g.games = [a, b, c, old, waiting, cancelled]
  const all = highlights(g, '2026-12', undefined, now)
  const mine = highlights(g, '2026-12', me, now)
  const group = (k: string) => all.find((p) => p.title === k)!
  const person = (k: string) => mine.find((p) => p.title === k)!
  assert.deepEqual(group('Squad matches').values, [7, 54])
  assert.equal(group('Squad matches').figure, '3')
  assert.equal(group('Most games in a match').figure, '23')
  assert.equal(group('Comeback wins').figure, '1')
  assert.deepEqual(group('Comeback wins').people, [me, 'p1'])
  assert.equal(person('Frequent opponents').figure, '1–1')
  assert.equal(person('Frequent opponents').people[0], me)
  assert.equal(person('Win rate').figure, '50%')
  assert.equal(person('Your matches').figure, '2')
  assert.equal(person('Time on court').figure, '3h')
  assert.equal(person('Prediction points').figure, '5')
  assert.equal(highlights(g, '2026', me, now)[0].figure, '3')
  assert.equal(highlights(g, '2026-10', me, now).length, 0)
  assert.equal(
    person('New badges').figure,
    String(targets(g, me, now).filter((b) => b.day?.startsWith('2026-12')).length),
  )
  const index = storyIndex(g, now, me, targets(g, me, now), new Map(g.players.map((p, i) => [p.id, i])))
  for (const [key, list] of [
    ['2026-12', all],
    ['2026-12-me', mine],
  ] as const) {
    assert.deepEqual(
      index.pages[key].map((item) => ({
        title: index.vocabulary[item.label],
        figure: item.value,
        note: index.vocabulary[item.note],
        values: item.args,
        people: item.people.map((p) => g.players[p].id),
        color: item.tone,
        awards: item.awards?.map((i) => index.vocabulary[i]),
      })),
      list,
    )
  }
})
test('A Wrapped Cup is only earned in the period of its last confirmed match, including shared titles', () => {
  const { group: g, me } = makeDemo(now, 4)
  g.cups = [{ id: 'cupX', title: 'Friends', at: 1, format: 'mini', roster: g.players.map((p) => p.id) }]
  g.games = Array.from({ length: 4 }, (_, i) => ({
    ...game(i + 1, [
      [6, 1],
      [6, 1],
    ]),
    cup: 'cupX',
  }))
  const page = (person?: string) =>
    highlights(g, '2026-12', person, now).find(
      (r) => r.title === (person ? 'Cup titles' : 'Cups completed'),
    )
  assert.deepEqual(page()?.people, [me, 'p1'])
  assert.equal(page(me)?.figure, '1')
  assert.equal(page('p2'), undefined)
  g.games[3].review = { by: 'p1', approved: ['p1'], at: now - 10 }
  assert.equal(page(), undefined)
  g.games[3].review = undefined
  g.cups[0].endedEarly = true
  assert.equal(page(), undefined)
})

test('each percentage links only its own scorecards, with one card for three tie-breaks', () => {
  const matches = [
    game(
      1,
      [
        [7, 6],
        [6, 7],
        [10, 8],
      ],
      true,
      ['p0', 'p1', 'p2', 'p3'],
    ),
    game(
      2,
      [
        [6, 4],
        [2, 6],
        [3, 6],
      ],
      false,
      ['p2', 'p3', 'p0', 'p1'],
    ),
    game(
      3,
      [
        [6, 0],
        [6, 0],
        [0, 6],
      ],
      false,
      ['p0', 'p1', 'p2', 'p3'],
    ),
    game(4, [[4, 4]], false, ['p0', 'p1', 'p2', 'p3']),
    game(
      5,
      [
        [6, 2],
        [1, 6],
        [4, 4],
      ],
      false,
      ['p2', 'p3', 'p0', 'p1'],
    ),
    game(
      6,
      [
        [6, 3],
        [6, 2],
      ],
      false,
      ['p4', 'p1', 'p2', 'p3'],
    ),
  ]
  for (const game of matches.slice(3, 5)) game.score!.timed = true
  const result = scoreSplits(record(matches, 'p0'))
  assert.deepEqual(
    result.map((s) => [s.won, s.total]),
    [
      [7, 11],
      [57, 102],
      [2, 4],
      [2, 2],
      [1, 2],
      [2, 3],
      [2, 2],
    ],
  )
  assert.deepEqual(
    result[5].scorecards.map((m) => m.id),
    ['g1'],
  )
  assert.deepEqual(
    result[6].scorecards.map((m) => m.id),
    ['g2', 'g1'],
  )
  assert.equal(result[5].rate, 67)
  assert.equal(scoreSplits(record(matches, 'p2'))[5].rate, 33)
  assert.ok(
    scoreSplits(record(matches, 'outside')).every((s) => s.rate === null && !s.scorecards.length),
  )
})

test('Pair targets carry over to the recap, follow the actual opposition and respect the original start time', () => {
  const a = ['p0', 'p1'],
    b = ['p2', 'p3'],
    codes = [...a, ...b]
  const win: Score['sets'] = [
    [6, 4],
    [6, 4],
  ]
  const loss: Score['sets'] = [
    [4, 6],
    [4, 6],
  ]
  const first = game(1, win),
    next = game(2, win, false, ['p3', 'p2', 'p1', 'p0']),
    later = game(3, win)
  const find = (results: Game[], fixture: Game, id: string) =>
    runBook(results, [fixture], codes)
      .byGame.get(fixture.id)
      ?.find((r) => r.scope === 'pair' && r.ids.includes(id))?.goal
  assert.equal(find([], first, 'p0')?.label, 'Get your first win together')
  const mission = find([first, later], next, 'p3')!
  assert.deepEqual(
    [mission.label, mission.n, mission.other, mission.hit],
    ['Level the series at {0}–{1}', 1, 1, undefined],
  )
  assert.deepEqual(find([later, next, first], next, 'p3'), { ...mission, hit: true })
  assert.equal(find([first, next], next, 'p1')?.hit, false)
  assert.equal(find([first, next], later, 'p0')?.label, 'Take the lead, {0}–{1}')
  const same = game(2, loss, false, ['p1', 'p0', 'p3', 'p2'])
  assert.deepEqual(find([first, same], same, 'p3'), { ...mission, hit: true })
  const other = game(3, win, false, ['p0', 'p1', 'p3', 'p4'])
  assert.equal(find([first, next], other, 'p0')?.label, 'Win the first meeting')
  assert.equal(find([{ ...first, cancelled: true }], next, 'p3')?.label, 'Get your first win together')
  assert.equal(find([first], { ...next, slots: ['p0', 'p1', 'p3', ''] }, 'p0'), undefined)
  assert.equal(
    find([{ ...first, starts: next.starts }], next, 'p3')?.label,
    'Get your first win together',
  )
})

test('squad comeback and multi-Cup totals show the whole team, personal totals credit just the player', () => {
  const { group: g } = makeDemo(now, 4)
  const roster = g.players.map((p) => p.id)
  g.cups = ['first', 'latest'].map((id) => ({ id, title: id, at: 1, format: 'mini', roster }))
  g.games = Array.from({ length: 8 }, (_, i) => ({
    ...game(
      i + 1,
      i < 4
        ? [
            [4, 6],
            [6, 2],
            [6, 1],
          ]
        : i < 6
          ? [
              [6, 4],
              [2, 6],
              [1, 6],
            ]
          : [
              [2, 6],
              [1, 6],
            ],
    ),
    cup: i < 4 ? 'first' : 'latest',
  }))
  const slides = highlights(g, '2026', undefined, now)
  for (const [label, n] of [
    ['Comeback wins', 6],
    ['Cups completed', 2],
  ] as const) {
    const frame = slides.find((f) => f.title === label)!
    assert.equal(frame.figure, String(n))
    assert.deepEqual([...frame.people].sort(), roster.slice().sort())
  }
  for (const id of roster) {
    const mine = highlights(g, '2026', id, now)
    for (const [label, n] of [
      ['Comeback wins', roster.indexOf(id) < 2 ? 4 : 2],
      ['Cup titles', 1],
    ] as const) {
      const frame = mine.find((f) => f.title === label)!
      assert.equal(frame.figure, String(n))
      assert.deepEqual(frame.people, [id])
    }
  }
})

test('a short rivalry prefers three meetings while claims still require five', () => {
  const roster = makeDemo(now, 8).group.players
  const games = [
    ['p2', 'p3'],
    ['p4', 'p2'],
    ['p5', 'p4'],
    ['p3', 'p5'],
    ['p2', 'p3'],
    ['p6', 'p3'],
    ['p2', 'p3'],
  ].map(([mate, other], i) =>
    game(
      i + 1,
      i === 1 || i === 2 || i === 5
        ? [
            [6, 3],
            [6, 4],
          ]
        : [
            [3, 6],
            [4, 6],
          ],
      false,
      ['p0', mate, 'p1', other],
    ),
  )
  for (const n of [3, 4, 5, 6, 7]) {
    const { minimum, highlight } = connections(games.slice(0, n), roster, 'p0', false)
    assert.equal(minimum, 5)
    assert.equal(highlight?.other, 'p1')
    assert.equal(highlight.total, n)
    assert.equal(highlight.total >= minimum, n >= 5)
  }
  const together = connections(games, roster, 'p0', true)
  assert.equal(together.minimum, 3)
  assert.equal(together.highlight?.other, 'p2')
  assert.equal(together.highlight?.total, 3)
  assert.equal(connections(games.slice(0, 1), roster, 'p0', false).highlight?.total, 1)
  assert.equal(connections([], roster, 'p0', false).highlight, undefined)
})
