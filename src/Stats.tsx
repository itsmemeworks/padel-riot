import { useMemo, useState } from 'react'
import {
  Activity,
  Award,
  ChartNoAxesColumn,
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
  localTime,
  name,
  names,
  player,
  pretty,
  type Game,
  type ID,
  type Player,
} from '../shared/model.js'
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
        <small>Matches</small>
      </div>
      <div>
        <strong>{games.reduce((n, m) => n + m.score!.sets.length, 0)}</strong>
        <small>Sets</small>
      </div>
      <div>
        <strong>{Math.round(games.reduce((n, m) => n + m.minutes, 0) / 60)}</strong>
        <small>Hours booked</small>
      </div>
      <div>
        {top?.streak > 0 ? (
          <>
            <strong className="pop">
              <Avatar p={player(g, top.id)} />
              {top.streak}W
            </strong>
            <small>{name(g, top.id)} on form</small>
          </>
        ) : (
          <>
            <strong>{rows.filter((r) => r.total > 0).length}</strong>
            <small>Active players</small>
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
  if (!played.length) return <p>No results yet for this player.</p>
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
          Last {Math.min(position + 1, 10)} to {pretty(played[position].day)}
        </small>
      </div>
      <svg
        viewBox="0 0 400 140"
        role="img"
        aria-label="Rolling win percentage"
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
        Explore {name(g, entry.id)}’s stats
      </button>
    </div>
  )
}
function RankHistory({ games, members }: { games: Game[]; members: Player[] }) {
  const { g, go, me } = useClub()
  return (
    <section aria-label="Ranking replay">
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
  const { g, me } = useClub()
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
              Leaderboard
            </h2>
          </div>
          <Table rows={rows} />
          <small className="help">
            Ranked by win rate, then wins, set difference and game difference.
          </small>
        </section>
        <section className="card">
          <div className="card-head">
            <h2>
              <ChartNoAxesColumn />
              Win rate
            </h2>
            <Select
              label="Trend player"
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
            <h2>Overall scores</h2>
            <Tabs
              label="Scoring unit"
              value={units}
              onChange={set}
              options={[
                ['matches', 'Matches'],
                ['sets', 'Sets'],
                ['games', 'Games'],
              ]}
            />
          </div>
          <div className="numbers-row legend">
            <span>Player</span>
            <b>Won</b>
            <b>Lost</b>
            <b>±</b>
          </div>
          {totals.map((t) => (
            <div key={t.id} className="numbers-row">
              <span className="person">
                <Avatar size={29} p={player(g, t.id)} />
                {name(g, t.id)}
              </span>
              <b>{t.won}</b>
              <b>{t.lost}</b>
              <b>{px(t.won - t.lost)}</b>
            </div>
          ))}
          {units === 'games' && <small>Match tie-break points are excluded.</small>}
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
  if (!b || members.length < 2) return <p>Invite a second player to compare.</p>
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
              {friends ? 'Partnership' : 'Head-to-head'} details
            </h2>
            <Tabs
              label="Comparison"
              value={mode}
              options={[
                ['foes', 'Head-to-head'],
                ['partners', 'As partners'],
              ]}
              onChange={choose}
            />
            <div className="versus">
              {[a, b].map((v, i) => (
                <div key={i}>
                  <Avatar p={player(g, v)} size={65} />
                  <Select
                    label={'Player ' + (i + 1)}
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
                    <small>{friends ? 'Won' : name(g, a) + ' wins'}</small>
                  </div>
                  <div>
                    <strong>{r.losses}</strong>
                    <small>{friends ? 'Lost' : name(g, b) + ' wins'}</small>
                  </div>
                  <div>
                    <strong>{r.draws}</strong>
                    <small>Draws</small>
                  </div>
                  <div>
                    <strong>{r.total}</strong>
                    <small>Played</small>
                  </div>
                </div>
                <div className="side-by">
                  <b>{friends ? 'Pair form' : name(g, a) + '’s form'}</b>
                  <FormDots values={r.form} />
                </div>
                <p>
                  Sets {r.setsFor}–{r.setsAgainst} · Games {r.gamesFor}–{r.gamesAgainst}
                </p>
                <Share
                  text={
                    g.name +
                    '\n' +
                    names(g, [a, b], friends ? ' & ' : ' vs ') +
                    '\n' +
                    (friends
                      ? counted(r.wins, 'win') + ' in ' + counted(r.total, 'match', 'matches')
                      : r.wins + '–' + r.losses + ' · ' + counted(r.draws, 'draw'))
                  }
                />
              </>
            ) : (
              <p>No matches {friends ? 'together' : 'against each other'} in this period yet.</p>
            )}
          </section>
          {friends && (
            <section className="card stack">
              <h2>
                <HeartHandshake />
                Who’s carrying who?
              </h2>
              {results.enough ? (
                <>
                  <div className="hint">
                    <Zap />
                    {results.carrier
                      ? name(g, results.carrier) + ' gets the bragging rights.'
                      : 'Too close to call.'}
                  </div>
                  <p>
                    {r.rate}% together. Without this partnership, {name(g, a)} wins {results.apartA.rate}
                    % and {name(g, b)} wins {results.apartB.rate}%.
                  </p>
                  <small>
                    We compare each player’s win rate with and without this pairing. A lift of at least
                    10 percentage points and a 10-point gap in lift earns the other partner the credit.
                    Just for fun.
                  </small>
                </>
              ) : (
                <p>Play at least three together and three each with somebody else.</p>
              )}
            </section>
          )}
          {!!r.total && (
            <section className="card">
              <h2>Recent meetings</h2>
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
            Top pairs
          </h2>
          <small className="help">Most wins together. Select any pair to compare.</small>
          {all.map((p) => (
            <button
              className="person-row touch"
              key={p.id + p.partner}
              onClick={() => {
                setA(p.id)
                setB(p.partner)
                choose('partners')
                window.scrollTo(0, 0)
              }}
            >
              <Stack g={g} list={[p.id, p.partner]} size={30} />
              <b>{names(g, [p.id, p.partner])}</b>
              <span>
                {p.wins}/{p.total} · {p.rate}%
              </span>
            </button>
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
    'Longest winning run',
    'Longest losing run',
    'Comeback wins',
    'Deciding sets won',
    'Straight-set wins',
    'Tie-breaks won',
    '6–0 sets won',
    'Minutes booked',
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
          Squad records
        </h2>
        {keys.map((key, i) => {
          const best = Math.max(0, ...rows.map((r) => r[key]))
          const who = rows.filter((r) => r[key] === best).map((r) => r.id)
          return (
            <div key={key} className="record-line">
              <b>{titles[i]}</b>
              {best > 0 && <Stack g={g} list={who} size={27} limit={4} />}
              <strong>{best}</strong>
            </div>
          )
        })}
      </section>
      <section className="card">
        <h2>
          <Activity />
          Streaks
        </h2>
        {rows
          .slice()
          .sort((a, b) => Math.abs(b.streak) - Math.abs(a.streak))
          .map((s) => (
            <button key={s.id} className="person-row touch" onClick={() => go('player/' + s.id)}>
              <Avatar p={player(g, s.id)} />
              <b>
                {name(g, s.id)}
                <small>
                  Best {s.peak}W · Worst {s.worst}L
                </small>
              </b>
              <span className={'flag ' + (s.streak < 0 ? 'warn' : 'ok')}>
                {s.streak === 0
                  ? 'Even'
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
          Set scores
        </h2>
        <small className="help">{counted(total, 'set')}, excluding match tie-breaks.</small>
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
          Prediction league
        </h2>
        <Tabs
          label="Predictions"
          value={tab}
          onChange={change}
          options={[
            ['all', 'All'],
            ['bench', 'Bench only'],
          ]}
        />
      </div>
      <p>
        Three points for picking the winner, plus two for the exact set score. Bench only counts picks by
        players who took a turn out.
      </p>
      <div>
        <div className="numbers-row legend">
          <span>Player</span>
          <span>Picks</span>
          <span>Right</span>
          <span>Exact</span>
          <span>Pts</span>
        </div>
        {rows.map((r) => (
          <div className="numbers-row" key={r.id}>
            <span className="person">
              <Avatar p={player(g, r.id)} size={28} />
              {name(g, r.id)}
            </span>
            <span>{r.total}</span>
            <span>{r.correct}</span>
            <span>{r.exact}</span>
            <b className="pop">{r.points}</b>
          </div>
        ))}
      </div>
      <Share
        text={
          g.name +
          ' · ' +
          (tab === 'bench' ? 'From the bench' : 'Prediction league') +
          '\n' +
          rows.map((r, i) => i + 1 + '. ' + name(g, r.id) + ' · ' + r.points + ' pts').join('\n')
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
          Show older results · {matches.length - count} left
        </button>
      )}
    </>
  )
}
function PlayerPage({ id, entry: r }: { id: string; entry: Line }) {
  const { g, now, go } = useClub()
  const goals = targets(g, id, now)
  return (
    <div className="split">
      <section className="card stack">
        <div className="player-title">
          <Avatar p={player(g, id)} size={76} />
          <div>
            <h2>{name(g, id)}</h2>
            <p>{player(g, id)?.alias || 'Squad member'}</p>
          </div>
        </div>
        <div className="metrics">
          {[
            [r.total, 'Played'],
            [r.wins, 'Won'],
            [r.losses, 'Lost'],
            [r.rate + '%', 'Win rate'],
          ].map(([v, k]) => (
            <div key={k}>
              <strong>{v}</strong>
              <small>{k}</small>
            </div>
          ))}
        </div>
        <div className="side-by">
          <b>Recent form</b>
          <FormDots values={r.form} />
        </div>
        <div className="side-by">
          <b>Sets</b>
          <span>
            {r.setsFor}–{r.setsAgainst}
          </span>
        </div>
        <div className="side-by">
          <b>Games</b>
          <span>
            {r.gamesFor}–{r.gamesAgainst}
          </span>
        </div>
        <div className="side-by">
          <b>Best streak</b>
          <span>{counted(r.peak, 'win')}</span>
        </div>
        <div className="side-by">
          <b>Comebacks</b>
          <span>{r.comebacks}</span>
        </div>
        <div className="side-by">
          <b>Hours booked</b>
          <span>{Math.round(r.minutes / 6) / 10}</span>
        </div>
        <button className="btn soft" onClick={() => go('achievements/' + id)}>
          <Award />
          {goals.filter((t) => t.earned).length} / {goals.length} badges
        </button>
        <Share
          text={
            g.name +
            '\n' +
            name(g, id) +
            ' · ' +
            counted(r.wins, 'win') +
            ' from ' +
            counted(r.total, 'match', 'matches') +
            '\n' +
            r.rate +
            '% win rate · Best streak of ' +
            counted(r.peak, 'win')
          }
        />
      </section>
      <section className="card">
        <h2>Results</h2>
        {r.total ? (
          <PersonalResults key={id + '-' + r.total} matches={r.played} />
        ) : (
          <p>No matches in this period.</p>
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
  const thisYear = localTime(now).day.slice(0, 4)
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
      title={id ? 'Player stats' : 'Stats'}
      action={
        <Select
          label="Stats period"
          value={chosen}
          options={[
            ['all', 'All time'],
            ['year', 'This year'],
            ['90', '90 days'],
            ['30', '30 days'],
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
              label="Stats view"
              options={[
                ['players', 'Players'],
                ['pairs', 'Compare'],
                ['picks', 'Picks'],
                ['records', 'Records'],
              ]}
              value={tab}
              onChange={(t) => go('stats/' + t)}
            />
            <div className="button-row">
              <button className="plain" onClick={() => go('achievements/' + me)}>
                <Award />
                Badges
              </button>
              <button className="plain" onClick={() => go('wrapped')}>
                <Zap />
                Wrapped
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
                No confirmed matches in this period yet. Try a longer period or play a match to get
                started.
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
      <Page title="Badge details">
        <section className="card stack narrow">
          <div className="badge-hero">
            <div className={'badge-emblem ' + (item.earned ? 'earned' : '')}>
              <MedalArt icon={Icon} tier={item.icon === 'flame' ? 0 : 1 + (Number(badge) % 3)} />
            </div>
            <h2>{item.title}</h2>
            <p>{item.desc}</p>
            {item.earned && <Burst />}
          </div>
          <div className="side-by">
            <b>{name(g, who)}</b>
            <span>
              {item.count} / {item.target}
            </span>
          </div>
          <Meter value={item.fraction} />
          <div className="side-by">
            <b>{holders.length ? 'Earned by' : 'No one’s earned this yet.'}</b>
            <Stack g={g} list={holders} />
          </div>
          {item.earned && (
            <Share text={g.name + ' · ' + name(g, who) + ' earned ' + item.title + '! ' + item.desc} />
          )}
        </section>
      </Page>
    )
  }
  return (
    <Page
      title="Achievements"
      subtitle={name(g, who) + ' · All confirmed matches'}
      action={
        <span className="flag">
          {earned} / {goals.length}
        </span>
      }
    >
      <div className="toolbar">
        <Tabs
          label="Show badges"
          options={[
            ['all', 'All'],
            ['chasing', 'Chasing'],
            ['earned', 'Earned'],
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
                <b>{t.title}</b>
                <p>{t.desc}</p>
                <div className="flex">
                  <Meter value={t.fraction} />
                  <small>{t.earned ? 'Earned' : t.count + ' / ' + t.target}</small>
                </div>
              </div>
            </button>
          )
        })}
        {!display.length && <p>No badges in this view yet.</p>}
      </div>
    </Page>
  )
}
type Highlight = { label: string; figure: string; note: string; people: ID[]; color: string }
function cardImage(slide: Highlight, subtitle: string, squad: string) {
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
  label(slide.label.toUpperCase(), 590, 78, 'Anton', false)
  pen.fillStyle = '#fff'
  label(slide.figure.toUpperCase(), 975, 350, 'Anton', false)
  label(slide.note, 1130, 62)
  label(squad, 1450, 55)
  label('WRAPPED', 1520, 36)
  return c.toDataURL('image/png')
}
export function Wrapped() {
  const { me, g, now, games } = useClub()
  const [scope, setScope] = useState('group'),
    [frequency, change] = useState('month'),
    [n, set] = useState(0),
    [period, choose] = useState('')
  const intervals = Array.from(
    new Set(
      [localTime(now).day, ...games.map((m) => m.day)].map((day) =>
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
      : new Date(key + '-01T12:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const slides: Highlight[] = [
    {
      label: scope === 'group' ? 'Squad matches' : 'Your matches',
      figure: String(r.games.length),
      note: counted(Math.round(r.minutes / 6) / 10, 'hour') + ' on court · ' + counted(r.sets, 'set'),
      people: scope === 'group' ? r.scorers.map((p) => p.id) : [me],
      color: '#1542e9',
    },
  ]
  const leader = r.scorers[0]
  if (leader && (leader.wins || scope === 'me'))
    slides.push({
      label: scope === 'group' ? 'Most wins' : 'Your wins',
      figure: String(leader.wins),
      note: name(g, leader.id) + ' · ' + leader.rate + '% win rate',
      people: [leader.id],
      color: '#5624c6',
    })
  if (r.longest)
    slides.push({
      label: 'Longest hot streak',
      figure: r.longest.peak + 'W',
      note: name(g, r.longest.id) + ' · consecutive wins',
      people: [r.longest.id],
      color: '#bb3128',
    })
  if (r.pair)
    slides.push({
      label: 'Power pair',
      figure: r.pair.wins + 'W',
      note: names(g, [r.pair.id, r.pair.partner]),
      people: [r.pair.id, r.pair.partner],
      color: '#6c25bb',
    })
  if (r.best?.points)
    slides.push({
      label: 'Crystal ball',
      figure: r.best.points + ' pts',
      note: name(g, r.best.id) + ' · ' + counted(r.best.exact, 'exact score'),
      people: [r.best.id],
      color: '#1245dd',
    })
  const i = n % slides.length,
    slide = slides[i]
  return (
    <Page title="Wrapped">
      <div className="wrapped-layout">
        <div className="card stack">
          <h2>Choose your highlights</h2>
          <Tabs
            label="Highlights for"
            value={scope}
            options={[
              ['group', 'Squad'],
              ['me', 'Just me'],
            ]}
            onChange={(v) => {
              setScope(v)
              set(0)
            }}
          />
          <Tabs
            label="Wrapped period"
            value={frequency}
            options={[
              ['month', 'Monthly'],
              ['year', 'Yearly'],
            ]}
            onChange={(v) => {
              change(v)
              choose('')
              set(0)
            }}
          />
          <Select
            label="Month or year"
            value={key}
            onChange={(v) => {
              choose(v)
              set(0)
            }}
            options={intervals.map((t) => [
              t,
              t.length === 4
                ? t
                : new Date(t + '-01T12:00Z').toLocaleDateString('en-GB', {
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
                  label="Share recap"
                  text={
                    g.name +
                    ' · ' +
                    sub +
                    '\n' +
                    slides.map((s) => s.label + ' · ' + s.figure + ' · ' + s.note).join('\n')
                  }
                />
                <button
                  className="btn primary compact"
                  onClick={async () => {
                    await document.fonts.ready
                    const a = document.createElement('a')
                    a.href = cardImage(slide, sub, g.name)
                    a.download = 'Wrapped-' + key + '-' + (i + 1) + '.png'
                    a.click()
                  }}
                >
                  <Download />
                  Save card
                </button>
              </div>
            </>
          )}
        </div>
        {!r.games.length ? (
          <p>No confirmed matches for this period.</p>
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
              <small>PADEL RIOT · {sub.toUpperCase()}</small>
              <Stack g={g} list={slide.people} size={61} limit={4} />
              <b>{slide.label}</b>
              <strong>{slide.figure}</strong>
              <span>{slide.note}</span>
              <small>{g.name} · WRAPPED</small>
            </article>
            <div className="side-by">
              <button
                className="btn soft compact"
                onClick={() => set((i + slides.length - 1) % slides.length)}
              >
                Previous
              </button>
              <small>
                {i + 1} / {slides.length}
              </small>
              <button className="btn soft compact" onClick={() => set((i + 1) % slides.length)}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </Page>
  )
}
