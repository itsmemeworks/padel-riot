import type { pairTable } from '../shared/season.js'
import { active, confirmed, localTime, name, names, type Board, type Game } from '../shared/model.js'
import { recapExcuses } from '../shared/excuses.js'
import { cupStory, seasons } from '../shared/cup-race.js'
import { cupDays, replayTable, seasonPace } from '../shared/cup-desk.js'
import { cupGames, cupLength, currentCup } from '../shared/rotation.js'
import {
  comparePair,
  cupRows,
  cupPlace,
  percent,
  podium,
  recap,
  targets,
  tips,
  type Stats,
} from '../shared/stats.js'

// Only the Stats tab requests these summaries and opted-in recap lines.
// Never send whole matches, pending scores or another player's sealed pick.
export function insights(
  board: Board,
  done: Game[],
  table: Stats[],
  meetings: ReturnType<typeof pairTable>,
  cupId?: string,
  withDecisions = false,
) {
  const { group: g, now, me } = board
  const people = active(g)
  const rivals = table.flatMap((a, i) =>
    table.slice(i + 1).map((b) => {
      const head = meetings.against(a.id, b.id)
      const duo = meetings.pairs.find(
        (d) => (d.id === a.id && d.partner === b.id) || (d.id === b.id && d.partner === a.id),
      )
      const together = duo?.total ?? 0,
        won = duo?.wins ?? 0
      function apart(p: Stats) {
        const total = p.total - together
        return { id: p.id, total, rate: percent(p.wins - won, total) }
      }
      const withoutA = apart(a),
        withoutB = apart(b)
      const rate = percent(won, together)
      const verdict = comparePair({ id: a.id, total: together, rate }, withoutA, withoutB)
      return {
        a: a.id,
        b: b.id,
        winsA: head.wins,
        winsB: head.losses,
        draws: head.draws,
        setsA: head.setsFor,
        setsB: head.setsAgainst,
        gamesA: head.gamesFor,
        gamesB: head.gamesAgainst,
        form: head.form,
        together,
        won,
        rate,
        apartA: withoutA.rate,
        apartB: withoutB.rate,
        enough: verdict.enough,
        carrier: verdict.carrier,
      }
    }),
  )
  const today = localTime(now, g.settings.timeZone).day
  const periods = [today.slice(0, 7), today.slice(0, 4)]
  // Always offer the most recent played month/year when the current one is empty.
  if (done.length) periods.push(done[0].day.slice(0, 7), done[0].day.slice(0, 4))
  const wraps = [...new Set(periods)].map((period) => {
    const r = recap(g, period, undefined, now)
    const leader = r.scorers[0]
    const leaders = leader ? r.scorers.filter((s) => s.wins === leader.wins).map((s) => s.id) : []
    const best = r.best
    const winners = !best?.points
      ? []
      : tips(g.players, r.games)
          .filter((p) => p.points === best.points && p.exact === best.exact && p.total === best.total)
          .map((p) => p.id)
    return {
      period,
      games: r.games.length,
      minutes: r.minutes,
      sets: r.sets,
      players: r.played,
      leader: leader?.wins ? names(g, leaders, ', ') : '',
      wins: leader?.wins ?? 0,
      pair: r.pair ? names(g, [r.pair.id, r.pair.partner]) : '',
      pairWins: r.pair?.wins ?? 0,
      streak: r.longest ? name(g, r.longest.id) : '',
      run: r.longest?.peak ?? 0,
      oracle: winners.length ? names(g, winners, ', ') : '',
      points: best?.points ?? 0,
    }
  })
  const c = (cupId && g.cups.find((c) => c.id === cupId)) || g.cups[0]
  const tableRows = c ? cupRows(g, c, now) : []
  const played = c ? cupGames(g, c).filter((m) => confirmed(m, now)).length : 0
  const championIds =
    c && !c.endedEarly && played === cupLength(c) ? podium(tableRows).map((r) => r.id) : []
  const story = c ? cupStory(g, c, now, tableRows) : undefined
  const desk = withDecisions && c ? cupDays(g, c, now, tableRows, story) : undefined
  const preview = story?.preview
  // Derived from the signed-in board, never the currently loaded page of matches.
  // A website and a phone must agree about a tie, including a three-way tie.
  // All three samples travel together. Exploring one never makes a request.
  const detail =
    c && desk
      ? {
          rows: desk.rows,
          out: desk.out,
          scenes:
            preview && (played > 0 || preview.fixture)
              ? preview.scenarios.map((_, i) => {
                  const { rows, out } = replayTable(desk, preview, i)
                  return { rows, out }
                })
              : undefined,
          cancelled: g.games
            .filter((m) => m.cup === c.id && m.cancelled && !m.score)
            .map(({ day }) => ({ day })),
          earlier: g.games
            .filter(
              (m) =>
                m.starts >= c.at &&
                m.starts <= (c.closed ?? Infinity) &&
                !m.cup &&
                !m.cancelled &&
                m.records[0]?.at < c.at,
            )
            .map(({ id, day, time }) => ({ id, day, time })),
        }
      : undefined
  const cup = c
    ? {
        title: c.title,
        format: c.format,
        rounds: cupLength(c),
        played,
        champions: championIds.map((id) => name(g, id)),
        championIds,
        endedEarly: !!c.endedEarly,
        id: c.id,
        decisions: withDecisions ? c.decisions : undefined,
        story,
        detail,
        archive: g.cups.length > 1 ? seasons(g, now) : undefined,
        latest: c === g.cups[0],
        canStart: !currentCup(g, now),
        fixtures: cupGames(g, c)
          .sort((a, b) => a.starts - b.starts)
          .map((m) => ({
            id: m.id,
            day: m.day,
            ...(withDecisions ? { time: m.time, starts: m.starts, timeZone: m.timeZone } : {}),
            paired: m.paired,
            slots: m.slots,
            pending: !!m.score && !confirmed(m, now),
          })),
        rows: tableRows.map(({ id, total, points, wins, draws, losses, setDiff, gameDiff }, index) => ({
          id,
          // Older clients require a number. The detailed table uses null.
          place: total ? cupPlace(tableRows, index) : 0,
          setDiff,
          gameDiff,
          total,
          points,
          wins,
          draws,
          losses,
          name: name(g, id),
        })),
      }
    : undefined
  return {
    pace: withDecisions
      ? { mini: seasonPace(done, now, people.length), full: seasonPace(done, now, people.length * 3) }
      : undefined,
    rivals,
    wraps,
    excuses: recapExcuses(board, done),
    picks: tips(people, done),
    reserve: tips(people, done, true),
    badges: targets(g, me, now),
    cup,
  }
}
