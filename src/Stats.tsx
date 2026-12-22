import { MemberSafety } from './Safety'
import { comparison, place } from '../shared/match-story.js'
import { AdminMark, PlayerLink, PlayerNames } from './PlayerLink'
import { locale, tr, phrase } from './language'
import { useMemo, useState, type ReactNode } from 'react'
import { face, fit, png, portraits, type Face } from './cards'
import { ImageActions } from './ScoreCard'
import { useArt } from './useCardArt'
import {
  Activity,
  Award,
  ChartNoAxesColumn,
  ChevronRight,
  Download,
  Flame,
  HeartHandshake,
  Medal,
  Star,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import {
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
  recap,
} from '../shared/stats.js'
import { exportCSV } from '../shared/csv.js'
import { MedalArt } from './Prizes'
import { Replay } from './Replay'
import { RivalryGrid } from './Rivalries'
import { Page } from './Club'
import { Table, Result } from './Home'
import { IntroPhoto } from './Photo'
import { useClub } from './context'
import {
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
        <small>{tr('Hours booked')}</small>
      </div>
      <div>
        {top?.streak > 0 ? (
          <>
            <strong className="pop">
              <PlayerLink id={top.id} size={34} faceOnly />
              {phrase('{0}W', top.streak)}
            </strong>
            <small>
              <PlayerLink id={top.id}>{phrase('{0} on form', name(g, top.id))}</PlayerLink>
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
function Trend({ entry }: { entry: Line }) {
  const { g, go } = useClub(),
    played = entry.played
  const series = useMemo(() => {
    let wins = 0
    return played.map((m, i) => {
      wins += Number(outcome(m, entry.id) === 'W')
      if (i >= 10) wins -= Number(outcome(played[i - 10], entry.id) === 'W')
      return percent(wins, Math.min(i + 1, 10))
    })
  }, [played, entry.id])
  const [highlight, set] = useState<number>()
  const position = Math.min(played.length - 1, highlight ?? played.length - 1)
  if (!played.length) return <p>{tr('No results yet for this player.')}</p>
  const point = (i: number) => [
    6 + 388 * (played.length === 1 ? 1 : i / (played.length - 1)),
    128 - 1.18 * series[i],
  ]
  const pts = series.map((_, i) => point(i).join(',')).join(' ')
  const [x, y] = point(position)
  return (
    <div className="trend stack">
      <div className="flex">
        <b>{series[position]}%</b>
        <small>
          {phrase('Last {0} to {1}', Math.min(position + 1, 10), pretty(played[position].day))}
        </small>
      </div>
      <svg
        viewBox="0 0 400 140"
        role="img"
        aria-label={tr('Rolling win percentage')}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          set(
            Math.min(
              played.length - 1,
              Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (played.length - 1))),
            ),
          )
        }}
        onPointerLeave={() => set(undefined)}
      >
        <defs>
          <linearGradient id="linefade" x2="0" y2="1">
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
        <polygon points={'6,130 ' + pts + ' 394,130'} fill="url(#linefade)" />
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
      <div className="side-by">
        <small>{pretty(played[0].day)}</small>
        <small>{pretty(played.at(-1)!.day)}</small>
      </div>
      <button className="btn soft" onClick={() => go('player/' + entry.id)}>
        {phrase('Explore {0}’s stats', name(g, entry.id))}
      </button>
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
        open={(id) => go('player/' + id)}
        result={(m) => <Result m={m} />}
      />
    </section>
  )
}
function ResultsGrid({ games, members, rows }: { games: Game[]; members: Player[]; rows: Line[] }) {
  const { me } = useClub()
  const [selected, select] = useState(me),
    [units, set] = useState('matches')
  const entry = record(games, selected)
  const totals = rows
    .map((r) => ({
      id: r.id,
      won: units === 'matches' ? r.wins : units === 'sets' ? r.setsFor : r.gamesFor,
      lost: units === 'matches' ? r.losses : units === 'sets' ? r.setsAgainst : r.gamesAgainst,
    }))
    .sort((a, b) => b.won - a.won)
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
          <Trend entry={entry} />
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
          <div className="numbers-row legend">
            <span>{tr('Player')}</span>
            <b>{tr('Won')}</b>
            <b>{tr('Lost')}</b>
            <b>±</b>
          </div>
          {totals.map((t) => (
            <div key={t.id} className="numbers-row">
              <PlayerLink id={t.id} className="person" size={29} />
              <b>{t.won}</b>
              <b>{t.lost}</b>
              <b>{px(t.won - t.lost)}</b>
            </div>
          ))}
          {units === 'games' && <small>{tr('Match tie-break points are excluded.')}</small>}
        </section>
      </div>
    </>
  )
}
function Compare({ members, games }: { members: Player[]; games: Game[] }) {
  const { g, me } = useClub()
  const [a, setA] = useState(me),
    [b, setB] = useState(members.find((p) => p.id !== me)?.id || '')
  const [mode, choose] = useState('foes')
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
                <p>
                  {phrase(
                    'Sets {0}–{1} · Games {2}–{3}',
                    r.setsFor,
                    r.setsAgainst,
                    r.gamesFor,
                    r.gamesAgainst,
                  )}
                </p>
                <Share
                  credit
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
            <section className="card">
              <h2>{tr('Recent meetings')}</h2>
              {r.played
                .slice(-5)
                .reverse()
                .map((m) => (
                  <Result m={m} key={m.id} />
                ))}
            </section>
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
    </>
  )
}
function Records({ rows, games }: { rows: Line[]; games: Game[] }) {
  const { g, go } = useClub()
  const keys = [
    'peak',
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
    tr('Longest losing run'),
    tr('Comeback wins'),
    tr('Deciding sets won'),
    tr('Straight-set wins'),
    tr('Tie-breaks won'),
    tr('6–0 sets won'),
    tr('Minutes booked'),
  ]
  const hist = new Map<string, number>()
  for (const m of games)
    for (const [i, set] of m.score!.sets.entries()) {
      if (i === 2 && m.score!.tiebreak) continue
      const label = Math.max(...set) + '–' + Math.min(...set)
      hist.set(label, (hist.get(label) || 0) + 1)
    }
  const all = [...hist.entries()].sort((a, b) => b[1] - a[1]),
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
      <Share
        credit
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
function PlayerPage({ id, entry: r }: { id: string; entry: Line }) {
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
        <Share
          credit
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
  const { g, me, go, now, games: confirmedGames } = useClub()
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
  const games = selectPeriod(g, chosen, now)
  const members = g.players.filter((p) => !p.retired || games.some((m) => m.slots.includes(p.id)))
  const rows = leaderboard(members, games)
  return (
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
          <Overview rows={rows} games={games} />
          <div className="toolbar">
            <Tabs
              label={tr('Stats view')}
              options={[
                ['players', tr('Players')],
                ['pairs', tr('Compare')],
                ['picks', tr('Picks')],
                ['records', tr('Records')],
              ]}
              value={tab}
              onChange={(t) => go('stats/' + t)}
            />
            <div className="button-row">
              <button className="plain" onClick={() => go('achievements/' + me)}>
                <Award />
                {tr('Badges')}
              </button>
              <button className="plain" onClick={() => go('wrapped')}>
                <Zap />
                {tr('Wrapped')}
              </button>
              <button
                className="plain"
                disabled={!games.length}
                onClick={() =>
                  download(exportCSV(g, games), 'padel-riot-' + chosen + '.csv', 'text/csv')
                }
              >
                <Download />
                CSV
              </button>
            </div>
          </div>
          {!games.length ? (
            <section className="card">
              <p>
                {tr(
                  'No confirmed matches in this period yet. Try a longer period or play a match to get started.',
                )}
              </p>
            </section>
          ) : tab === 'pairs' ? (
            <Compare members={members} games={games} />
          ) : tab === 'records' ? (
            <Records rows={rows} games={games} />
          ) : tab === 'picks' ? (
            <Picks games={games} members={members} />
          ) : (
            <ResultsGrid games={games} members={members} rows={rows} />
          )}
        </>
      ) : (
        <PlayerPage id={id} entry={record(games, id)} />
      )}
    </Page>
  )
}
export function Achievements({ id, badge }: { id: string; badge?: string }) {
  const { g, me, go, now } = useClub()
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
  const display = goals
    .map((item, i) => ({ ...item, i }))
    .filter((t) => tab === 'all' || (tab === 'earned' ? t.earned : !t.earned))
  const item = goals[Number(badge)]
  const icons: Record<string, typeof Star> = {
    ball: Target,
    star: Star,
    trophy: Trophy,
    flame: Flame,
    bolt: Zap,
    group: Users,
  }
  if (item) {
    const Icon = icons[item.icon]
    const holders = g.players.filter((p) => targets(g, p.id, now)[Number(badge)].earned).map((p) => p.id)
    return (
      <Page title={tr('Badge details')}>
        <section className="card stack narrow">
          <div className="badge-hero">
            <div className={'badge-emblem ' + (item.earned ? 'earned' : '')}>
              <MedalArt icon={Icon} tier={item.icon === 'flame' ? 0 : 1 + (Number(badge) % 3)} />
            </div>
            <h2>{tr(item.title)}</h2>
            <p>{tr(item.desc)}</p>
            {item.earned && <Burst />}
          </div>
          <div className="side-by">
            <b>
              <PlayerLink id={who} />
            </b>
            <span>
              {item.count} / {item.target}
            </span>
          </div>
          <Meter value={item.fraction} />
          <div className="side-by">
            <b>{holders.length ? tr('Earned by') : tr('No one’s earned this yet.')}</b>
            <Stack profiles g={g} list={holders} />
          </div>
          {item.earned && (
            <Share
              credit
              text={tr('{0} · {1} earned {2}! {3}', g.name, name(g, who), tr(item.title), tr(item.desc))}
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
      </div>
      <div className="badge-grid">
        {display.map((t) => {
          const Icon = icons[t.icon]
          return (
            <button
              key={t.i}
              onClick={() => go('achievements/' + who + '/' + t.i)}
              className="card badge-box touch"
            >
              <div className={'badge-emblem ' + (t.earned ? 'earned' : '')}>
                <MedalArt icon={Icon} tier={t.icon === 'flame' ? 0 : 1 + (t.i % 3)} />
              </div>
              <div>
                <b>{tr(t.title)}</b>
                <p>{tr(t.desc)}</p>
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
  label: string
  figure: string
  note: string
  people: ID[]
  color: string
}
async function cardImage(slide: Highlight, subtitle: string, squad: string, faces: Face[]) {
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
  pen.fillStyle = '#d1ff36'
  const xgap = Math.min(190, 860 / Math.max(1, draw.length - 1))
  const size = Math.min(75, xgap * 0.42)
  draw.forEach((portrait, j) => portrait(pen, 540 + (j - (draw.length - 1) / 2) * xgap, 420, size))
  const names =
    faces.map((f) => f.name).join(' · ') +
    (slide.people.length > draw.length ? '  +' + (slide.people.length - draw.length) : '')
  fit(pen, names, 540, 554, 42, 940, '#ffffff', 'center')
  pen.textBaseline = 'alphabetic'
  pen.fillStyle = '#d1ff36'
  label(slide.label.toUpperCase(), 703, 74, 'Anton', false)
  pen.fillStyle = '#fff'
  label(slide.figure.toUpperCase(), 1080, 330, 'Anton', false)
  label(slide.note, 1220, 62)
  label(squad, 1450, 55)
  label(tr('WRAPPED'), 1520, 36)
  return png(c, 'Padel-Riot-Wrapped')
}
export function Wrapped() {
  const { me, g, now, games } = useClub()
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
  const r = recap(g, key, scope === 'group' ? undefined : me, now)
  const sub =
    key.length === 4
      ? key
      : new Date(key + '-01T12:00Z').toLocaleDateString(locale(), {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        })
  const slides: Highlight[] = [
    {
      label: scope === 'group' ? tr('Squad matches') : tr('Your matches'),
      figure: String(r.games.length),
      note: tr(
        '{0} on court · {1}',
        counted(Math.round(r.minutes / 6) / 10, 'hour'),
        counted(r.sets, 'set'),
      ),
      people: scope === 'group' ? r.scorers.map((p) => p.id) : [me],
      color: '#1542e9',
    },
  ]
  const leader = r.scorers[0]
  if (leader && (leader.wins || scope === 'me'))
    slides.push({
      label: scope === 'group' ? tr('Most wins') : tr('Your wins'),
      figure: String(leader.wins),
      note: tr('{0} · {1}% win rate', name(g, leader.id), leader.rate),
      displayNote: () => phrase('{0} · {1}% win rate', <PlayerLink id={leader.id} />, leader.rate),
      people: [leader.id],
      color: '#5624c6',
    })
  if (r.longest)
    slides.push({
      label: tr('Longest hot streak'),
      figure: r.longest.peak + tr('W'),
      note: tr('{0} · consecutive wins', name(g, r.longest.id)),
      displayNote: () => phrase('{0} · consecutive wins', <PlayerLink id={r.longest!.id} />),
      people: [r.longest.id],
      color: '#bb3128',
    })
  if (r.pair)
    slides.push({
      label: tr('Power pair'),
      figure: r.pair.wins + tr('W'),
      note: names(g, [r.pair.id, r.pair.partner]),
      displayNote: () => <PlayerNames ids={[r.pair!.id, r.pair!.partner]} />,
      people: [r.pair.id, r.pair.partner],
      color: '#6c25bb',
    })
  if (r.best?.points)
    slides.push({
      label: tr('Crystal ball'),
      figure: tr('{0} pts', r.best.points),
      note: name(g, r.best.id) + ' · ' + counted(r.best.exact, 'exact score'),
      displayNote: () => (
        <>
          <PlayerLink id={r.best!.id} /> · {counted(r.best!.exact, 'exact score')}
        </>
      ),
      people: [r.best.id],
      color: '#1245dd',
    })
  const i = n % slides.length,
    slide = slides[i]
  const faces = slide.people.slice(0, 6).map((id) => face(player(g, id)))
  const art = useArt(r.games.length ? JSON.stringify([slide, sub, g.name, faces]) : '', () =>
    cardImage(slide, sub, g.name, faces),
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
          {!!r.games.length && (
            <>
              <div className="wrapped-list">
                {slides.map((s, k) => (
                  <button className="side-by" aria-pressed={i === k} key={k} onClick={() => set(k)}>
                    <b>{s.label}</b>
                    <span>{s.figure}</span>
                  </button>
                ))}
              </div>
              <div className="button-row">
                <Share
                  credit
                  label={tr('Share recap')}
                  text={
                    g.name +
                    ' · ' +
                    sub +
                    '\n' +
                    slides.map((s) => s.label + ' · ' + s.figure + ' · ' + s.note).join('\n')
                  }
                />
                <ImageActions compact art={art} filename={'Wrapped-' + key + '-' + (i + 1) + '.png'} />
              </div>
            </>
          )}
        </div>
        {!r.games.length ? (
          <p>{tr('No confirmed matches for this period.')}</p>
        ) : (
          <div className="wrapped-stage">
            <article
              key={i + key}
              className="story-sheet"
              style={{ backgroundColor: slide.color }}
              aria-live="polite"
            >
              <div className="progress-pips">
                {slides.map((_, k) => (
                  <i className={i >= k ? 'filled' : ''} key={k} />
                ))}
              </div>
              <small>{phrase('PADEL RIOT · {0}', sub.toUpperCase())}</small>
              <Stack profiles g={g} list={slide.people} size={61} limit={4} />
              <b>{slide.label}</b>
              <strong>{slide.figure}</strong>
              <span>{slide.displayNote ? slide.displayNote() : slide.note}</span>
              <small>{phrase('{0} · WRAPPED', g.name)}</small>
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
          </div>
        )}
      </div>
    </Page>
  )
}
