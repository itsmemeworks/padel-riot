import { quantity } from './quantities'
import { StatCard } from './StatCard'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  CalendarRange,
  ChevronRight,
  Flame,
  HeartHandshake,
  Medal,
  Swords,
} from 'lucide-react'
import { type Game, type Player, type ID, name, names, pretty } from './display.js'
import {
  type Unit,
  connections,
  attendance,
  series,
  months,
  cumulative,
  partnerships,
  matchRecords,
  scoreSplits,
} from '../shared/season.js'
import { record, duos, percent, type Stats } from '../shared/stats.js'
import { locale, tr, phrase } from './language'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { Select, Stack, FormDots, px, Tabs, counted } from './ui'
import { useClub } from './context'
import { Result } from './Home'

type GroupView = { games: Game[]; members: Player[] }
const units = () =>
  [
    ['matches', tr('Matches')],
    ['sets', tr('Sets')],
    ['games', tr('Games')],
  ] as const
const label = (month: string) =>
  new Date(month + '-01T12:00Z').toLocaleDateString(locale(), {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

function History({ list, role }: { list: Game[]; role?: (game: Game) => string }) {
  const [size, setSize] = useState(5)
  return (
    <div>
      {list.slice(0, size).map((m) =>
        role ? (
          <div key={m.id} className="meeting-row">
            <small>{role(m)}</small>
            <Result m={m} />
          </div>
        ) : (
          <Result key={m.id} m={m} />
        ),
      )}
      {list.length > size && (
        <button className="btn soft" onClick={() => setSize(size + 10)}>
          {tr('Show older results · {0} left', list.length - size)}
        </button>
      )}
    </div>
  )
}

export function Monthly({ games, members }: GroupView) {
  const entries = useMemo(() => months(games, members), [games, members])
  const [selected, select] = useState(''),
    [measure, change] = useState('rate')
  const [count, more] = useState(12)
  const choice = entries.find((r) => r.month === selected) ?? entries[0]
  const [expanded, toggle] = useState(false)
  if (!choice) return null
  const compare = (r: Stats) => (measure === 'wins' ? r.wins : measure === 'played' ? r.total : r.rate)
  const rows = choice.rows.filter((r) => r.total).sort((a, b) => compare(b) - compare(a))
  const scale = measure === 'rate' ? 100 : Math.max(1, ...rows.map(compare))
  return (
    <section className="card span-all month-ledger">
      <div className="card-head">
        <h2>
          <CalendarRange />
          {tr('By month')}
        </h2>
        <Select
          label={tr('Monthly measure')}
          value={measure}
          options={[
            ['rate', tr('Win rate')],
            ['wins', tr('Wins')],
            ['played', tr('Played')],
          ]}
          onChange={change}
        />
      </div>
      <div className="season-columns">
        <div className="month-navigation">
          {entries.slice(0, count).map(({ month, games: ms, rows }) => {
            const sorted = rows.filter((p) => p.total).sort((a, b) => compare(b) - compare(a))
            const best = sorted[0]
            if (!best) return null
            return (
              <div
                key={month}
                className={'month-row linked-match touch' + (choice.month === month ? ' chosen' : '')}
              >
                <button
                  className="match-target"
                  aria-pressed={choice.month === month}
                  onClick={() => {
                    select(month)
                    toggle(false)
                  }}
                >
                  <b>{label(month)}</b>
                  <small>{quantity('{0} matches', ms.length)}</small>
                </button>
                <PlayerLink id={best.id} size={26} />
                <strong>
                  {compare(best)}
                  {measure === 'rate' ? '%' : ''}
                </strong>
                <ChevronRight size={17} />
              </div>
            )
          })}
          {entries.length > count && (
            <button className="plain" onClick={() => more(count + 12)}>
              {tr('Show more')}
            </button>
          )}
        </div>
        <div className="month-detail" key={choice.month}>
          <div className="side-by">
            <b>{label(choice.month)}</b>
            <small>{quantity('{0} matches', choice.games.length)}</small>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="month-result">
              <PlayerLink id={r.id} size={27} showForm />
              <div className="month-rail">
                <i style={{ width: percent(compare(r), scale) + '%' }} />
              </div>
              <strong>
                {compare(r)}
                {measure === 'rate' ? '%' : ''}
              </strong>
            </div>
          ))}
          <button className="plain" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
            {expanded ? tr('Hide results') : tr('Results')}
            <ChevronRight size={16} />
          </button>
          {expanded && <History list={choice.games} />}
        </div>
      </div>
    </section>
  )
}

export function DuoRuns({ games, members }: GroupView) {
  const { g } = useClub()
  const [limit, more] = useState(6)
  const pairs = duos(members, games).sort(
    (a, b) => Math.abs(b.streak) - Math.abs(a.streak) || b.peak - a.peak,
  )
  return (
    <section className="card pair-runs">
      <h2>
        <Flame />
        {tr('Pair form')}
      </h2>
      {pairs.slice(0, limit).map((r) => (
        <div className="pair-run" key={r.id + '|' + r.partner}>
          <Stack profiles g={g} list={[r.id, r.partner]} size={29} />
          <div>
            <b>
              <PlayerNames ids={[r.id, r.partner]} />
            </b>
            <small>{tr('Best {0}W · Worst {1}L', r.peak, r.worst)}</small>
          </div>
          <FormDots values={r.form} />
          <span className={'flag ' + (r.streak >= 0 ? 'ok' : 'warn')}>
            {!r.streak ? '–' : Math.abs(r.streak) + tr(r.streak > 0 ? 'W' : 'L')}
          </span>
        </div>
      ))}
      {pairs.length > limit && (
        <button className="plain" onClick={() => more(limit + 10)}>
          {tr('Show more')}
        </button>
      )}
    </section>
  )
}

export function CarryLeague({ members, games }: GroupView) {
  const { g } = useClub()
  const [who, choose] = useState('')
  const all = useMemo(() => partnerships(members, games), [members, games])
  const pairs = all
    .filter((r) => !who || r.a.id === who || r.b.id === who)
    .sort(
      (a, b) =>
        Number(!!b.carrier) - Number(!!a.carrier) ||
        Number(b.enough) - Number(a.enough) ||
        Math.abs(b.liftA - b.liftB) - Math.abs(a.liftA - a.liftB),
    )
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <HeartHandshake />
          {tr('Who’s carrying who?')}
        </h2>
        <Select
          label={tr('Player')}
          value={who}
          onChange={choose}
          options={[
            ['', tr('All players')],
            ...members.map((m) => [m.id, m.courtName ?? m.name] as const),
          ]}
        />
      </div>
      <p>
        {tr(
          'We compare each player’s win rate with and without this pairing. A lift of at least 10 percentage points and a 10-point gap in lift earns the other partner the credit. Just for fun.',
        )}
      </p>
      <div className="lift-grid">
        {pairs.map(({ a, b, pair, carrier, enough, liftA, liftB }) => (
          <section key={a.id + '|' + b.id}>
            <div className="side-by">
              <Stack profiles g={g} list={[a.id, b.id]} size={35} />
              <b>
                {tr('{0}% together', pair.rate)} · {pair.wins}/{pair.total}
              </b>
            </div>
            {[a, b].map((p, i) => (
              <div className="lift-line" key={p.id}>
                <PlayerLink id={p.id} showForm />
                <small>
                  {p.rate}% → {pair.rate}%
                </small>
                <b className={(i ? liftB : liftA) > 0 ? 'good' : ''}>
                  {p.total ? px(i ? liftB : liftA) : '–'}
                </b>
              </div>
            ))}
            <StatCard
              ids={[a.id, b.id]}
              subject={tr('Who’s carrying who?')}
              figure={tr('{0}% together', pair.rate)}
              detail={
                counted(pair.total, 'match', 'matches') +
                ' · ' +
                (a.total ? a.rate + '%' : '–') +
                ' → ' +
                pair.rate +
                '%   /   ' +
                (b.total ? b.rate + '%' : '–') +
                ' → ' +
                pair.rate +
                '%'
              }
            />
            <div className="lift-caption">
              {!enough
                ? tr('Play at least three together and three each with somebody else.')
                : carrier
                  ? phrase('{0} gets the bragging rights.', <PlayerLink id={carrier} />)
                  : tr('Too close to call.')}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}

export function MatchRecords({ games }: { games: Game[] }) {
  const r = matchRecords(games)
  return (
    <section className="card span-all">
      <h2>
        <Medal />
        {tr('Match records')}
      </h2>
      <div className="metrics match-records">
        {(
          [
            [tr('Comeback wins'), r.comebacks],
            [tr('Split first two sets'), r.splits],
            [tr('With a tie-break'), r.ties],
          ] as const
        ).map(([label, n]) => (
          <div key={label}>
            <strong>{n}</strong>
            <small>
              {label} · {percent(n, games.length)}%
            </small>
          </div>
        ))}
      </div>
      <div className="spotlight-games">
        {(
          [
            [tr('Most games'), r.longest],
            [tr('Biggest win'), r.biggest],
            [tr('Most tie-breaks'), r.most],
          ] as const
        ).map(([title, item]) =>
          item.value ? (
            <section key={title}>
              <div className="side-by">
                <b>{title}</b>
                <strong>{item.value}</strong>
              </div>
              <Result m={item.leaders[0]} />
              {item.leaders.length > 1 && (
                <details>
                  <summary>
                    {tr('Show more')} · {item.leaders.length - 1}
                  </summary>
                  <History list={item.leaders.slice(1)} />
                </details>
              )}
            </section>
          ) : null,
        )}
      </div>
    </section>
  )
}

function ScoreSplits({ row }: { row: Stats }) {
  const [selected, setSelected] = useState('')
  const splits = scoreSplits(row)
  const active = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    // Closing the preceding row can move this selection above the viewport.
    active.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  }, [selected])
  return (
    <div className="score-splits">
      <p>
        {tr(
          'Tap a row for the scores. Tied sets are excluded. Match tie-break points stay out of the game totals.',
        )}
      </p>
      {splits.map(({ label, won, total, rate, scorecards }) => {
        const open = !!total && selected === label
        return (
          <div key={label}>
            <button
              type="button"
              className="score-split"
              ref={open ? active : null}
              disabled={!total}
              aria-expanded={open}
              onClick={() => setSelected(open ? '' : label)}
            >
              <span>{tr(label)}</span>
              <b>
                {total ? won.toLocaleString(locale()) + ' / ' + total.toLocaleString(locale()) : '–'}
              </b>
              <strong>{rate === null ? '–' : rate + '%'}</strong>
              <ChevronRight aria-hidden="true" size={16} />
              <span aria-hidden="true" className="split-track">
                <span style={{ width: (rate ?? 0) + '%' }} />
              </span>
            </button>
            {open && (
              <div className="split-results">
                <History list={scorecards} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function PlayerBreakdown({ games, who, period }: { games: Game[]; who: ID; period: string }) {
  const { g, board, demo } = useClub()
  const [mode, setMode] = useState('with')
  const [opponent, pick] = useState('')
  const partners = useMemo(() => connections(games, g.players, who, true), [games, g.players, who])
  const rivals = useMemo(() => connections(games, g.players, who, false), [games, g.players, who])
  const people = mode === 'with' ? partners.rows : rivals.rows
  const visits = attendance(games, who)
  const r = record(games, who)
  const person = people.find((p) => p.other === opponent)
  return (
    <div className="player-splits stack">
      <h2>{tr('Attendance')}</h2>
      <div className="profile-mini visits">
        {[
          [tr('Played'), r.total + ' / ' + games.length],
          [tr('Rotation sit-outs'), visits.turns],
          [tr('Unavailable'), demo ? visits.away : (board.away?.[who]?.[period] ?? '…')],
          [tr('Last sit-out'), visits.last ? pretty(visits.last) : '–'],
        ].map(([key, n]) => (
          <div className="side-by" key={key}>
            <span>{key}</span>
            <b>{n}</b>
          </div>
        ))}
      </div>
      {r.total > 0 && (
        <>
          <h2>{tr('Scorelines')}</h2>
          <ScoreSplits key={who} row={r} />
          <div className="profile-mini">
            {[
              [tr('6–0 sets won · lost'), r.bagels + ' · ' + r.bagelsAgainst],
              [tr('Straight-set wins'), r.clean],
              [tr('Set difference'), px(r.setDiff)],
              [tr('Game difference'), px(r.gameDiff)],
              [tr('Longest losing run'), r.worst],
            ].map(([key, n]) => (
              <div className="side-by" key={key}>
                <span>{key}</span>
                <b>{n}</b>
              </div>
            ))}
          </div>
          <h2>{tr('Matchups')}</h2>
          <div className="profile-standouts">
            {[partners.highlight, rivals.highlight].map(
              (row, i) =>
                row && (
                  <div key={i}>
                    <small>
                      {row.total < (i ? rivals.minimum : partners.minimum)
                        ? tr('Early days')
                        : i && row.wins >= row.losses
                          ? tr('Other side')
                          : tr(i ? 'Toughest opponent' : 'Best partner')}
                    </small>
                    <PlayerLink id={row.other} size={32} />
                    <b>
                      {row.rate}% · {quantity('{0} matches', row.total)}
                    </b>
                  </div>
                ),
            )}
          </div>
          <small>{tr('By win rate, using at least three meetings when possible.')}</small>
          <Tabs
            label={tr('Comparison')}
            value={mode}
            options={[
              ['with', tr('Partners')],
              ['against', tr('Rivals')],
            ]}
            onChange={(v) => {
              pick('')
              setMode(v)
            }}
          />
          {people.map((row) => (
            <div key={row.other} className="profile-mini-row">
              <PlayerLink id={row.other} size={30} showForm />
              <button
                type="button"
                aria-label={tr('Compare {0} and {1}', name(g, who), name(g, row.other))}
                aria-pressed={row.other === opponent}
                onClick={() => pick(opponent === row.other ? '' : row.other)}
              >
                <FormDots values={row.form} />
                <b>
                  {row.wins}/{row.total} · {row.rate}%
                </b>
                <ChevronRight size={15} />
              </button>
            </div>
          ))}
          {person && (
            <div className="profile-series">
              <b>
                {tr(
                  'Sets {0}–{1} · Games {2}–{3}',
                  person.setsFor,
                  person.setsAgainst,
                  person.gamesFor,
                  person.gamesAgainst,
                )}
              </b>
              <History key={person.other} list={[...person.played].reverse()} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

function MeetingList({
  together,
  against,
  friends,
}: {
  together: Game[]
  against: Game[]
  friends: boolean
}) {
  const [choice, choose] = useState(friends ? 'with' : 'against')
  const both = together.length > 0 && against.length > 0
  const filter = both ? choice : together.length ? 'with' : 'against'
  const selected =
    filter === 'with'
      ? together
      : filter === 'against'
        ? against
        : [...together, ...against].sort((a, b) => a.starts - b.starts)
  const pair = new Set(together.map((m) => m.id))
  return (
    <div className="meetings stack">
      {both && (
        <Select
          label={tr('Recent meetings')}
          options={[
            ['all', tr('All') + ' · ' + (together.length + against.length)],
            ['with', tr('Partners') + ' · ' + together.length],
            ['against', tr('Rivals') + ' · ' + against.length],
          ]}
          value={filter}
          onChange={choose}
        />
      )}
      <History
        key={filter}
        list={[...selected].reverse()}
        role={filter === 'all' ? (m) => tr(pair.has(m.id) ? 'Partners' : 'Rivals') : undefined}
      />
    </div>
  )
}

export function PairHistory({
  games,
  other,
  a,
  b,
  friends,
}: {
  games: Game[]
  other: Game[]
  a: ID
  b: ID
  friends: boolean
}) {
  const { g } = useClub()
  const [choice, pick] = useState('')
  const list = useMemo(
    () =>
      friends
        ? series(games).map((item) => ({
            ...item,
            opponents: item.left.includes(a) ? item.right : item.left,
          }))
        : [],
    [a, friends, games],
  )
  const picked = list.find((item) => item.key === choice)
  const entries = picked?.line.played ?? games
  const line = record(entries, a)
  return (
    <section className="card stack pair-history">
      <h2>
        <Swords />
        {tr('Recent meetings')}
      </h2>
      {friends && (
        <Select
          value={picked?.key ?? ''}
          label={tr('Opposition')}
          options={[
            ['', tr('All') + ' · ' + games.length],
            ...list.map(
              (item) => [item.key, names(g, item.opponents) + ' · ' + item.line.total] as const,
            ),
          ]}
          onChange={pick}
        />
      )}
      {picked ? (
        <SeriesLine key={picked.key} line={line} left={[a, b]} right={picked.opponents} />
      ) : !friends ? (
        <SeriesLine line={line} left={[a]} right={[b]} />
      ) : (
        <>
          <div className="side-by">
            <b>
              <PlayerNames ids={[a, b]} />
            </b>
            <small>{tr('Opposition')}</small>
          </div>
          <Breakdown games={entries} left={a} />
        </>
      )}
      {picked ? (
        entries.length > 1 && <History key={picked.key} list={[...entries].reverse()} />
      ) : (
        <MeetingList
          together={friends ? games : other}
          against={friends ? other : games}
          friends={friends}
        />
      )}
    </section>
  )
}

function Breakdown({ games, left, right }: { games: Game[]; left: ID; right?: ID }) {
  const a = record(games, left)
  // When partners faced several sides, aggregate each opposing team once.
  const others = games.map((m) => record([m], right ?? m.slots[m.slots.indexOf(left) < 2 ? 2 : 0]))
  return (
    <div className="series-breakdown">
      {(
        [
          ['Deciding sets won', 'deciders'],
          ['Tie-breaks won', 'tiebreaks'],
          ['Comeback wins', 'comebacks'],
        ] as const
      ).map(([label, key]) => {
        const n = others.reduce((sum, r) => sum + r[key], 0)
        return (
          <div className="side-by" key={key}>
            <b>{a[key]}</b>
            <small>{tr(label)}</small>
            <b>{n}</b>
          </div>
        )
      })}
    </div>
  )
}
function SeriesLine({ line, left, right }: { line: Stats; left: ID[]; right: ID[] }) {
  const { g } = useClub()
  const [unit, select] = useState<Unit>('matches')
  const [position, seek] = useState<number>()
  const at = Math.max(1, Math.min(line.total, position ?? line.total))
  const path = cumulative(line.played, left[0], unit)
  const peak = Math.max(path[line.total].left, path[line.total].right, 1)
  const x = (i: number) => 6 + (388 * i) / line.total
  const y = (n: number) => 108 - (99 * n) / peak
  return (
    <div className="versus-history stack">
      <Tabs value={unit} label={tr('Scoring unit')} options={units()} onChange={select} />
      <div className="duo-team-scores">
        {([left, right] as const).map((pair, i) => (
          <div key={i}>
            <Stack profiles g={g} list={pair} size={38} />
            <b>
              <PlayerNames ids={pair} />
            </b>
            <strong>{i ? path[at].right : path[at].left}</strong>
          </div>
        ))}
      </div>
      <svg aria-hidden viewBox="0 0 400 118">
        {[0, 0.5, 1].map((v) => (
          <path key={v} stroke="var(--edge)" d={'M6,' + y(v * peak) + 'h388'} strokeDasharray="4 3" />
        ))}
        {(['left', 'right'] as const).map((s, i) => (
          <g key={s} style={{ color: i ? 'var(--season-b)' : 'var(--season-a)' }}>
            <polyline
              points={path.map((n, j) => x(j) + ',' + y(n[s])).join(' ')}
              opacity={0.24}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            />
            <polyline
              points={path
                .slice(0, at + 1)
                .map((n, j) => x(j) + ',' + y(n[s]))
                .join(' ')}
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
            />
            <circle cx={x(at)} cy={y(path[at][s])} fill="currentColor" r={i ? 3.4 : 5.8} />
          </g>
        ))}
        <path d={'M' + x(at) + ',0v113'} stroke="var(--muted)" strokeDasharray="4 3" />
      </svg>
      <div className="side-by">
        <b>{pretty(line.played[at - 1].day)}</b>
        <small>
          {at} / {line.total}
        </small>
      </div>
      {line.total > 1 && (
        <input
          aria-label={tr('Meeting in rivalry history')}
          type="range"
          min={1}
          max={line.total}
          value={at}
          onChange={(e) => seek(+e.target.value)}
        />
      )}
      <Result m={line.played[at - 1]} />
      <Breakdown games={line.played.slice(0, at)} left={left[0]} right={right[0]} />
      <StatCard
        ids={[...left, ...right]}
        subject={tr(left.length === 2 ? 'Team matchups' : 'Head-to-head')}
        duel
        figure={path[at].left + ' – ' + path[at].right}
        detail={units().find(([k]) => k === unit)![1] + ' · ' + counted(at, 'match', 'matches')}
        text={
          g.name +
          '\n' +
          names(g, left) +
          ' ' +
          tr('vs') +
          ' ' +
          names(g, right) +
          '\n' +
          quantity('{0} matches', at) +
          ' · ' +
          units().find(([k]) => k === unit)![1] +
          ' ' +
          path[at].left +
          '–' +
          path[at].right
        }
      />
    </div>
  )
}
export function TeamBattles({ games }: { games: Game[] }) {
  const { g } = useClub()
  const [choice, pick] = useState(''),
    [flip, swap] = useState(false),
    [limit, more] = useState(10)
  const [wanted, filter] = useState(''),
    [order, sort] = useState('often')
  const seriesList = useMemo(() => series(games), [games])
  const groups = seriesList.filter((r) => !wanted || r.left.includes(wanted) || r.right.includes(wanted))
  if (order === 'recent')
    groups.sort((a, b) => b.line.played.at(-1)!.starts - a.line.played.at(-1)!.starts)
  if (order === 'tight')
    groups.sort(
      (a, b) =>
        Math.abs(a.line.wins - a.line.losses) / a.line.total -
        Math.abs(b.line.wins - b.line.losses) / b.line.total,
    )
  const active = groups.find((r) => r.key === choice) ?? groups[0]
  if (!active) return null
  const left = flip ? active.right : active.left,
    right = flip ? active.left : active.right
  const label = (s: typeof active) =>
    names(g, s === active ? left : s.left) +
    ' ' +
    tr('vs') +
    ' ' +
    names(g, s === active ? right : s.right)
  return (
    <div className="dashboard team-matches">
      <section className="card stack">
        <div className="card-head">
          <h2>
            <Swords />
            {tr('Team matchups')}
          </h2>
          <button aria-label={tr('Swap teams')} className="icon" onClick={() => swap(!flip)}>
            <ArrowLeftRight />
          </button>
        </div>
        <Select
          value={active.key}
          label={tr('Teams')}
          options={groups.map((s) => [s.key, label(s)])}
          onChange={(key) => {
            pick(key)
            if (key !== active.key) swap(false)
          }}
        />
        <SeriesLine key={active.key + flip} line={active.line} left={left} right={right} />
      </section>
      <div className="stack">
        <section className="card">
          <div className="team-sort">
            <Select
              value={wanted}
              label={tr('Player')}
              options={[
                ['', tr('All players')],
                ...g.players
                  .filter((p) => games.some((m) => m.slots.includes(p.id)))
                  .map((p) => [p.id, p.courtName ?? p.name] as const),
              ]}
              onChange={(v) => {
                pick('')
                swap(false)
                filter(v)
              }}
            />
            <Select
              value={order}
              label={tr('Team matchups')}
              options={[
                ['often', tr('Most played')],
                ['tight', tr('Closest')],
                ['recent', tr('Most recent')],
              ]}
              onChange={(v) => {
                sort(v)
                swap(false)
                pick('')
              }}
            />
          </div>
          {groups.slice(0, limit).map((s) => (
            <div
              key={s.key}
              className={'duo-choice linked-match touch' + (active === s ? ' chosen' : '')}
            >
              <div>
                {(active === s ? [left, right] : [s.left, s.right]).map((duo, i) => (
                  <div key={i}>
                    <Stack profiles g={g} list={duo} size={25} />
                    <b>
                      <PlayerNames ids={duo} />
                    </b>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="match-target"
                aria-label={label(s)}
                aria-pressed={active === s}
                onClick={() => {
                  pick(s.key)
                  if (active !== s) swap(false)
                  document.querySelector('.team-matches')?.scrollIntoView({ block: 'start' })
                }}
              >
                <b>
                  {active === s && flip ? s.line.losses : s.line.wins}–
                  {active === s && flip ? s.line.wins : s.line.losses}
                </b>
                <small>{quantity('{0} matches', s.line.total)}</small>
              </button>
            </div>
          ))}
          {groups.length > limit && (
            <button className="plain" onClick={() => more(limit + 12)}>
              {tr('Show more')}
            </button>
          )}
        </section>
      </div>
      {active.line.total > 1 && (
        <section className="card span-all">
          <h2>{tr('Recent meetings')}</h2>
          <History key={active.key} list={[...active.line.played].reverse()} />
        </section>
      )}
    </div>
  )
}
