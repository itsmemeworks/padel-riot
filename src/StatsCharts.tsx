import { playedAndWon } from './quantities'
import { StatCard } from './StatCard'
import { ledger, type Unit } from '../shared/season.js'
import { PlayerLink } from './PlayerLink'
import { tr, phrase } from './language'
import { useId, useRef, useMemo, useState } from 'react'
import { ChartNoAxesColumn, ChevronRight, Trophy } from 'lucide-react'
import { name, pretty, type Game, type Player } from './display.js'
import { type Stats as Line, leagueTable, record, outcome, percent } from '../shared/stats.js'
import { Monthly } from './Season'
import { Replay } from './Replay'
import { Table, Result } from './Home'
import { useClub } from './context'
import { Tabs, Select, px, counted } from './ui.js'

export function Trend({ entry, profile = false }: { entry: Line; profile?: boolean }) {
  const shade = useId().replaceAll(':', '')
  const { g, go } = useClub(),
    played = entry.played
  const series = useMemo(() => {
    let wins = 0
    return played.map((m, i) => {
      wins += Number(outcome(m, entry.id) === 'W')
      if (i >= 10) wins -= Number(outcome(played[i - 10], entry.id) === 'W')
      const count = Math.min(i + 1, 10)
      return { rate: percent(wins, count), count, wins }
    })
  }, [played, entry.id])
  const [hover, setHover] = useState<number>()
  const [cursor, pick] = useState<string>()
  const score = useRef<HTMLDivElement>(null)
  const revealScore = () => {
    // Keep the chart still while a finger is on the slider or a mouse is only hovering.
    requestAnimationFrame(() =>
      score.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }),
    )
  }
  const current = cursor ? played.findIndex((game) => game.id === cursor) : -1
  const end = played.length - 1
  const position = Math.min(end, hover ?? (current < 0 ? end : current))
  if (!played.length) return <p>{tr('No results yet for this player.')}</p>
  const point = (i: number) => [
    6 + 388 * (played.length === 1 ? 1 : i / (played.length - 1)),
    128 - 1.18 * series[i].rate,
  ]
  const pts = series.map((_, i) => point(i).join(',')).join(' ')
  const [x, y] = point(position)
  const { rate, count, wins } = series[position]
  const date = pretty(played[position].day)
  const toIndex = (x: number, box: DOMRect) =>
    Math.min(end, Math.max(0, Math.round(((((x - box.left) / box.width) * 400 - 6) * end) / 388)))
  const description =
    tr('Match {0} of {1}', position + 1, played.length) +
    ' · ' +
    date +
    ' · ' +
    rate +
    '% · ' +
    playedAndWon(count, wins)
  return (
    <div className="trend stack">
      <div className="flex">
        <b>{rate}%</b>
        <small>
          {count === 1 ? tr('Last match') + ' · ' + date : phrase('Last {0} to {1}', count, date)}
        </small>
      </div>
      <div className="trend-chart">
        <div className="trend-axis" aria-hidden="true">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>
        <div className="trend-plot">
          <svg
            viewBox="0 0 400 140"
            role="img"
            aria-label={tr('Rolling win percentage') + ' · ' + description}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse')
                setHover(toIndex(e.clientX, e.currentTarget.getBoundingClientRect()))
            }}
            onPointerLeave={() => setHover(undefined)}
            onClick={(e) => {
              pick(played[toIndex(e.clientX, e.currentTarget.getBoundingClientRect())].id)
              revealScore()
            }}
          >
            <defs>
              <linearGradient id={shade} x2="0" y2="1">
                <stop stopColor="var(--pop)" stopOpacity=".36" />
                <stop offset="1" stopColor="var(--pop)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[10, 69, 128].map((y) => (
              <path
                key={y}
                d={'M5 ' + y + ' H395'}
                stroke="var(--edge)"
                strokeWidth="1"
                strokeDasharray="4 5"
              />
            ))}
            <polygon points={'6,130 ' + pts + ' 394,130'} fill={`url(#${shade})`} />
            <polyline
              points={pts}
              strokeWidth="3.6"
              strokeLinejoin="round"
              strokeLinecap="round"
              stroke="var(--pop)"
              fill="none"
            />
            <path d={'M' + x + ' 5V130'} stroke="var(--pop)" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx={x} cy={y} r="5" fill="var(--pop)" />
          </svg>
          {hover !== undefined && (
            <span
              role="tooltip"
              className="trend-detail"
              style={{
                left: x / 4 + '%',
                transform: 'translateX(-' + x / 4 + '%)',
                [rate > 50 ? 'bottom' : 'top']: '2px',
              }}
            >
              <b>
                {date} · {rate}%
              </b>
              {playedAndWon(count, wins)}
            </span>
          )}
        </div>
      </div>
      {end > 0 && (
        <div className="trend-control">
          <input
            type="range"
            aria-label={tr('Rolling win percentage')}
            aria-valuetext={description}
            min="0"
            max={end}
            value={position}
            onPointerUp={revealScore}
            onKeyUp={(e) => {
              if (
                [
                  'ArrowRight',
                  'ArrowLeft',
                  'ArrowUp',
                  'ArrowDown',
                  'Home',
                  'End',
                  'PageUp',
                  'PageDown',
                ].includes(e.key)
              )
                revealScore()
            }}
            onChange={(e) => {
              setHover(undefined)
              pick(played[e.currentTarget.valueAsNumber].id)
            }}
          />
          <div className="side-by">
            <small>{pretty(played[0].day)}</small>
            <small>{pretty(played[end].day)}</small>
          </div>
        </div>
      )}
      {current >= 0 && (
        <div className="trend-result" ref={score}>
          <Result m={played[position]} />
        </div>
      )}
      {!profile && (
        <button className="btn soft" onClick={() => go('player/' + entry.id)}>
          {phrase('Explore {0}’s stats', name(g, entry.id))}
        </button>
      )}
    </div>
  )
}
function RankHistory({ games, members }: { games: Game[]; members: Player[] }) {
  const { g, go, me } = useClub()
  return (
    <section aria-label={tr('Ranking replay')}>
      <Replay
        g={g}
        members={members}
        games={games}
        focus={me}
        profile={({ id }) => (
          <button type="button" className="btn compact" onClick={() => go('player/' + id)}>
            {tr('Full player stats')}
            <ChevronRight />
          </button>
        )}
        result={(m) => <Result m={m} />}
        share={(r, i) => (
          <StatCard
            ids={[r.id]}
            subject={tr('Ranking history')}
            figure={r.rank ? '#' + r.rank : tr('Early days')}
            detail={
              (r.best ? tr('Best #{0} · Led after {1} of {2}', r.best, r.leads, i) + ' · ' : '') +
              tr('Match {0} of {1}', i, games.length)
            }
          />
        )}
      />
    </section>
  )
}
export function ResultsGrid({
  games,
  members,
  rows,
}: {
  games: Game[]
  members: Player[]
  rows: Line[]
}) {
  const { me } = useClub()
  const [selected, select] = useState(me),
    [units, set] = useState<Unit>('matches')
  const entry = record(games, selected)
  const { ordered, places } = leagueTable(members)(rows)
  const entrants = ordered.filter((r) => r.total)
  const totals = rows.map((r) => ledger(r, units)).sort((a, b) => b.won - a.won)
  return (
    <>
      <div className="dashboard">
        <section className="card">
          <div className="card-head">
            <h2>
              <Trophy />
              {tr('Leaderboard')}
            </h2>
          </div>
          <Table rows={ordered} />
          <StatCard
            subject={tr('Leaderboard')}
            ids={entrants.map((r) => r.id)}
            places={entrants.map((r) => places.get(r.id))}
            scores={entrants.map((r) => r.rate + '%')}
            figure=""
            detail={tr('Win rate') + ' · ' + counted(games.length, 'match', 'matches')}
          />
          <small className="help">
            {tr('Ranked by win rate, then wins, set difference and game difference.')}
          </small>
        </section>
        <section className="card">
          <div className="card-head">
            <h2>
              <ChartNoAxesColumn />
              {tr('Win rate')}
            </h2>
            <Select
              label={tr('Trend player')}
              value={selected}
              onChange={select}
              options={members.map((p) => [p.id, p.courtName ?? p.name])}
            />
          </div>
          <Trend entry={entry} key={entry.id} />
        </section>
        <div className="span-all">
          <RankHistory key={games.length} games={games} members={members} />
        </div>
        <section className="card span-all">
          <div className="card-head totals-head">
            <h2>{tr('Overall scores')}</h2>
            <Tabs
              label={tr('Scoring unit')}
              value={units}
              onChange={set}
              options={[
                ['matches', tr('Matches')],
                ['sets', tr('Sets')],
                ['games', tr('Games')],
              ]}
            />
          </div>
          <div className="numbers-row overall legend">
            <span>{tr('Player')}</span>
            <b>{tr('Played')}</b>
            <b>{tr('Won')}</b>
            <b>{tr('Lost')}</b>
            <b>±</b>
            <b>%</b>
          </div>
          {totals.map((t) => (
            <div key={t.id} className="numbers-row overall">
              <PlayerLink id={t.id} className="person" size={29} showForm />
              <b>{t.total}</b>
              <b>{t.won}</b>
              <b>{t.lost}</b>
              <b>{px(t.diff)}</b>
              <b>{t.total ? t.rate + '%' : '–'}</b>
            </div>
          ))}
          {units === 'games' && <small>{tr('Match tie-break points are excluded.')}</small>}
        </section>
        <Monthly games={games} members={members} />
      </div>
    </>
  )
}
