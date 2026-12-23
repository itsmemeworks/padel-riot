import test from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { change } from '../shared/play.js'
import { history } from '../shared/model.js'
import { carry, record, targets, recap, tips } from '../shared/stats.js'
import { demo, view } from '../server/mobile.js'
import { make } from './host.js'
import { mobile } from '../server/mobile.js'

const at = Date.parse('2026-12-21T12:30:00Z')

test('native demo can rehearse a whole Cup with the same size as the weekly group', () => {
  for (const size of [4, 5, 6, 8, 16]) {
    const params = new URLSearchParams({ players: String(size) })
    const original = demo(at, params).club
    assert.equal(original.demoSizes, true)
    assert.equal(original.standings.length, size)
    assert.equal(original.stats?.rivals.length, (size * (size - 1)) / 2)
    assert.equal(original.historyCount, 96)
    for (const cup of ['mini', 'full']) {
      params.set('cup', cup)
      params.set('rounds', '999')
      const last = demo(at, params).club
      const rounds = (cup === 'full' ? 3 : 1) * size
      assert.equal(last.historyCount, 96 + rounds)
      assert.equal(last.stats?.cup?.played, rounds)
      assert.equal(last.stats?.cup?.rows.length, size)
      assert.ok(last.stats?.cup?.rows.every((r) => r.total === (cup === 'full' ? 12 : 4)))
      assert.equal(last.matches.filter((m) => m.confirmed).length, last.historyCount)
      assert.equal(last.results?.rows.filter((r) => !r.pending).length, last.historyCount)
    }
  }
  for (const players of ['', '3', '17', '5.5', '5x', '04', 'Infinity']) {
    assert.equal(demo(at, new URLSearchParams({ players })).club.standings.length, 6)
  }
})

test('Mobile rivalry cards reproduce partnership lift and opponent form for 4 to 16 players', () => {
  for (const size of [4, 6, 16]) {
    const board = makeDemo(at, size)
    const games = history(board.group, at)
    const projected = view(board, 0, 24, true)
    const s = projected.stats!
    assert.equal(projected.matches.filter((m) => m.confirmed).length, 24)
    assert.equal(s.rivals.length, (size * (size - 1)) / 2)
    assert.equal(view(board).stats, undefined)
    for (const row of s.rivals) {
      const v = carry(games, row.a, row.b),
        against = record(games, row.a, row.b, 'against')
      assert.deepEqual(
        [row.winsA, row.winsB, row.draws, row.setsA, row.gamesB, row.form],
        [
          against.wins,
          against.losses,
          against.draws,
          against.setsFor,
          against.gamesAgainst,
          against.form,
        ],
      )
      assert.deepEqual(
        [row.carrier, row.enough, row.rate, row.apartA, row.apartB, row.together, row.won],
        [v.carrier, v.enough, v.pair.rate, v.apartA.rate, v.apartB.rate, v.pair.total, v.pair.wins],
      )
    }
    assert.deepEqual(s.picks, tips(board.group.players, games))
    assert.deepEqual(s.reserve, tips(board.group.players, games, true))
    assert.deepEqual(s.badges, targets(board.group, board.me, at))
    for (const card of s.wraps) {
      const r = recap(board.group, card.period, undefined, at)
      assert.equal(card.games, r.games.length)
      assert.equal(card.minutes, r.minutes)
      assert.equal(card.sets, r.sets)
      assert.equal(card.pairWins, r.pair?.wins ?? 0)
    }
    assert.ok(!JSON.stringify(s).includes('messages'))
    assert.ok(!JSON.stringify(s).includes('slots'))
  }
})

test('The demo Cup progresses in reproducible rounds, both formats get equal appearances, reset returns the base demo', () => {
  for (const [format, rounds] of [
    ['mini', 6],
    ['full', 18],
  ] as const) {
    const round = (n: number) => demo(at, new URLSearchParams({ cup: format, rounds: String(n) })).club
    assert.equal(round(0).stats?.cup?.played, 0)
    const partial = round(3)
    assert.equal(partial.stats?.cup?.played, 3)
    assert.equal(partial.historyCount, 99)
    assert.deepEqual(partial.stats?.cup?.champions, [])
    const finished = round(999999999)
    assert.equal(finished.historyCount, 96 + rounds)
    assert.equal(finished.stats?.cup?.played, rounds)
    assert.equal(finished.stats?.cup?.champions[0], finished.stats?.cup?.rows[0].name)
    assert.equal(
      finished.stats?.cup?.rows.every((r) => r.total === (rounds * 4) / 6),
      true,
    )
    assert.deepEqual(finished.stats?.cup?.rows, round(rounds).stats?.cup?.rows)
    assert.ok(
      partial.matches
        .filter((m) => m.cupName)
        .every((m) =>
          finished.matches.some(
            (n) => m.score === n.score && n.day === m.day && n.teamA === m.teamA && n.teamB === m.teamB,
          ),
        ),
    )
  }
  assert.equal(demo(at).club.stats?.cup, undefined)
  assert.equal(demo(at).club.historyCount, 96)
})
test('All joint champions appear after the final confirmed result and never in a closed Cup', () => {
  const b = makeDemo(at, 4)
  change(b.group, b.me, { type: 'cup', format: 'mini', title: 'Tied Cup' }, at)
  simulateCup(b.group, at, true)
  for (const m of b.group.games.filter((m) => m.cup))
    m.score = {
      sets: [
        [6, 4],
        [4, 6],
      ],
      timed: true,
      tiebreak: false,
    }
  assert.deepEqual(
    view(b, 0, 24, true).stats?.cup?.champions.sort(),
    b.group.players.map((p) => p.name).sort(),
  )
  b.group.cups[0].endedEarly = true
  assert.deepEqual(view(b, 0, 24, true).stats?.cup?.champions, [])
})
test('Only approved members can request the Stats tab and empty squads still have individual goals', async () => {
  const { db, rt, squad } = make()
  try {
    const { group, admin } = await squad()
    const load = async (key?: string) =>
      mobile(
        new Request('https://squad.example/api/mobile?stats=1&group=' + group, {
          headers: { 'X-Riot-Native': 'iOS', 'X-Riot-Devices': key ?? '' },
        }),
        rt,
      )
    assert.equal((await load()).status, 403)
    const res = await load(admin.mobileHeader(group))
    assert.equal(res.status, 200)
    const result = (await res.json()) as { club: ReturnType<typeof view> }
    assert.equal(result.club.stats!.rivals.length, 10)
    assert.ok(result.club.stats!.badges.every((b) => !b.earned))
    assert.ok(result.club.stats!.rivals.every((r) => r.carrier === null))
    assert.equal(result.club.stats!.wraps[0].games, 0)
  } finally {
    db.close()
  }
})
