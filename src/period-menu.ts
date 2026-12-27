import { confirmed, localTime, type Board, type Game, type Group } from '../shared/model.js'
import { leagueAnswers } from '../shared/season.js'
import { leaderboard, leagueTable, periodGames, selectPeriod, type Period } from '../shared/stats.js'

function section(
  g: Group,
  history: Game[],
  now: number,
  today: string,
  period: Period,
  include: boolean,
) {
  const checked = periodGames(history, period, now, today)
  const pending = g.games.filter((m) => m.score && !m.cancelled && !confirmed(m, now))
  const reviews = periodGames(pending, period, now, today).sort((a, b) => b.starts - a.starts)
  const preview = include && reviews.length > 0
  // Sort all results together for a preview. Simultaneous courts keep their source order.
  const games = preview ? selectPeriod(g, period, now, true) : checked
  const seen = new Set(games.flatMap((m) => m.slots))
  const members = g.players.filter((p) => !p.retired || seen.has(p.id))
  const { ordered: rows, places } = leagueTable(members)(leaderboard(members, games))
  let summary: ReturnType<typeof leagueAnswers> | undefined
  const answers = () => (summary ??= leagueAnswers(members, games, rows, checked))
  return { checked, reviews, preview, games, members, rows, places, answers }
}

export type LeagueView = ReturnType<typeof section>

function index({ group: g, now, revision }: Board, history: Game[], today: string) {
  const current = today.slice(0, 4)
  const years = new Map<Period, number>()
  for (const game of history) {
    const year = game.day.slice(0, 4) as Period
    if (year < current) years.set(year, (years.get(year) ?? 0) + Number(game.starts <= now))
  }
  const totals = new Map<Period, number>()
  for (const key of ['all', 'year', '90', '30'] as const) {
    totals.set(key, periodGames(history, key, now, today).length)
  }
  for (const year of [...years.keys()].sort().reverse()) totals.set(year, years.get(year)!)
  let next = Infinity
  for (const game of g.games)
    if (game.score && !game.cancelled && game.starts > now) next = Math.min(next, game.starts)

  // Retain only the last period and mode on this immutable squad snapshot.
  let last: { period: Period; include: boolean; data: LeagueView } | undefined
  function view(period: Period, include: boolean) {
    if (!last || last.period !== period || last.include !== include)
      last = { period, include, data: section(g, history, now, today, period, include) }
    return last.data
  }
  return { today, now, next, revision, count: history.length, totals, view }
}

const menus = new WeakMap<Group, ReturnType<typeof index>>()
// The club already supplies a sorted, confirmed history. On the same revision its
// length changes when a score reaches its deadline, including while Stats is open.
export function periodMenu(board: Board, history: Game[]) {
  const { group: g, revision, now } = board
  const today = localTime(now, g.settings.timeZone).day
  const saved = menus.get(g)
  if (
    saved &&
    saved.today === today &&
    saved.revision === revision &&
    saved.count === history.length &&
    saved.now <= now &&
    now < saved.next
  )
    return saved
  const menu = index(board, history, today)
  menus.set(g, menu)
  return menu
}
