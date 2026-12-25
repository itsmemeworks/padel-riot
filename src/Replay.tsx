import { paint, timeline } from './design'
import { tr, phrase, locale } from './language'
import { useEffect, useId, useRef, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Crown,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  TrendingUp,
} from 'lucide-react'
import { type Game, type Group, type Player, counts, name, pretty, scoreLine } from './display.js'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { rankFrames, record, outcome, percent, type RankRow, type Stats } from '../shared/stats.js'
import { RankPlot } from './RankPlot'
import { useVisible } from './Theatre'
import { Avatar, FormDots, useReducedMotion } from './ui.js'

function Spotlight({
  g,
  games,
  who,
  i,
  row,
  rank,
  profile,
  chart,
  ranking,
  switchChart,
}: {
  g: Group
  games: Game[]
  who: string
  i: number
  row: Stats
  rank: number
  profile: ReactNode
  chart: ReactNode
  ranking: boolean
  switchChart: (v: boolean) => void
}) {
  const lineId = useId().replaceAll(':', '')
  const rates = useMemo(() => {
    const played: number[] = []
    // Null points postpone the line until this player's debut. Later absences
    // retain the last rolling rate, keeping the chart aligned to the same match.
    return games
      .slice()
      .reverse()
      .map((m) => {
        if (m.slots.includes(who)) {
          played.push(Number(outcome(m, who) === 'W'))
          if (played.length > 10) played.shift()
        }
        return played.length
          ? percent(
              played.reduce((n, v) => n + v, 0),
              played.length,
            )
          : null
      })
  }, [who, games])
  const w = 400,
    h = 135,
    step = w / Math.max(1, games.length - 1)
  const points = rates
    .slice(0, i)
    .flatMap((rate, k) => (rate === null ? [] : [[k * step, h - rate * 1.25]]))
  const d = points.map((p, k) => (k ? 'L' : 'M') + p.join(',')).join(' ')
  const [x, y] = points.at(-1) ?? [0, h]
  const rate = rates[i - 1]
  return (
    <div className="spotlight">
      {typeof document === 'undefined' && (
        <span className="race-wait" role="status">
          {tr('Opening your clubhouse…')}
        </span>
      )}
      <div className="star-line">
        <PlayerLink group={g} id={who} size={64} faceOnly />
        <div>
          <b>
            <PlayerLink id={who} group={g} />
          </b>
          <small>{phrase('{0} played · {1} won', row.total, row.wins)}</small>
        </div>
        <span className="spot-rank">{row.total ? '#' + rank : '–'}</span>
      </div>
      <div className="spot-head">
        <div>
          <strong>
            {row.total ? (
              <>
                {row.rate}
                <span>%</span>
              </>
            ) : (
              '—'
            )}
          </strong>
          <small>{tr('Win rate')}</small>
        </div>
        <div className="spot-form">
          {row.total > 0 && (
            <>
              <FormDots values={row.form} />
              <b className={row.streak >= 3 ? 'hot-run' : ''}>
                {row.streak >= 3 && <Flame fill="currentColor" size={17} />}
                {row.streak
                  ? tr('{0} streak', Math.abs(row.streak) + tr(row.streak > 0 ? 'W' : 'L'))
                  : tr('Draw')}
              </b>
            </>
          )}
        </div>
      </div>
      <div className="rank-switch">
        <button type="button" aria-pressed={ranking} onClick={() => switchChart(true)}>
          {tr('Ranking history')}
        </button>
        <button type="button" aria-pressed={!ranking} onClick={() => switchChart(false)}>
          {tr('Form')}
        </button>
      </div>
      {ranking ? (
        chart
      ) : (
        <>
          <div className="spot-chart">
            <div>
              <TrendingUp size={18} />
              <b>{phrase('Form · Last {0}', Math.min(row.total || 10, 10))}</b>
              <b>{rate != null ? rate + '%' : '—'}</b>
            </div>
            <svg
              viewBox="0 0 400 152"
              role="img"
              aria-label={tr(
                '{0} rolling win rate {1}',
                name(g, who),
                rate == null ? tr('before first match') : rate + '%',
              )}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id={lineId} x2="0" y2="1">
                  <stop stopColor="var(--lime)" stopOpacity=".48" />
                  <stop offset="1" stopColor="var(--lime)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[10, 72, 135].map((h) => (
                <path
                  key={h}
                  d={'M0 ' + h + 'H400'}
                  stroke={timeline.rail}
                  strokeDasharray="4 5"
                  strokeWidth="1.25"
                />
              ))}
              {!!points.length && (
                <>
                  <path d={d + 'L' + x + ',142H' + points[0][0] + 'Z'} fill={'url(#' + lineId + ')'} />
                  <path
                    d={d}
                    stroke="var(--lime)"
                    strokeWidth="3.4"
                    fill="none"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1={x}
                    y1="4"
                    x2={x}
                    y2="140"
                    stroke={paint.white}
                    strokeDasharray="4 4"
                    strokeWidth="1.3"
                    opacity=".65"
                  />
                  <circle cx={x} cy={y} r="12" fill="var(--lime)" opacity=".25" />
                  <circle
                    cx={x}
                    cy={y}
                    r="6.5"
                    fill="var(--lime)"
                    stroke={timeline.ring}
                    strokeWidth="2.6"
                  />
                </>
              )}
            </svg>
          </div>
          <div className="spot-numbers">
            <div>
              <b>{row.peak}</b>
              {tr('Best run')}
            </div>
            <div>
              <b>{row.comebacks}</b>
              {tr('Comebacks')}
            </div>
            <div>
              <b>{row.clean}</b>
              {tr('Straight sets')}
            </div>
          </div>
        </>
      )}
      {profile}
    </div>
  )
}
export type EarlyReplay = {
  player: string
  match: number
  focused: 'player' | 'slider' | null
  visible: boolean
}

// Read the public sample while its native controls are still in the DOM.
// A visitor can make several choices before even the first script has loaded.
export function readEarlyReplay(): EarlyReplay | undefined {
  const board = document.querySelector('#root #replay .race-board')
  const chosen = board?.querySelector<HTMLInputElement>('input.sprint-follow:checked')
  const slider = board?.querySelector<HTMLInputElement>('.race-track input')
  if (!board || !chosen || !slider) return
  const moved = slider.value !== slider.defaultValue
  const active = document.activeElement
  // A cold #replay link can move focus to the body at DOMContentLoaded.
  // Return the keyboard to the scrubber unless the visitor has moved on.
  const focused =
    active === chosen
      ? 'player'
      : active === slider || (active === document.body && moved && location.hash === '#replay')
        ? 'slider'
        : null
  if (!focused && chosen.defaultChecked && !moved) return
  const { top, bottom } = board.getBoundingClientRect()
  return {
    player: chosen.value,
    match: slider.valueAsNumber,
    focused,
    visible: bottom > 0 && top < window.innerHeight,
  }
}

type RaceProps = {
  g: Group
  members: Player[]
  games: Game[]
  focus: string
  early?: EarlyReplay
  auto?: boolean
  paused?: boolean
  profile: (row: Stats) => ReactNode
  result?: (m: Game) => ReactNode
  share?: (r: RankRow, index: number) => ReactNode
}
export function Replay({
  g,
  members,
  games,
  auto = false,
  paused = false,
  focus,
  early,
  profile,
  result,
  share,
}: RaceProps) {
  const ref = useRef<HTMLDivElement>(null),
    onScreen = useVisible(ref, 0.002),
    ready = useVisible(ref, 0.33)
  const reduced = useReducedMotion()
  const [follow, setFollow] = useState(
    early && members.some((p) => p.id === early.player) ? early.player : focus,
  )
  const [pos, setPos] = useState(early?.match ?? games.length),
    [playing, run] = useState(false)
  const [touched, setTouched] = useState(!!early)
  const i = Math.max(1, Math.min(pos, games.length))
  const [ranking, showRanks] = useState(!auto)
  const frames = useMemo(() => rankFrames(members, games), [members, games])
  const standings = frames[i - 1]
  const m = games[games.length - i]
  const selected = standings.find((r) => r.id === follow) ?? standings[0]
  const row = useMemo(() => record(games.slice(-i), selected.id), [games, i, selected.id])
  const currentLeader = standings[0]
  const active = onScreen && !paused
  // Fit a long history into about half a minute. The slider still lets
  // players inspect each individual fixture and its exact standings.
  const stride = Math.max(1, Math.ceil(games.length / 100))
  const duration = Math.min(820, Math.max(295, 17600 / games.length))
  useEffect(() => {
    if (!auto || touched || !active || !ready || reduced || games.length < 2) return
    const id = setTimeout(() => {
      setPos(1)
      setTouched(true)
      run(true)
    }, 850)
    return () => clearTimeout(id)
  }, [auto, touched, active, ready, reduced, games.length])
  useEffect(() => {
    if (!playing || paused) return
    if (i >= games.length) {
      run(false)
      return
    }
    // Play can be tapped before WebKit sends its first intersection report.
    // Check the actual panel on demand. Keep off-screen and hidden replays still.
    let timer: number | undefined
    const schedule = () => {
      window.clearTimeout(timer)
      if (document.hidden) return
      const bounds = ref.current?.getBoundingClientRect()
      if (!bounds || bounds.bottom <= 0 || bounds.top >= window.innerHeight) return
      timer = window.setTimeout(
        () => setPos(Math.min(games.length, i + stride)),
        i === 1 ? 700 : duration,
      )
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [onScreen, paused, playing, i, games.length, duration, stride])
  useEffect(() => {
    if (reduced) run(false)
  }, [reduced])
  function jump(n: number) {
    setTouched(true)
    run(false)
    setPos(n)
  }
  function toggle() {
    setTouched(true)
    if (i >= games.length) {
      setPos(1)
      run(true)
    } else run(!playing)
  }
  const winner = counts(m.score!).winner
  function winPercent(s: RankRow) {
    const same = standings.some(
      (q) => q.total && q.rate === s.rate && q.wins * s.total !== s.wins * q.total,
    )
    const digits = same ? 1 : 0
    return ((s.wins * 100) / s.total).toLocaleString(locale(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  }
  const speed = duration < 400 ? duration * 0.89 : 345
  return (
    <>
      <div className="sprint" ref={ref}>
        <Spotlight
          g={g}
          games={games}
          who={row.id}
          row={row}
          i={i}
          rank={selected.rank}
          ranking={ranking}
          switchChart={(v) => {
            setTouched(true)
            showRanks(v)
          }}
          chart={
            ranking && (
              <RankPlot
                members={members}
                frames={frames}
                index={i}
                selected={selected}
                onSelect={(id) => {
                  setTouched(true)
                  setFollow(id)
                }}
                onSeek={jump}
              />
            )
          }
          profile={profile(row)}
        />
        <div className="race-board">
          <div className="race-top">
            <b>
              <Activity />
              {tr('Ranking replay')}
            </b>
            <button
              type="button"
              className="race-toggle"
              onClick={toggle}
              disabled={typeof document === 'undefined' || games.length === 1 || paused}
            >
              {playing ? (
                <>
                  <Pause fill="currentColor" />
                  {tr('Pause')}
                </>
              ) : i === games.length ? (
                <>
                  <RotateCcw />
                  {tr('Replay')}
                </>
              ) : (
                <>
                  <Play fill="currentColor" />
                  {tr('Play')}
                </>
              )}
            </button>
          </div>
          <div className="race-meta">
            <span>{pretty(m.day)}</span>
            <span>{phrase('Match {0} of {1}', <b>{i}</b>, games.length)}</span>
          </div>
          <div className="race-track">
            <button
              aria-label={tr('Go to first match')}
              disabled={typeof document === 'undefined' || i === 1}
              onClick={() => jump(1)}
            >
              <SkipBack />
            </button>
            <input
              aria-label={tr('Rankings after match')}
              type="range"
              autoComplete="off"
              min="1"
              max={games.length}
              value={i}
              onPointerDown={() => jump(i)}
              aria-valuetext={tr(
                'Match {0} of {1}. {2} leads.',
                i,
                games.length,
                name(g, currentLeader.id),
              )}
              style={{ '--p': ((i - 1) / Math.max(1, games.length - 1)) * 100 + '%' } as CSSProperties}
              onChange={(e) => jump(Number(e.target.value))}
            />
            <button
              aria-label={tr('Go to latest match')}
              disabled={i === games.length}
              onClick={() => jump(games.length)}
            >
              <SkipForward />
            </button>
          </div>
          <div
            className="race-lines"
            style={{ '--runners': members.length, '--pace': speed + 'ms' } as CSSProperties}
          >
            {members.map((p) => {
              const j = standings.findIndex((entry) => entry.id === p.id)
              const r = standings[j],
                delta = r.move
              const followProps = {
                className: 'sprint-follow',
                'aria-label': tr('Follow') + ' ' + (p.courtName ?? p.name),
                'aria-description': !r.total
                  ? tr('before first match')
                  : tr(
                      'Rank {0}, {1}',
                      j + 1,
                      r.total ? tr('{0}% win rate', winPercent(r)) : tr('no matches'),
                    ),
              }
              return (
                <div
                  className={'sprint-row' + (j === 0 && r.total ? ' ahead' : '')}
                  key={p.id}
                  style={{ '--position': j, '--percent': r.rate + '%' } as CSSProperties}
                >
                  <small>
                    {typeof document === 'undefined' ? (
                      <input
                        {...followProps}
                        type="radio"
                        name="follow"
                        value={p.id}
                        defaultChecked={r.id === row.id}
                        autoComplete="off"
                      />
                    ) : (
                      <button
                        type="button"
                        {...followProps}
                        aria-pressed={r.id === row.id}
                        onClick={() => {
                          setTouched(true)
                          setFollow(p.id)
                        }}
                      />
                    )}
                    {r.rank || '–'}
                  </small>
                  <Avatar p={p} decorative size={34} />
                  <b>
                    <PlayerLink id={p.id} group={g} />
                  </b>
                  <span className={'rank-change' + (delta > 0 ? ' rise' : delta < 0 ? ' drop' : '')}>
                    {delta ? (
                      <>
                        {delta > 0 ? <ArrowUp /> : <ArrowDown />}
                        {Math.abs(delta)}
                      </>
                    ) : j === 0 && r.total ? (
                      <Crown size={16} fill="currentColor" />
                    ) : (
                      '–'
                    )}
                  </span>
                  <i>
                    <span />
                  </i>
                  <b>{r.total ? winPercent(r) + '%' : '–'}</b>
                </div>
              )
            })}
          </div>
          {result ? (
            result(m)
          ) : (
            <div className="race-foot">
              <b className={winner === 0 ? 'won' : ''}>
                <PlayerNames group={g} ids={m.slots.slice(0, 2)} />
              </b>
              <span>{scoreLine(m.score!)}</span>
              <b className={winner === 1 ? 'won' : ''}>
                <PlayerNames group={g} ids={m.slots.slice(2)} />
              </b>
            </div>
          )}
        </div>
      </div>
      {selected.rank > 0 && share?.(selected, i)}
    </>
  )
}
