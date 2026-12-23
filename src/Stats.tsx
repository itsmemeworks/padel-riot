import { highlights } from '../shared/highlights.js'
import { StatCard, StatsScope } from './StatCard'
import { frequencies, ledger, type Unit } from '../shared/season.js'
import { MemberSafety } from './Safety'
import { comparison, place } from '../shared/match-story.js'
import { AdminMark, PlayerLink, PlayerNames } from './PlayerLink'
import { locale, tr, phrase } from './language'
import { useEffect, useId, useRef, useMemo, useState, type ReactNode } from 'react'
import { cardInk, face, fit, png, portraits, type Face } from './cards'
import { ImageActions } from './ScoreCard'
import { CardStyle, useCardStyle } from './CardStyle'
import { useArt } from './useCardArt'
import {
  Play,
  Pause,
  X,
  ChevronLeft,
  RotateCcw,
  Activity,
  Award,
  ChartNoAxesColumn,
  ChevronRight,
  Download,
  HeartHandshake,
  Pin,
  PinOff,
  BadgeCheck,
  CalendarRange,
  Medal,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import {
  confirmed,
  upcoming,
  startLabel,
  localTime,
  name,
  names,
  player,
  pretty,
  type Game,
  type ID,
  type Player,
} from './display.js'
import {
  type Period,
  type Stats as Line,
  selectPeriod,
  leaderboard,
  record,
  outcome,
  percent,
  tips,
  carry,
  duos,
  targets,
} from '../shared/stats.js'
import { exportCSV } from '../shared/csv.js'
import { BadgeArt } from './Prizes'
import {
  PairHistory,
  Monthly,
  TeamBattles,
  PlayerBreakdown,
  DuoRuns,
  MatchRecords,
  CarryLeague,
} from './Season'
import { Replay } from './Replay'
import { RivalryGrid } from './Rivalries'
import { Page } from './Club'
import { Table, Result } from './Home'
import { IntroPhoto } from './Photo'
import { useClub } from './context'
import {
  useReducedMotion,
  Avatar,
  FormDots,
  Stack,
  Tabs,
  Select,
  Meter,
  Share,
  Burst,
  download,
  px,
  counted,
} from './ui.js'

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
          <>
            <strong className="pop">
              <PlayerLink id={top.id} size={34} faceOnly />
              {phrase('{0}W', top.streak)}
            </strong>
            <small>
              <PlayerLink id={top.id}>
                <span className="full-stat">{phrase('{0} on form', name(g, top.id))}</span>
                <span className="compact-stat">{tr('Streak')}</span>
              </PlayerLink>
            </small>
          </>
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
function Trend({ entry, profile = false }: { entry: Line; profile?: boolean }) {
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
    tr('{0} played · {1} won', count, wins)
  return (
    <div className="trend stack">
      <div className="flex">
        <b>{rate}%</b>
        <small>{phrase('Last {0} to {1}', count, date)}</small>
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
              {phrase('{0} played · {1} won', count, wins)}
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
            figure={'#' + r.rank}
            detail={
              tr('Best #{0} · Led after {1} of {2}', r.best, r.leads, i) +
              ' · ' +
              tr('Match {0} of {1}', i, games.length)
            }
          />
        )}
      />
    </section>
  )
}
function ResultsGrid({ games, members, rows }: { games: Game[]; members: Player[]; rows: Line[] }) {
  const { me } = useClub()
  const [selected, select] = useState(me),
    [units, set] = useState<Unit>('matches')
  const entry = record(games, selected)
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
          <Table rows={rows} />
          <StatCard
            subject={tr('Leaderboard')}
            ids={rows.filter((r) => r.total).map((r) => r.id)}
            scores={rows.filter((r) => r.total).map((r) => r.rate + '%')}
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
              options={members.map((p) => [p.id, p.name])}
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
function Compare({ members, games, partners }: { members: Player[]; games: Game[]; partners: boolean }) {
  const { g, me } = useClub()
  const [a, setA] = useState(me),
    [b, setB] = useState(members.find((p) => p.id !== me)?.id || '')
  const [mode, choose] = useState(partners ? 'partners' : 'foes')
  if (!b || members.length < 2) return <p>{tr('Invite a second player to compare.')}</p>
  const results = carry(games, a, b)
  const friends = mode === 'partners'
  const vs = record(games, a, b, 'against'),
    r = friends ? results.pair : vs
  const all = duos(members, games)
  const people = members.map((p) => [p.id, p.name] as const)
  return (
    <>
      <RivalryGrid
        inApp
        key={members.map((p) => p.id).join(',')}
        g={g}
        games={games}
        members={members}
        value={{ a, b, partners: friends }}
        select={(pair) => {
          setA(pair.a)
          setB(pair.b)
          choose(pair.partners ? 'partners' : 'foes')
        }}
      />
      <div className="split">
        <div className="stack">
          <section className="card stack">
            <h2>
              <Users />
              {phrase('{0} details', friends ? tr('Partnership') : tr('Head-to-head'))}
            </h2>
            <Tabs
              label={tr('Comparison')}
              value={mode}
              options={[
                ['foes', tr('Head-to-head')],
                ['partners', tr('As partners')],
              ]}
              onChange={choose}
            />
            <div className="versus">
              {[a, b].map((v, i) => (
                <div key={i}>
                  <PlayerLink id={v} size={65} faceOnly />
                  <Select
                    label={tr('Player {0}', i + 1)}
                    value={v}
                    options={people}
                    onChange={(id) => {
                      if (i) {
                        if (id === a) setA(b)
                        setB(id)
                      } else {
                        if (id === b) setB(a)
                        setA(id)
                      }
                    }}
                  />
                </div>
              ))}
              <span>{friends ? '&' : 'VS'}</span>
            </div>
            {r.total ? (
              <>
                <div className="metrics">
                  <div>
                    <strong>{r.wins}</strong>
                    <small>{friends ? tr('Won') : phrase('{0} wins', <PlayerLink id={a} />)}</small>
                  </div>
                  <div>
                    <strong>{r.losses}</strong>
                    <small>{friends ? tr('Lost') : phrase('{0} wins', <PlayerLink id={b} />)}</small>
                  </div>
                  <div>
                    <strong>{r.draws}</strong>
                    <small>{tr('Draws')}</small>
                  </div>
                  <div>
                    <strong>{r.total}</strong>
                    <small>{tr('Played')}</small>
                  </div>
                </div>
                <div className="side-by">
                  <b>{friends ? tr('Pair form') : phrase('{0}’s form', <PlayerLink id={a} />)}</b>
                  <FormDots values={r.form} />
                </div>
                <div className="side-by duo-streak">
                  <strong>
                    {tr('Streak')} · {r.streak ? Math.abs(r.streak) + tr(r.streak > 0 ? 'W' : 'L') : '–'}
                  </strong>
                  <small>{tr('Best {0}W · Worst {1}L', r.peak, r.worst)}</small>
                </div>
                <p>
                  {phrase(
                    'Sets {0}–{1} · Games {2}–{3}',
                    r.setsFor,
                    r.setsAgainst,
                    r.gamesFor,
                    r.gamesAgainst,
                  )}
                </p>
                <StatCard
                  ids={[a, b]}
                  subject={friends ? tr('Partnership') : tr('Head-to-head')}
                  duel={!friends}
                  figure={friends ? tr('{0}% together', r.rate) : r.wins + ' – ' + r.losses}
                  detail={
                    counted(r.total, 'match', 'matches') +
                    ' · ' +
                    tr(
                      'Sets {0}–{1} · Games {2}–{3}',
                      r.setsFor,
                      r.setsAgainst,
                      r.gamesFor,
                      r.gamesAgainst,
                    )
                  }
                  text={
                    g.name +
                    '\n' +
                    names(g, [a, b], friends ? ' & ' : ' ' + tr('vs') + ' ') +
                    '\n' +
                    (friends
                      ? tr('{0} in {1}', counted(r.wins, 'win'), counted(r.total, 'match', 'matches'))
                      : r.wins + '–' + r.losses + ' · ' + counted(r.draws, 'draw'))
                  }
                />
              </>
            ) : (
              <p>
                {phrase(
                  'No matches {0} in this period yet.',
                  tr(friends ? 'together' : 'against each other'),
                )}
              </p>
            )}
          </section>
          {friends && (
            <section className="card stack">
              <h2>
                <HeartHandshake />
                {tr('Who’s carrying who?')}
              </h2>
              {results.enough ? (
                <>
                  <div className="hint">
                    <Zap />
                    {results.carrier ? (
                      <span>
                        {phrase('{0} gets the bragging rights.', <PlayerLink id={results.carrier} />)}
                      </span>
                    ) : (
                      tr('Too close to call.')
                    )}
                  </div>
                  <p>
                    {phrase(
                      '{0}% together. Without this partnership, {1} wins {2}% and {3} wins {4}%.',
                      r.rate,
                      <PlayerLink id={a} />,
                      results.apartA.rate,
                      <PlayerLink id={b} />,
                      results.apartB.rate,
                    )}
                  </p>
                  <small>
                    {tr(
                      'We compare each player’s win rate with and without this pairing. A lift of at least 10 percentage points and a 10-point gap in lift earns the other partner the credit. Just for fun.',
                    )}
                  </small>
                </>
              ) : (
                <p>{tr('Play at least three together and three each with somebody else.')}</p>
              )}
            </section>
          )}
          {!!r.total && (
            <PairHistory
              key={a + '|' + b + '|' + friends}
              games={r.played}
              other={(friends ? vs : results.pair).played}
              a={a}
              b={b}
              friends={friends}
            />
          )}
        </div>
        <section className="card">
          <h2>
            <Medal />
            {tr('Top pairs')}
          </h2>
          <small className="help">{tr('Most wins together. Select any pair to compare.')}</small>
          {all.map((p) => (
            <div className="person-row touch linked-match pair-compare" key={p.id + p.partner}>
              <Stack profiles g={g} list={[p.id, p.partner]} size={30} />
              <b>
                <PlayerNames ids={[p.id, p.partner]} />
              </b>
              <button
                type="button"
                className="match-target"
                aria-label={
                  tr('Compare {0} and {1}', name(g, p.id), name(g, p.partner)) +
                  ' · ' +
                  p.wins +
                  '/' +
                  p.total +
                  ' · ' +
                  p.rate +
                  '%' +
                  (p.total < 5 ? ' ' + tr('Provisional') : '')
                }
                onClick={() => {
                  setA(p.id)
                  setB(p.partner)
                  choose('partners')
                  window.scrollTo(0, 0)
                }}
              >
                <span>
                  {p.wins}/{p.total} · {p.rate}%{p.total < 5 && <small>{tr('Provisional')}</small>}
                </span>
                <ChevronRight size={16} />
              </button>
            </div>
          ))}
        </section>
      </div>
      <DuoRuns games={games} members={members} />
    </>
  )
}
function Records({ rows, games }: { rows: Line[]; games: Game[] }) {
  const { g, go } = useClub()
  const keys = [
    'peak',
    'streak',
    'worst',
    'comebacks',
    'deciders',
    'clean',
    'tiebreaks',
    'bagels',
    'minutes',
  ] as const
  const titles = [
    tr('Longest winning run'),
    tr('Current winning run'),
    tr('Longest losing run'),
    tr('Comeback wins'),
    tr('Deciding sets won'),
    tr('Straight-set wins'),
    tr('Tie-breaks won'),
    tr('6–0 sets won'),
    tr('Minutes booked'),
  ]
  const all = frequencies(games),
    total = all.reduce((s, r) => s + r[1], 0)
  return (
    <div className="dashboard">
      <section className="card">
        <h2>
          <Medal />
          {tr('Squad records')}
        </h2>
        {keys.map((key, i) => {
          const best = Math.max(0, ...rows.map((r) => r[key]))
          const who = rows.filter((r) => r[key] === best).map((r) => r.id)
          return (
            <div key={key} className="record-line">
              <b>{titles[i]}</b>
              {best > 0 && <Stack profiles g={g} list={who} size={27} limit={4} />}
              <strong>{best}</strong>
            </div>
          )
        })}
      </section>
      <section className="card">
        <h2>
          <Activity />
          {tr('Streaks')}
        </h2>
        {rows
          .slice()
          .sort((a, b) => Math.abs(b.streak) - Math.abs(a.streak))
          .map((s) => (
            <button key={s.id} className="person-row touch" onClick={() => go('player/' + s.id)}>
              <Avatar p={player(g, s.id)} />
              <b>
                {name(g, s.id)}
                <AdminMark id={s.id} />
                <small>
                  {phrase('Best {0}W · Worst {1}L', s.peak, s.worst)} ·{' '}
                  {counted(s.total, 'match', 'matches')}
                </small>
              </b>
              <span className={'flag ' + (s.streak < 0 ? 'warn' : 'ok')}>
                {s.streak === 0
                  ? tr('Even')
                  : s.streak > 0
                    ? counted(s.streak, 'win')
                    : counted(-s.streak, 'loss', 'losses')}
              </span>
            </button>
          ))}
      </section>
      <section className="card span-all">
        <h2>
          <ChartNoAxesColumn />
          {tr('Set scores')}
        </h2>
        <small className="help">
          {phrase('{0}, excluding match tie-breaks.', counted(total, 'set'))}
        </small>
        {all.map(([label, n]) => (
          <div className="record-line" key={label}>
            <b>{label}</b>
            <Meter value={n / all[0][1]} />
            <strong>{n}</strong>
            <small>{Math.round((n / total) * 100)}%</small>
          </div>
        ))}
      </section>
      <MatchRecords games={games} />
    </div>
  )
}
function Picks({ members, games }: { members: Player[]; games: Game[] }) {
  const { g } = useClub(),
    [tab, change] = useState('all')
  const rows = tips(members, games, tab === 'bench')
  return (
    <section className="card stack narrow">
      <div className="card-head">
        <h2>
          <Zap />
          {tr('Prediction league')}
        </h2>
        <Tabs
          label={tr('Predictions')}
          value={tab}
          onChange={change}
          options={[
            ['all', tr('All')],
            ['bench', tr('Bench only')],
          ]}
        />
      </div>
      <p>
        {tr(
          'Three points for picking the winner, plus two for the exact set score. Bench only counts picks by players who took a turn out.',
        )}
      </p>
      <div>
        <div className="numbers-row legend">
          <span>{tr('Player')}</span>
          <span>{tr('Picks')}</span>
          <span>{tr('Right')}</span>
          <span>{tr('Exact')}</span>
          <span>{tr('Pts')}</span>
        </div>
        {rows.map((r) => (
          <div className="numbers-row" key={r.id}>
            <PlayerLink id={r.id} className="person" size={28} />
            <span>{r.total}</span>
            <span>{r.correct}</span>
            <span>{r.exact}</span>
            <b className="pop">{r.points}</b>
          </div>
        ))}
      </div>
      <StatCard
        subject={tab === 'bench' ? tr('From the bench') : tr('Prediction league')}
        ids={rows.filter((r) => r.total).map((r) => r.id)}
        scores={rows.filter((r) => r.total).map((r) => r.points + ' ' + tr('Pts'))}
        figure=""
        detail={tr('Prediction league') + ' · ' + counted(games.length, 'match', 'matches')}
        text={
          g.name +
          ' · ' +
          (tab === 'bench' ? tr('From the bench') : tr('Prediction league')) +
          '\n' +
          rows
            .filter((r) => r.total)
            .map((r) => tr('{0}. {1} · {2} pts', place(rows, r.id)!, name(g, r.id), r.points))
            .join('\n')
        }
      />
    </section>
  )
}
function PersonalResults({ matches }: { matches: Game[] }) {
  const [count, more] = useState(12)
  return (
    <>
      {matches
        .slice(-count)
        .reverse()
        .map((m) => (
          <Result m={m} key={m.id} />
        ))}
      {count < matches.length && (
        <button className="btn soft older-results" onClick={() => more((n) => n + 12)}>
          {phrase('Show older results · {0} left', matches.length - count)}
        </button>
      )}
    </>
  )
}
function PlayerPage({ id, entry: r, games }: { id: string; entry: Line; games: Game[] }) {
  const { g, now, go, admin, me, demo } = useClub()
  const person = player(g, id)
  const sample = comparison(r)
  const next = upcoming(g)
    .filter((m) => m.starts > now && m.answers[id] === true)
    .slice(0, 3)
  const goals = targets(g, id, now)
  return (
    <div className="split">
      <section className="card stack">
        <div className="player-title">
          <Avatar p={player(g, id)} size={76} />
          <div>
            <h2>
              {name(g, id)}
              <AdminMark id={id} />
            </h2>
            <p>
              {id === g.owner
                ? tr('Squad admin') + (person?.alias ? ' · ' + person.alias : '')
                : person?.alias || tr('Squad member')}
            </p>
          </div>
        </div>
        {person && <MemberSafety person={person} />}
        {person &&
          admin &&
          me !== id &&
          !demo &&
          !person.retired &&
          !person.chosePhoto &&
          !person.photo &&
          g.settings.photos && (
            <details className="starter">
              <summary>{tr('Starter photo')}</summary>
              <IntroPhoto p={person} />
            </details>
          )}
        {me === id && (
          <button className="plain" onClick={() => go('settings')}>
            {tr('Edit profile')}
          </button>
        )}
        <div className="metrics">
          {[
            [r.total, tr('Played')],
            [r.wins, tr('Won')],
            [r.losses, tr('Lost')],
            [r.rate + '%', tr('Win rate')],
          ].map(([v, k]) => (
            <div key={k}>
              <strong>{v}</strong>
              <small>{k}</small>
            </div>
          ))}
        </div>
        {sample.provisional && <small>{tr('Provisional · Fewer than 5 matches')}</small>}
        {r.total > 10 && (
          <div className="rate-duel">
            <div>
              <span>{tr('Last 10')}</span>
              <Meter value={sample.recent / 100} />
              <b>{sample.recent}%</b>
            </div>
            <div>
              <span>{counted(r.total, 'match', 'matches')}</span>
              <Meter value={r.rate / 100} />
              <b>{r.rate}%</b>
            </div>
          </div>
        )}
        <div className="side-by">
          <b>{tr('Recent form')}</b>
          <FormDots values={r.form} />
        </div>
        <div className="side-by">
          <b>{tr('Sets')}</b>
          <span>
            {r.setsFor}–{r.setsAgainst}
          </span>
        </div>
        <div className="side-by">
          <b>{tr('Games')}</b>
          <span>
            {r.gamesFor}–{r.gamesAgainst}
          </span>
        </div>
        <div className="side-by">
          <b>{tr('Best streak')}</b>
          <span>{counted(r.peak, 'win')}</span>
        </div>
        <div className="side-by">
          <b>{tr('Comebacks')}</b>
          <span>{r.comebacks}</span>
        </div>
        <div className="side-by">
          <b>{tr('Hours booked')}</b>
          <span>{(Math.round(r.minutes / 6) / 10).toLocaleString(locale())}</span>
        </div>
        <button className="btn soft" onClick={() => go('achievements/' + id)}>
          <Award />
          {phrase('{0} / {1} badges', goals.filter((t) => t.earned).length, goals.length)}
        </button>
        <StatCard
          ids={[id]}
          subject={tr('Player stats')}
          figure={tr('{0}% win rate', r.rate)}
          detail={
            counted(r.total, 'match', 'matches') + ' · ' + tr('Best {0}W · Worst {1}L', r.peak, r.worst)
          }
          text={tr(
            '{0}\n{1} · {2} from {3}\n{4}% win rate · Best streak of {5}',
            g.name,
            name(g, id),
            counted(r.wins, 'win'),
            counted(r.total, 'match', 'matches'),
            r.rate,
            counted(r.peak, 'win'),
          )}
        />
        {r.total > 1 && (
          <div className="profile-trend">
            <h2>{tr('Win rate')}</h2>
            <Trend key={id} entry={r} profile />
          </div>
        )}
      </section>
      <section className="card">
        {!!next.length && (
          <div className="profile-upcoming">
            <h2>{tr('Next match')}</h2>
            {next.map((m) => (
              <button className="touch" key={m.id} onClick={() => go('match/' + m.id)}>
                <div>
                  <b>
                    {pretty(m.day)} · {startLabel(m)}
                  </b>
                  <small>{m.venue}</small>
                </div>
                <span className="flag">
                  {m.slots.includes(id)
                    ? tr('Playing')
                    : m.waiting.includes(id)
                      ? tr('Reserve {0}', m.waiting.indexOf(id) + 1)
                      : tr('Available')}
                </span>
              </button>
            ))}
          </div>
        )}
        {games.length > 0 && <PlayerBreakdown games={games} who={id} />}
        <h2>{tr('Results')}</h2>
        {r.total ? (
          <PersonalResults key={id + '-' + r.total} matches={r.played} />
        ) : (
          <p>{tr('No matches in this period.')}</p>
        )}
      </section>
    </div>
  )
}
export function Stats({ tab = 'players', id }: { tab?: string; id?: string }) {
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
          <PlayerPage id={id} games={games} entry={record(games, id)} />
        )}
      </Page>
    </StatsScope.Provider>
  )
}
export function Achievements({ id, badge }: { id: string; badge?: string }) {
  const { g, me, go, now, move, busy } = useClub()
  const who = player(g, id) ? id : me
  const key = 'badges:' + g.id + ':' + who
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem(key) || 'all'
    } catch {
      return 'all'
    }
  })
  const set = (v: string) => {
    setTab(v)
    try {
      sessionStorage.setItem(key, v)
    } catch {}
  }
  const goals = targets(g, who, now),
    earned = goals.filter((t) => t.earned).length
  const [category, filter] = useState(() => {
    try {
      return sessionStorage.getItem(key + ':category') || ''
    } catch {
      return ''
    }
  })
  const display = goals
    .map((item, i) => ({ ...item, i }))
    .filter(
      (t) =>
        (!category || t.family === category) &&
        (tab === 'all' || (tab === 'earned' ? t.earned : !t.earned)),
    )
    .sort((a, b) =>
      tab === 'earned'
        ? (b.day ?? '').localeCompare(a.day ?? '')
        : Number(a.earned) - Number(b.earned) ||
          Number(b.key === player(g, who)?.pin) - Number(a.key === player(g, who)?.pin),
    )
  const item = goals[Number(badge)]
  if (item) {
    const pinned = player(g, who)?.pin === item.key
    const holders = g.players.filter((p) => targets(g, p.id, now)[Number(badge)].earned).map((p) => p.id)
    return (
      <Page title={tr('Badge details')}>
        <section className="card stack narrow">
          <div className="badge-hero">
            <div className={'badge-emblem ' + (item.earned ? 'earned' : '')}>
              <BadgeArt index={item.art} />
            </div>
            <h2>{tr(item.title)}</h2>
            <p>{tr(item.desc, item.target)}</p>
            {item.earned && <Burst />}
          </div>
          <div className="side-by">
            <b>
              <PlayerLink id={who} />
            </b>
            <span>
              {Math.min(item.count, item.target)} / {item.target}
            </span>
          </div>
          <Meter value={item.fraction} />
          {!item.earned && who === me && (
            <button
              className="btn primary"
              disabled={busy}
              onClick={() =>
                move(
                  { type: 'pinBadge', key: pinned ? '' : item.key },
                  pinned ? tr('Unpinned') : tr('Pinned'),
                )
              }
            >
              {pinned ? <PinOff /> : <Pin />}
              {pinned ? tr('Unpin') : tr('Pin to Home')}
            </button>
          )}
          {item.game && (
            <button type="button" className="btn soft" onClick={() => go('match/' + item.game)}>
              <Medal />
              {tr('Earned')} · {pretty(item.day!)}
              <ChevronRight />
            </button>
          )}
          {item.partner && (
            <div className="side-by">
              <small>{tr('Best so far')}</small>
              <PlayerLink id={item.partner} size={28} />
            </div>
          )}
          {!!item.remaining?.length && (
            <div className="side-by">
              <small>{tr('Still to go')}</small>
              <Stack profiles g={g} list={item.remaining} />
            </div>
          )}
          {item.best > item.count && !item.earned && (
            <p>
              {tr('Best so far')} · {item.best}
            </p>
          )}
          <div className="side-by">
            <b>{holders.length ? tr('Earned by') : tr('No one’s earned this yet.')}</b>
            <Stack profiles g={g} list={holders} />
          </div>
          {item.earned && (
            <StatCard
              ids={[who]}
              subject={tr('Achievements')}
              figure={tr(item.title)}
              detail={tr(item.desc, item.target)}
              text={tr(
                '{0} · {1} earned {2}! {3}',
                g.name,
                name(g, who),
                tr(item.title),
                tr(item.desc, item.target),
              )}
            />
          )}
        </section>
      </Page>
    )
  }
  return (
    <Page
      title={tr('Achievements')}
      subtitle={phrase('{0} · All confirmed matches', <PlayerLink id={who} />)}
      action={
        <span className="flag">
          {earned} / {goals.length}
        </span>
      }
    >
      <div className="badge-people">
        {g.players
          .filter((p) => !p.retired)
          .map((p) => (
            <button
              type="button"
              key={p.id}
              aria-pressed={who === p.id}
              onClick={() => go('achievements/' + p.id)}
            >
              <Avatar p={p} size={36} />
              <span>{p.name}</span>
            </button>
          ))}
      </div>
      <div className="toolbar">
        <Tabs
          label={tr('Show badges')}
          options={[
            ['all', tr('All')],
            ['chasing', tr('Chasing')],
            ['earned', tr('Earned')],
          ]}
          value={tab}
          onChange={set}
        />
        <Select
          label={tr('Category')}
          value={category}
          options={[
            ['', tr('All categories')],
            ...[...new Set(goals.map((b) => b.family))].map((s) => [s, tr(s)] as const),
          ]}
          onChange={(v) => {
            filter(v)
            try {
              sessionStorage.setItem(key + ':category', v)
            } catch {}
          }}
        />
      </div>
      <div className="badge-grid">
        {display.map((t) => {
          return (
            <button
              key={t.i}
              onClick={() => go('achievements/' + who + '/' + t.i)}
              className="card badge-box touch"
            >
              <div className={'badge-emblem ' + (t.earned ? 'earned' : '')}>
                <BadgeArt index={t.art} />
              </div>
              <div>
                <b>
                  {!t.earned && player(g, who)?.pin === t.key && (
                    <Pin size={16} aria-label={tr('Pinned')} />
                  )}{' '}
                  {tr(t.title)}
                </b>
                <p>{tr(t.desc, t.target)}</p>
                <div className="flex">
                  <Meter value={t.fraction} />
                  <small>{t.earned ? tr('Earned') : t.count + ' / ' + t.target}</small>
                </div>
              </div>
            </button>
          )
        })}
        {!display.length && <p>{tr('No badges in this view yet.')}</p>}
      </div>
    </Page>
  )
}
type Highlight = {
  displayNote?: () => ReactNode
  masked?: (who: (id: ID) => string) => string
  label: string
  figure: string
  note: string
  people: ID[]
  color: string
}
async function cardImage(
  slide: Highlight,
  subtitle: string,
  squad: string,
  faces: Face[],
  line: string,
  bright: string,
) {
  const draw = await portraits(faces)
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1600
  const pen = c.getContext('2d')!
  pen.fillStyle = slide.color
  pen.fillRect(0, 0, 1080, 1600)
  pen.strokeStyle = '#ffffff24'
  pen.lineWidth = 5
  for (let i = 0; i < 9; i++) {
    pen.beginPath()
    pen.arc(800, 800, 235 + i * 110, 0, Math.PI * 2)
    pen.stroke()
  }
  pen.fillStyle = '#ffffff'
  pen.textAlign = 'center'
  function label(s: string, y: number, size: number, font = 'DM', bold = true) {
    const fitted = (px: number) => {
      pen.font = (bold ? '700 ' : '400 ') + px + 'px ' + font
      return pen.measureText(s).width
    }
    while (fitted(size) > 950 && size > 21) size -= 2
    pen.fillText(s, 540, y)
  }
  label('PADEL RIOT', 172, 90, 'Anton', false)
  label(subtitle, 267, 48)
  pen.fillStyle = bright
  const xgap = Math.min(190, 860 / Math.max(1, draw.length - 1))
  const size = Math.min(75, xgap * 0.42)
  draw.forEach((portrait, j) => portrait(pen, 540 + (j - (draw.length - 1) / 2) * xgap, 420, size))
  const names =
    faces.map((f) => f.name).join(' · ') +
    (slide.people.length > draw.length ? '  +' + (slide.people.length - draw.length) : '')
  fit(pen, names, 540, 554, 42, 940, '#ffffff', 'center')
  pen.textBaseline = 'alphabetic'
  pen.fillStyle = bright
  label(slide.label.toUpperCase(), 703, 74, 'Anton', false)
  pen.fillStyle = '#fff'
  label(slide.figure.toUpperCase(), 1080, 330, 'Anton', false)
  label(slide.note, 1220, 62)
  if (line) {
    pen.fillStyle = bright
    label(line, 1336, 51)
    pen.fillStyle = '#fff'
  }
  label(squad, 1450, 55)
  label(tr('WRAPPED'), 1520, 36)
  return png(c, 'Padel-Riot-Wrapped')
}
function RecapShow({
  slides,
  sub,
  page,
  pick,
  close,
  anonymous,
  alias,
}: {
  slides: Highlight[]
  sub: string
  page: number
  pick: (n: number) => void
  close: () => void
  anonymous: boolean
  alias: (id: ID) => string
}) {
  const { g, quiet } = useClub()
  const system = useReducedMotion()
  const reduced = system || quiet
  const dialog = useRef<HTMLDialogElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const elapsed = useRef(0)
  const [playing, play] = useState(!reduced)
  const [ended, finish] = useState(false)
  const [hidden, hide] = useState(document.hidden)
  const [round, restart] = useState(0)
  const advance = useRef(pick)
  advance.current = pick
  const slide = slides[page]
  const steps = slides.length
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector<HTMLElement>('.cinema-frame')?.focus({ preventScroll: true })
    const changed = () => hide(document.hidden)
    document.addEventListener('visibilitychange', changed)
    return () => {
      document.removeEventListener('visibilitychange', changed)
      el.close()
    }
  }, [])
  useEffect(() => {
    if (reduced) play(false)
  }, [reduced])
  useEffect(() => {
    elapsed.current = 0
    if (fill.current) fill.current.style.transform = 'scaleX(0)'
    dialog.current?.querySelector('.cinema-centre')?.scrollTo(0, 0)
  }, [page, round])
  useEffect(() => {
    if (!playing || hidden) return
    let last = performance.now(),
      frame = 0
    function tick(now: number) {
      elapsed.current += Math.max(0, Math.min(125, now - last))
      last = now
      const pct = Math.min(1, elapsed.current / 6000)
      if (fill.current) fill.current.style.transform = 'scaleX(' + pct + ')'
      if (pct < 1) frame = requestAnimationFrame(tick)
      else if (page + 1 < steps) advance.current(page + 1)
      else {
        finish(true)
        play(false)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, hidden, steps, page, round])
  const move = (next: number) => {
    if (next < 0 || next >= steps) return
    if (ended) play(false)
    finish(false)
    pick(next)
  }
  const toggle = () => {
    if (ended) {
      move(0)
      restart((k) => k + 1)
      play(true)
    } else play((p) => !p)
  }
  const controls = ended ? tr('Replay') : playing ? tr('Pause') : tr('Play')
  return (
    <dialog
      className={'wrap-cinema' + (reduced ? ' still' : '')}
      ref={dialog}
      aria-label={tr('Play Wrapped')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault()
          move(page + (e.key === 'ArrowRight' ? 1 : -1))
        }
      }}
      style={{ backgroundColor: slide.color }}
    >
      <svg
        viewBox="0 0 400 780"
        preserveAspectRatio="xMidYMid slice"
        className="cinema-orbits"
        aria-hidden="true"
      >
        {Array.from({ length: 10 }, (_, idx) => (
          <circle key={idx} cx="288" cy="335" r={72 + idx * 50} />
        ))}
      </svg>
      <div className="cinema-frame" tabIndex={-1}>
        <div className="cinema-bars" aria-hidden="true">
          {slides.map((_, j) => (
            <i key={j} className={j < page ? 'was' : ''}>
              {page === j && <span ref={fill} />}
            </i>
          ))}
        </div>
        <div className="cinema-top">
          <div>
            <b>PADEL RIOT</b>
            <span>{tr('WRAPPED')}</span>
          </div>
          <button type="button" onClick={close} aria-label={tr('Close')}>
            <X />
          </button>
        </div>
        <div className="cinema-centre" aria-live={playing ? 'off' : 'polite'}>
          <article key={page + '-' + round}>
            <small>{sub}</small>
            <h2>{slide.label}</h2>
            <strong>{slide.figure}</strong>
            {anonymous ? (
              <div className="anonymous-faces">
                {slide.people.slice(0, 4).map((id) => (
                  <i key={id}>{alias(id).match(/\d+/)?.[0]}</i>
                ))}
              </div>
            ) : (
              <Stack profiles g={g} list={slide.people} limit={4} size={60} />
            )}
            <div className="cinema-note">
              {anonymous ? (slide.masked?.(alias) ?? slide.note) : (slide.displayNote?.() ?? slide.note)}
            </div>
          </article>
        </div>
        <div className="cinema-controls">
          <button
            type="button"
            aria-label={tr('Previous')}
            disabled={!page}
            onClick={() => move(page - 1)}
          >
            <ChevronLeft />
          </button>
          <button type="button" aria-label={controls} className="cinema-play" onClick={toggle}>
            {ended ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          </button>
          <button
            type="button"
            aria-label={tr('Next')}
            disabled={page === steps - 1}
            onClick={() => move(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <small>
          {anonymous ? tr('Wrapped') : g.name} · {page + 1} / {steps}
        </small>
      </div>
    </dialog>
  )
}
export function Wrapped() {
  const { me, g, now, games } = useClub()
  const [show, screen] = useState(false)
  const style = useCardStyle()
  const { personal, night, caption } = style
  const [scope, setScope] = useState('group'),
    [frequency, change] = useState('month'),
    [n, set] = useState(0),
    [period, choose] = useState('')
  const intervals = Array.from(
    new Set(
      [localTime(now, g.settings.timeZone).day, ...games.map((m) => m.day)].map((day) =>
        day.slice(0, frequency === 'month' ? 7 : 4),
      ),
    ),
  )
  const key = intervals.includes(period)
    ? period
    : intervals.find((v) =>
        games.some((m) => m.day.startsWith(v) && (scope === 'group' || m.slots.includes(me))),
      ) || intervals[0]
  const reel = useMemo(
    () => highlights(g, key, scope === 'group' ? undefined : me, now),
    [g, key, scope, me, now],
  )
  const sub =
    key.length === 4
      ? key
      : new Date(key + '-01T12:00Z').toLocaleDateString(locale(), {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        })
  const slides: Highlight[] = reel.map((frame) => {
    const people = frame.people
    const caption = frame.awards?.map((b) => tr(b)).join(' · ') ?? tr(frame.note, ...frame.values)
    const named = people.length <= 2
    const note = (who: (id: ID) => string) =>
      [named ? people.map(who).join(' & ') : '', caption].filter(Boolean).join(' · ')
    return {
      label: tr(frame.title),
      figure: frame.figure,
      people,
      note: caption,
      masked: note,
      displayNote: () => (
        <>
          {named && (
            <>
              <PlayerNames ids={people} /> ·{' '}
            </>
          )}
          {caption}
        </>
      ),
      color: '#' + frame.color.toString(16).padStart(6, '0'),
    }
  })
  const i = n % Math.max(1, slides.length),
    slide = slides[i] ?? ({ label: '', figure: '', note: '', people: [], color: '' } as Highlight)
  const order = Array.from(new Set(slides.flatMap((s) => s.people)))
  const number = (id: ID) => order.indexOf(id) + 1
  const alias = (id: ID) => tr('Player {0}', number(id))
  const safe = (s: Highlight) => s.masked?.(personal ? (id) => name(g, id) : alias) ?? s.note
  const squad = personal ? g.name : 'Padel Riot'
  const faces = slide.people
    .slice(0, 6)
    .map((id) => (personal ? face(player(g, id)) : { name: alias(id), number: number(id) }))
  const { deep, bright } = cardInk(g.style?.palette, night)
  const card = night || (g.style && g.style.palette !== 'riot') ? { ...slide, color: deep } : slide
  const art = useArt(
    slides.length ? JSON.stringify([locale(), card, sub, squad, faces, personal, caption, bright]) : '',
    () => cardImage(card, sub, squad, faces, caption, bright),
  )
  return (
    <Page title={tr('Wrapped')}>
      <div className="wrapped-layout">
        <div className="card stack">
          <h2>{tr('Choose your highlights')}</h2>
          <Tabs
            label={tr('Highlights for')}
            value={scope}
            options={[
              ['group', tr('Squad')],
              ['me', tr('Just me')],
            ]}
            onChange={(v) => {
              setScope(v)
              set(0)
            }}
          />
          <Tabs
            label={tr('Wrapped period')}
            value={frequency}
            options={[
              ['month', tr('Monthly')],
              ['year', tr('Yearly')],
            ]}
            onChange={(v) => {
              change(v)
              choose('')
              set(0)
            }}
          />
          <Select
            label={tr('Month or year')}
            value={key}
            onChange={(v) => {
              choose(v)
              set(0)
            }}
            options={intervals.map((t) => [
              t,
              t.length === 4
                ? t
                : new Date(t + '-01T12:00Z').toLocaleDateString(locale(), {
                    timeZone: 'UTC',
                    month: 'long',
                    year: 'numeric',
                  }),
            ])}
          />
          {!!slides.length && (
            <>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  set(0)
                  screen(true)
                }}
              >
                <Play size={18} />
                {tr('Play Wrapped')}
              </button>
              <CardStyle style={style} />
              <div className="wrapped-list">
                {slides.map((s, k) => (
                  <button className="side-by" aria-pressed={i === k} key={k} onClick={() => set(k)}>
                    <b>{s.label}</b>
                    <span>{s.figure}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {!slides.length ? (
          <p>{tr('No confirmed matches for this period.')}</p>
        ) : (
          <div className="wrapped-stage">
            <div className="wrapped-picker">
              <Select
                label={tr('Choose your highlights')}
                value={String(i)}
                options={slides.map((s, k) => [String(k), s.label + ' · ' + s.figure])}
                onChange={(v) => set(Number(v))}
              />
            </div>
            {show && (
              <RecapShow
                slides={slides}
                sub={sub}
                page={i}
                pick={set}
                close={() => screen(false)}
                anonymous={!personal}
                alias={alias}
              />
            )}

            <article
              key={i + key}
              className="story-sheet"
              style={{ backgroundColor: card.color }}
              aria-live="polite"
            >
              <div className="progress-pips">
                {slides.map((_, k) => (
                  <i className={i >= k ? 'filled' : ''} key={k} />
                ))}
              </div>
              <small>{phrase('PADEL RIOT · {0}', sub.toUpperCase())}</small>
              {personal ? (
                <Stack profiles g={g} list={slide.people} size={61} limit={4} />
              ) : (
                <div className="anonymous-faces">
                  {slide.people.slice(0, 4).map((id) => (
                    <i key={id}>{number(id)}</i>
                  ))}
                </div>
              )}
              <b>{slide.label}</b>
              <strong>{slide.figure}</strong>
              <span>{personal && slide.displayNote ? slide.displayNote() : safe(slide)}</span>
              {caption && <small style={{ color: bright }}>{caption}</small>}
              <small>{phrase('{0} · WRAPPED', squad)}</small>
            </article>
            <div className="side-by">
              <button
                className="btn soft compact"
                onClick={() => set((i + slides.length - 1) % slides.length)}
              >
                {tr('Previous')}
              </button>
              <small>
                {i + 1} / {slides.length}
              </small>
              <button className="btn soft compact" onClick={() => set((i + 1) % slides.length)}>
                {tr('Next')}
              </button>
            </div>
            <div className="button-row wrapped-sharing">
              <Share
                key={String(personal) + caption}
                credit
                label={tr('Share recap')}
                text={
                  squad +
                  ' · ' +
                  sub +
                  '\n' +
                  [...slides.map((s) => s.label + ' · ' + s.figure + ' · ' + safe(s)), caption]
                    .filter(Boolean)
                    .join('\n')
                }
              />
              <ImageActions compact art={art} filename={'Wrapped-' + key + '-' + (i + 1) + '.png'} />
            </div>
          </div>
        )}
      </div>
    </Page>
  )
}
