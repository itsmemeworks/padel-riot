import { active, confirmed, localTime, name, names, type Board, type Game } from '../shared/model.js'
import { cupGames, cupLength } from '../shared/rotation.js'
import {
  comparePair,
  cupRows,
  duos,
  percent,
  podium,
  recap,
  record,
  targets,
  tips,
  type Stats,
} from '../shared/stats.js'

// Only the Stats tab requests these projections. Return numbers, never the
// original match objects, pending scores or another player's sealed pick.
export function insights(
  { group: g, now, me }: Board,
  done: Game[],
  table: Stats[],
  pairs: ReturnType<typeof duos>,
) {
  const people = active(g)
  const rivals = table.flatMap((a, i) =>
    table.slice(i + 1).map((b) => {
      const head = record(done, a.id, b.id, 'against')
      const duo = pairs.find(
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
  const c = g.cups[0]
  const tableRows = c ? cupRows(g, c, now) : []
  const played = c ? cupGames(g, c).filter((m) => confirmed(m, now)).length : 0
  const championIds =
    c && !c.endedEarly && played === cupLength(c) ? podium(tableRows).map((r) => r.id) : []
  const cup = c
    ? {
        title: c.title,
        format: c.format,
        rounds: cupLength(c),
        played,
        champions: championIds.map((id) => name(g, id)),
        championIds,
        endedEarly: !!c.endedEarly,
        rows: tableRows.map(({ id, total, points, wins }) => ({
          id,
          total,
          points,
          wins,
          name: name(g, id),
        })),
      }
    : undefined
  return {
    rivals,
    wraps,
    picks: tips(people, done),
    reserve: tips(people, done, true),
    badges: targets(g, me, now),
    cup,
  }
}
