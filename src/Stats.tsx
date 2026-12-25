import { RecordBook, PredictionLeague, MonthsPage } from './LeagueLedger'
import { StatsScope } from './StatCard'
import { Picks } from './Picks'
import { PlayerLink } from './PlayerLink'
import { tr, phrase } from './language'
import { useEffect, useRef, useState } from 'react'
import { Award, Download, HeartHandshake, BadgeCheck, CalendarRange, Zap } from 'lucide-react'
import { confirmed, localTime, name, player, type Game } from './display.js'
import { type Period, type Stats as Line, selectPeriod, leaderboard, record } from '../shared/stats.js'
import { exportCSV } from '../shared/csv.js'
import { TeamBattles, CarryLeague } from './Season'
import { FirstStats } from './FirstMatch'
import { Page } from './Club'
import { useClub } from './context'
import { Avatar, useReducedMotion, Tabs, Select, download } from './ui.js'
import { Compare } from './Compare'
import { Records } from './Records'
import { PlayerPage } from './PlayerPage'
import { ResultsGrid } from './StatsCharts'
function Overview({ rows, games }: { rows: Line[]; games: Game[] }) {
  const { g } = useClub()
  const top = [...rows].sort((a, b) => b.streak - a.streak)[0]
  return (
    <div className="metrics">
      <div>
        <strong>{games.length}</strong>
        <small>{tr('Matches')}</small>
      </div>
      <div>
        <strong>{games.reduce((n, m) => n + m.score!.sets.length, 0)}</strong>
        <small>{tr('Sets')}</small>
      </div>
      <div>
        <strong>{Math.round(games.reduce((n, m) => n + m.minutes, 0) / 60)}</strong>
        <small>
          <span className="full-stat">{tr('Hours booked')}</span>
          <span className="compact-stat" title={tr('Hours booked')}>
            {tr('Hours')}
          </span>
        </small>
      </div>
      <div>
        {top?.streak > 0 ? (
          <PlayerLink id={top.id} className="streak-leader">
            <strong className="pop">
              <Avatar p={player(g, top.id)} size={34} decorative />
              {phrase('{0}W', top.streak)}
            </strong>
            <small>
              <span className="full-stat">{phrase('{0} on form', name(g, top.id))}</span>
              <span className="compact-stat">
                {tr('Streak')}
                <span className="sr"> {name(g, top.id)}</span>
              </span>
            </small>
          </PlayerLink>
        ) : (
          <>
            <strong>{rows.filter((r) => r.total > 0).length}</strong>
            <small>{tr('Active players')}</small>
          </>
        )}
      </div>
    </div>
  )
}
import { StatsDesk } from './StatsDesk'
import { LeagueRace } from './LeagueRace'
import { Teams, Rivals } from './Meetings'
import { PairStory, BestPairs, Carriers } from './PartnerStory'

export function Stats({ tab, id }: { tab?: string; id?: string }) {
  const { path } = useClub()
  if (!tab || tab === 'players')
    return (
      <StatsDesk>
        <LeagueRace />
      </StatsDesk>
    )
  const calls = ['guess', 'picks', 'predictions'].includes(tab)
  const season = ['teams', 'months'].includes(tab)
  const Screen =
    tab === 'records'
      ? RecordBook
      : tab === 'months'
        ? MonthsPage
        : calls
          ? PredictionLeague
          : tab === 'rivals'
            ? Rivals
            : tab === 'pairs'
              ? BestPairs
              : tab === 'pair'
                ? PairStory
                : tab === 'teams'
                  ? Teams
                  : tab === 'carry'
                    ? Carriers
                    : undefined
  if (Screen)
    return (
      <StatsDesk period={season ? 'all' : undefined} official={season || calls}>
        <Screen key={path} />
      </StatsDesk>
    )
  return <OldStats tab={tab === 'guess' ? 'picks' : tab} id={id} />
}
function OldStats({ tab = 'players', id }: { tab?: string; id?: string }) {
  const { g, me, go, now, quiet, games: confirmedGames } = useClub()
  const reduceMotion = useReducedMotion()
  const revealGrid = useRef(false)
  useEffect(() => {
    if (!revealGrid.current) return
    // Respond only to a tab tap, leaving profile returns, links and live updates alone.
    const frame = requestAnimationFrame(() => {
      revealGrid.current = false
      const board = document.querySelector('.detailed-matrix .duel-table')?.getBoundingClientRect()
      const header = document.querySelector('.club-header')?.getBoundingClientRect()
      const tabs = document.querySelector('.club-header .tab-bar')?.getBoundingClientRect()
      if (!board || !header || !tabs || tabs.top <= header.bottom) return
      // Keep as much of the filters in view as possible. On short phones keep the column headers.
      const needed = board.bottom - tabs.top + 10
      const maxScroll = board.top - header.bottom - 10
      if (needed < 1 || maxScroll < 1) return
      // Stop between controls so a clipped shortcut or filter never peeks
      // out under the fixed header. Short screens keep the grid title.
      const anchor = Array.from(
        document.querySelectorAll(
          '.stat-launch, .season-tools, .season-tools .button-row, .season-mode',
        ),
        (el) => el.getBoundingClientRect().top - header.bottom - 8,
      ).find((delta) => delta >= needed - 4)
      window.scrollBy({
        top: Math.min(anchor ?? maxScroll, maxScroll),
        behavior: quiet || reduceMotion ? 'instant' : 'smooth',
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [tab, quiet, reduceMotion])
  const [period, select] = useState<Period>(() => {
    try {
      return (sessionStorage.getItem('period:' + g.id) as Period) || 'all'
    } catch {
      return 'all'
    }
  })
  const thisYear = localTime(now, g.settings.timeZone).day.slice(0, 4)
  const years = [...new Set(confirmedGames.map((m) => m.day.slice(0, 4)).filter((y) => y < thisYear))]
    .sort()
    .reverse()
  const chosen = period.length === 4 && period !== 'year' && !years.includes(period) ? 'all' : period
  const [preview, toggle] = useState(false)
  const canPreview = !id && tab !== 'picks'
  const scope =
    chosen === 'all'
      ? tr('All time')
      : chosen === 'year'
        ? tr('This year')
        : chosen === '30'
          ? tr('30 days')
          : chosen === '90'
            ? tr('90 days')
            : chosen
  const games = selectPeriod(g, chosen, now, canPreview && preview)
  if (!id && tab !== 'picks' && !g.games.some((m) => !m.cancelled && m.score)) {
    return <FirstStats />
  }
  const show = tab === 'teams' ? 'rivals' : tab === 'carry' ? 'pairs' : tab
  const reviews = games.filter((m) => !confirmed(m, now)).length
  const members = g.players.filter((p) => !p.retired || games.some((m) => m.slots.includes(p.id)))
  const rows = leaderboard(members, games)
  return (
    <StatsScope.Provider value={canPreview && preview ? tr('Including reviews') + ' · ' + scope : scope}>
      <Page
        back={!!id}
        title={id ? tr('Player stats') : tr('Stats')}
        action={
          <Select
            label={tr('Stats period')}
            value={chosen}
            options={[
              ['all', tr('All time')],
              ['year', tr('This year')],
              ['90', tr('90 days')],
              ['30', tr('30 days')],
              ...years.map((y) => [y as Period, y] as const),
            ]}
            onChange={(n) => {
              select(n)
              try {
                sessionStorage.setItem('period:' + g.id, n)
              } catch {}
            }}
          />
        }
      >
        {!id ? (
          <>
            {tab === 'players' && (
              <div className="season-summary">
                <Overview rows={rows} games={games} />
              </div>
            )}
            <div className="stat-launch">
              {(
                [
                  ['stats/picks', Zap, tr('Predictions')],
                  ['stats/carry', HeartHandshake, tr('Who’s carrying who?')],
                  ['wrapped', CalendarRange, tr('Wrapped')],
                  ['achievements/' + me, Award, tr('Badges')],
                ] as const
              ).map(([dest, Icon, label]) => (
                <button
                  type="button"
                  key={dest}
                  className="touch"
                  aria-pressed={dest === 'stats/' + tab}
                  onClick={() => go(dest)}
                >
                  <span>
                    <Icon aria-hidden size={19} />
                  </span>
                  {label}
                </button>
              ))}
            </div>
            <div className="toolbar season-tools">
              <Tabs
                label={tr('Stats view')}
                options={[
                  ['players', tr('Players')],
                  ['pairs', tr('Pairs')],
                  ['rivals', tr('Head-to-head')],
                  ['records', tr('Records')],
                ]}
                value={show}
                onChange={(t) => {
                  revealGrid.current = tab !== t && (t === 'pairs' || t === 'rivals')
                  go('stats/' + t)
                }}
              />
              <div className="button-row">
                {canPreview ? (
                  <button
                    type="button"
                    className="verified-filter"
                    aria-pressed={!preview}
                    onClick={() => toggle(!preview)}
                  >
                    <BadgeCheck size={16} />
                    {preview ? tr('Including reviews') : tr('Confirmed only')}
                  </button>
                ) : (
                  <span className="verified-filter">
                    <BadgeCheck size={16} />
                    {tr('Confirmed only')}
                  </span>
                )}
                <button
                  className="plain"
                  disabled={!games.length}
                  onClick={() =>
                    download(
                      exportCSV(g, games),
                      'padel-riot-' + chosen + (preview && canPreview ? '-preview' : '') + '.csv',
                      'text/csv',
                    )
                  }
                >
                  <Download />
                  {tr('Export CSV')}
                </button>
              </div>
            </div>
            {canPreview && preview && (
              <p className="hint season-note" role="status">
                {tr('{0} under review. Official standings and badges stay unchanged.', reviews)}
              </p>
            )}
            {show === 'rivals' && (
              <div className="season-mode">
                <Tabs
                  label={tr('Head-to-head')}
                  value={tab}
                  options={[
                    ['rivals', tr('Players')],
                    ['teams', tr('Teams')],
                  ]}
                  onChange={(t) => {
                    revealGrid.current = tab !== t && t === 'rivals'
                    go('stats/' + t)
                  }}
                />
              </div>
            )}
            {!games.length ? (
              <section className="card">
                <p>
                  {tr(
                    'No confirmed matches in this period yet. Try a longer period or play a match to get started.',
                  )}
                </p>
              </section>
            ) : tab === 'teams' ? (
              <TeamBattles games={games} />
            ) : tab === 'carry' ? (
              <CarryLeague games={games} members={members} />
            ) : tab === 'pairs' || tab === 'rivals' ? (
              <Compare key={tab} members={members} games={games} partners={tab === 'pairs'} />
            ) : tab === 'records' ? (
              <Records rows={rows} games={games} />
            ) : tab === 'picks' ? (
              <Picks games={games} members={members} />
            ) : (
              <ResultsGrid games={games} members={members} rows={rows} />
            )}
          </>
        ) : (
          <PlayerPage id={id} games={games} entry={record(games, id)} period={chosen} />
        )}
      </Page>
    </StatsScope.Provider>
  )
}
