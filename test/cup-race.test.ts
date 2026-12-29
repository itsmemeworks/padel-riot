import { cupDays, replayTable, seasonPace } from '../shared/cup-desk.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { counts, scoreLine, type Score } from '../shared/model.js'
import { change } from '../shared/play.js'
import { cupGames, cupLength, cupQuota } from '../shared/rotation.js'
import { cupPlace, cupRows, podium, pickLog } from '../shared/stats.js'
import {
  type CupProjection,
  cupStory,
  outOnPoints,
  projection,
  sampleScores,
  seasons,
} from '../shared/cup-race.js'
import { view } from '../server/mobile.js'

const now = Date.parse('2026-12-21T12:30:00Z')
function start(n = 5, format: 'mini' | 'full' = 'mini') {
  const b = makeDemo(now, n)
  change(b.group, b.me, { type: 'cup', format, title: 'Cup test' }, now)
  const g = b.group,
    c = g.cups[0]
  return { b, g, c }
}

test('A hypothetical Cup score produces the identical ranking and tie breaks to a confirmed score for every size', () => {
  for (const size of [4, 5, 6, 8, 16])
    for (const format of ['mini', 'full'] as const) {
      const { g, c, b } = start(size, format)
      const initial = JSON.stringify(g)
      const first = cupStory(g, c, now)!
      assert.ok(first.preview?.sample)
      assert.equal(new Set(first.preview.teams).size, 4)
      assert.equal(first.race!.limits.length, size)
      assert.ok(first.race!.limits.every((r) => r.max === cupQuota(c) * 3))
      assert.equal(JSON.stringify(g), initial)
      simulateCup(g, now, true)
      const games = cupGames(g, c)
      const total = cupLength(c)
      const final = games[games.length - 1]
      const score = final.score
      delete final.score
      const before = JSON.stringify(g)
      const story = cupStory(g, c, now)!
      assert.deepEqual(story.preview?.teams, final.slots)
      assert.equal(story.preview?.sample, false)
      assert.equal(story.preview?.final, true)
      assert.equal(story.awards, undefined)
      const projected = view({ ...b, detail: final.id }, 0, 24, true)
      assert.deepEqual(projected.stats!.cup?.story, story)
      assert.deepEqual(projected.matches.find((m) => m.id === final.id)?.cupPreview, story.preview)
      assert.equal(JSON.stringify(g), before)
      for (const [index, s] of sampleScores.entries()) {
        const result: CupProjection['scenarios'][number] = story.preview!.scenarios[index]
        final.score = s
        const table = cupRows(g, c, now)
        assert.equal(result.points, table[0].points)
        // The caption follows the winner. The hypothetical table above
        // still uses the original team order for all three outcomes.
        assert.equal(result.score, index === 2 ? '6–4  6–4' : scoreLine(s))
        assert.deepEqual(
          result.leaders,
          podium(table).map((r) => r.id),
        )
        assert.equal(
          result.leaders.some((id) => story.race!.out.includes(id)),
          false,
        )
        assert.ok(table.every((r) => r.total === (4 * total) / size))
      }
      final.score = score
      const done = view(b, 0, 24, true).stats!.cup!
      assert.deepEqual(done.story!.awards![0].players, done.championIds)
      assert.equal(done.story?.preview, undefined)
      assert.equal(done.story?.race, undefined)
    }
})

test('A player cannot catch a teammate who stays ahead even if they both win', () => {
  const [a, b, c, d, e, f] = ['a', 'b', 'c', 'd', 'e', 'f']
  const rows = [a, b, c, d, e, f].map((id, i) => ({
    id,
    points: [7, 5, 5, 7, 10, 1][i],
    setDiff: 0,
    gameDiff: 0,
    left: i === 4 ? 0 : 1,
  }))
  assert.deepEqual(outOnPoints(rows, []), [b, c, f])
  assert.deepEqual(outOnPoints(rows, [[a, d, b, c]]), [b, c, f])
  const high = rows.map((r) => ({ ...r, points: r.id === b ? 8 : r.points }))
  assert.deepEqual(outOnPoints(high, [[a, b, c, d]]), [a, c, f])
  // The leader has no appearances left. Four rivals on the same points have to play each other.
  const last = rows.slice(0, 5).map((r, i) => ({ ...r, points: 10, left: i === 4 ? 0 : 1 }))
  assert.deepEqual(outOnPoints(last, [[a, b, c, d]]), [e])
  // With one point in hand, a draw leaves a chance to win on margins.
  last[4].points++
  assert.deepEqual(outOnPoints(last, [[a, b, c, d]]), [])
})

test('The bounded race search agrees with exhaustive win, draw and loss combinations for locked rounds', () => {
  let seed = 31
  const roll = (limit: number) => (seed = (seed * 16807) % 2147483647) % limit
  for (let i = 0; i < 80; i++) {
    const players = 'abcdef'.split('')
    const locked = Array.from({ length: 1 + roll(5) }, () => {
      const bag = [...players]
      return Array.from({ length: 4 }, () => bag.splice(roll(bag.length), 1)[0])
    })
    const rows = players.map((id) => ({
      id,
      points: roll(16),
      left: locked.filter((t) => t.includes(id)).length,
      setDiff: 0,
      gameDiff: 0,
    }))
    const alive = new Set<string>()
    function check(data: typeof rows, n = 0) {
      if (n === locked.length) {
        const max = Math.max(...data.map((p) => p.points))
        data.filter((p) => p.points === max).forEach((p) => alive.add(p.id))
      } else for (const score of sampleScores) check(projection(data, locked[n], score), n + 1)
    }
    check(rows)
    assert.deepEqual(
      outOnPoints(rows, locked),
      players.filter((p) => !alive.has(p)),
    )
  }
})

test('No pending scores, private picks, empty seats or friendly results affect Cup awards', () => {
  const { g, c, b } = start(5)
  simulateCup(g, now, true)
  const final = cupGames(g, c)[0]
  final.review = { by: b.me, at: now, approved: [b.me] }
  const one = cupStory(g, c, now)!
  assert.equal(one.preview, undefined)
  assert.equal(one.awards, undefined)
  final.score = sampleScores[1]
  final.predictions = { [b.me]: { sets: [1, 1], winner: 2 } }
  assert.deepEqual(cupStory(g, c, now), one)
  const [p] = final.slots
  final.slots[0] = ''
  delete final.score
  assert.equal(cupStory(g, c, now)?.preview, undefined)
  final.slots[0] = p
  final.paired = false
  assert.equal(cupStory(g, c, now)?.preview?.sample, true)
  final.paired = true
  final.score = sampleScores[1]
  assert.ok(cupStory(g, c, now + 13 * 3600 * 1000)?.awards)
  c.endedEarly = true
  assert.equal(cupStory(g, c, now + 13 * 3600 * 1000), undefined)
})

test('The ceremony honours shared places, comebacks, the top partnership, forecasters and improvements', () => {
  const { g, c } = start(4)
  simulateCup(g, now, true)
  const games = cupGames(g, c).sort((a, b) => a.starts - b.starts)
  const [a, b, d, e] = c.roster
  const reverse: Score = {
    sets: [
      [6, 3],
      [2, 6],
      [1, 6],
    ],
    tiebreak: false,
    timed: false,
  }
  for (const [i, m] of games.entries()) {
    m.slots = i === 0 ? [a, b, d, e] : i === 1 ? [a, d, b, e] : [a, e, b, d]
    m.score = i === 0 ? reverse : i === 1 ? sampleScores[1] : sampleScores[0]
    m.predictions = { [a]: { winner: 0, sets: [2, 0] }, [b]: { winner: 0, sets: [2, 0] } }
  }
  const prizes = cupStory(g, c, now)!.awards!
  const prize = (kind: string) => prizes.find((p) => p.kind === kind)!
  assert.deepEqual(prize('champion').players, [e])
  assert.deepEqual(prize('second').players, [a])
  assert.deepEqual(prize('pair').players, [a, e].sort())
  assert.deepEqual(new Set(prize('calls').players), new Set([a, b]))
  assert.equal(prize('calls').value, 10)
  assert.equal(prize('calls').extra, 2)
  assert.deepEqual(prize('rise').players, [a])
  assert.equal(prize('rise').value, 5)
  assert.equal(prize('margin').value, 8 + counts(reverse).games[1] - counts(reverse).games[0])
  assert.deepEqual(new Set(prize('bottle').players), new Set([a, b]))
  assert.deepEqual(prize('spoon').players, [b])
  for (const m of games) {
    m.score = sampleScores[1]
    m.predictions = {}
  }
  const tied = cupStory(g, c, now)!.awards!
  assert.equal(tied[0].players.length, 4)
  assert.ok(
    tied.every((a) => !['second', 'spoon', 'calls', 'margin', 'rise', 'bottle'].includes(a.kind)),
  )
  assert.deepEqual(
    cupRows(g, c, now).map((_, i, table) => cupPlace(table, i)),
    [1, 1, 1, 1],
  )
})

test('Personal calls are chronological and private, preserve a run across skips and exclude pending, cancelled and future results', () => {
  const { b, g, c } = start(8)
  simulateCup(g, now, true)
  const games = cupGames(g, c).sort((a, b) => a.starts - b.starts)
  const other = c.roster.find((p) => p !== b.me)!
  const exact = { winner: 0 as const, sets: [2, 0] as [number, number] }
  const wrong = { winner: 1 as const, sets: [1, 2] as [number, number] }
  const right = { winner: 0 as const, sets: [2, 1] as [number, number] }
  for (const [i, m] of games.entries()) {
    m.score = sampleScores[0]
    m.predictions = { [other]: wrong }
    if (i !== 1) m.predictions[b.me] = i === 3 ? wrong : i === 2 ? right : exact
    m.rested = [0, 2, 3].includes(i) ? [b.me] : []
  }
  games[5].review = { by: other, at: now, approved: [other] }
  games[6].cancelled = true
  games[7].starts = now + 1
  const data = pickLog([...games].reverse(), b.me, false, now)
  assert.equal(data.run, 1)
  assert.equal(data.best, 2)
  assert.deepEqual(
    data.calls.map((r) => r.points),
    [5, 0, 3, 5],
  )
  assert.deepEqual(
    data.calls.map((r) => r.game.id),
    [4, 3, 2, 0].map((i) => games[i].id),
  )
  assert.deepEqual(data.calls[1].actual, [2, 0])
  assert.deepEqual(data.calls[1].predicted, [1, 2])
  const bench = pickLog(games, b.me, true, now)
  assert.deepEqual(
    bench.calls.map((r) => r.points),
    [0, 3, 5],
  )
  assert.equal(bench.run, 0)
  assert.equal(bench.best, 2)
  const mine = view(b, 0, 24, true, true).season!.results
  const theirs = view({ ...b, me: other }, 0, 24, true, true).season!.results
  const entry = (i: number, rows = mine) => rows.find((r) => r.id === games[i].id)
  assert.deepEqual(entry(2)?.call, [2, 1])
  assert.equal(entry(1)?.call, undefined)
  assert.deepEqual(entry(1, theirs)?.call, [1, 2])
  assert.equal(entry(5)?.pending, true)
  assert.equal(entry(5)?.call, undefined)
  assert.equal(entry(5, theirs)?.tips, undefined)
  assert.equal(entry(6), undefined)
  assert.equal(entry(7), undefined)
  assert.ok(mine.every((r) => !r.tips || r.tips.every((t) => t.length === 3)))
})

test('The season menu separates titles, selected fixtures and unfinished Cups, including shared champions', () => {
  const { g, c, b } = start(4)
  simulateCup(g, now, true)
  const first = cupGames(g, c)
  for (const game of first) game.score = sampleScores[1]
  change(g, b.me, { type: 'cup', format: 'mini', title: 'Season two' }, now)
  const second = g.cups[0]
  simulateCup(g, now)
  const selected = (id?: string) => view(b, 0, 24, true, true, false, id).stats!.cup!
  const recent = selected()
  assert.equal(recent.id, second.id)
  assert.equal(recent.latest, true)
  assert.equal(recent.canStart, false)
  assert.equal(recent.played, 1)
  assert.equal(recent.story?.awards, undefined)
  assert.deepEqual(
    recent.archive!.items.map((i) => i.id),
    [second.id, c.id],
  )
  const old = selected(c.id)
  assert.equal(old.latest, false)
  assert.equal(old.canStart, false)
  assert.equal(old.story?.awards?.[0].players.length, 4)
  assert.equal(old.story?.preview, undefined)
  assert.deepEqual(new Set(old.fixtures.map((f) => f.id)), new Set(first.map((m) => m.id)))
  assert.equal(selected('unknown').id, second.id)
  simulateCup(g, now, true)
  assert.equal(selected(c.id).canStart, true)
  assert.equal(seasons(g, now).champions[0].titles, 2)
  second.endedEarly = true
  assert.equal(selected().story, undefined)
  assert.equal(selected().championIds.length, 0)
  assert.ok(selected().archive!.champions.every((p) => p.titles === 1))
})

test('the native Cup desk replays the real order without private choices or depending on the match page', () => {
  for (const size of [4, 5, 8, 16]) {
    const { g, c, b } = start(size, 'full')
    for (let i = 1; i <= 3; i++) simulateCup(g, now)
    const prior = JSON.stringify(g)
    const rich = view(b, 0, 1, true, true).stats!
    const cup = rich.cup!
    assert.ok(cup.detail)
    const desk = cupDays(g, c, now)
    assert.deepEqual(cup.detail.rows, desk.rows)
    assert.equal(cup.detail.scenes?.length, 3)
    for (const [i, scene] of cup.detail.scenes!.entries()) {
      const expected = replayTable(desk, cup.story!.preview!, i)
      assert.deepEqual(scene.rows, expected.rows)
      assert.deepEqual(scene.out, expected.out)
    }
    assert.equal(rich.pace?.mini, seasonPace(g.games, now, size))
    assert.equal(rich.pace?.full, seasonPace(g.games, now, size * 3))
    assert.doesNotMatch(
      JSON.stringify(cup.detail),
      /predictions|messages|photo|token|note|private|https?:/,
    )
    assert.ok(cup.fixtures.every((x) => x.time && x.starts))
    assert.equal(view(b, 0, 1, true).stats?.cup?.detail, undefined)
    assert.equal(view(b, 0, 1, true).stats?.pace, undefined)
    assert.equal(JSON.stringify(g), prior)
    simulateCup(g, now, true)
    const end = view(b, 0, 1, true, true).stats?.cup
    assert.ok(end)
    assert.equal(end.detail?.scenes, undefined)
    assert.ok(end.detail?.rows.every((r) => r.marks.length === 12))
  }
})
test('a held Cup score cannot be projected and leaves an unplayed player without a rank', () => {
  const { g, c, b } = start()
  simulateCup(g, now)
  const m = cupGames(g, c)[0]
  m.review = { by: m.slots[0], at: now, approved: [m.slots[0]] }
  const cup = view(b, 0, 1, true, true).stats!.cup!
  assert.equal(cup.played, 0)
  assert.equal(cup.detail?.scenes, undefined)
  assert.ok(cup.detail?.rows.every((p) => p.place == null && p.marks.length === 0))
  assert.equal(cup.fixtures[0].pending, true)
  assert.doesNotMatch(JSON.stringify(cup.fixtures[0]), /score|approvals|predictions/)
})

test('Cup places count only players who have played, including a losing first pair', () => {
  for (const size of [4, 5, 8, 16]) {
    const { g, c, b } = start(size)
    const desk = cupDays(g, c, now)
    const preview = cupStory(g, c, now)!.preview!
    const waiting = Array.from({ length: size - 4 }, () => null)
    const expected = [1, 1, 3, 3, ...waiting]
    const places = (rows: typeof desk.rows) => rows.map((r) => r.place)
    const mobile = () => view(b, 0, 1, true, true).stats!.cup!
    assert.ok(mobile().rows.every((r) => r.place === 0))
    simulateCup(g, now)
    const game = cupGames(g, c)[0]
    for (const [index, score] of sampleScores.entries()) {
      const forecast = replayTable(desk, preview, index)
      const ranks = index === 1 ? [1, 1, 1, 1, ...waiting] : expected
      assert.deepEqual(places(forecast.rows), ranks)
      game.score = score
      const real = cupDays(g, c, now)
      assert.deepEqual(places(real.rows), ranks)
      const actual = mobile()
      assert.deepEqual(places(actual.detail!.rows), ranks)
      assert.deepEqual(
        actual.rows.map((r) => r.place),
        ranks.map((n) => n ?? 0),
      )
      assert.deepEqual(
        actual.rows.map((r) => r.id),
        real.rows.map((r) => r.id),
      )
      for (const scene of actual.detail!.scenes!) {
        for (const r of scene.rows) {
          const above = scene.rows.filter(
            (p) =>
              p.total &&
              (p.points > r.points ||
                (p.points === r.points &&
                  (p.setDiff > r.setDiff || (p.setDiff === r.setDiff && p.gameDiff > r.gameDiff)))),
          )
          assert.equal(r.place, r.total ? above.length + 1 : null)
        }
      }
    }
    assert.ok(desk.rows.every((r) => r.place === null))
  }
})
