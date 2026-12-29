import { quantity } from './quantities'
import { matchup, heatColors, tapSize } from './design'
import { PlayerLink } from './PlayerLink'
import { tr, phrase } from './language'
import {
  useId,
  useMemo,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  Handshake,
  Swords,
  Zap,
  Pause,
  Play,
  SkipForward,
} from 'lucide-react'
import { name, pretty, type Game, type Group, type Player } from './display.js'
import { carry, record, outcome, type Stats } from '../shared/stats.js'
import { useVisible } from './Theatre'
import { Tabs } from './ui.js'

export type Versus = { a: string; b: string; partners: boolean }
type GridProps = {
  g: Group
  games: Game[]
  members: Player[]
  value: Versus
  select: (value: Versus) => void
  afterComparison?: (pair: Versus) => ReactNode
  paused?: boolean
  inApp?: boolean
}

function lineLabel(a: string, b: string, r: Stats, partners: boolean) {
  const suffix = r.total
    ? r.wins +
      (r.wins === 1 ? ' ' + tr('win,') + ' ' : ' ' + tr('wins,') + ' ') +
      r.losses +
      (r.losses === 1 ? ' ' + tr('loss,') + ' ' : ' ' + tr('losses,') + ' ') +
      r.draws +
      (r.draws === 1 ? ' ' + tr('draw') : ' ' + tr('draws'))
    : tr('no matches')
  return a + (partners ? ' ' + tr('with') + ' ' : ' ' + tr('against') + ' ') + b + ', ' + suffix
}
// Draw each win at its actual position in the list of meetings. A draw advances
// the x axis but neither side's victory count.
function meetings(r: Stats) {
  let a = 0,
    b = 0
  return [
    { a, b },
    ...r.played.map((m) => {
      const result = outcome(m, r.id)
      if (result === 'W') a++
      if (result === 'L') b++
      return { a, b }
    }),
  ]
}
function FightChart({
  g,
  a,
  b,
  r,
  left,
  right,
  path,
  at,
  seek,
  playing,
  toggle,
}: {
  g: Group
  a: string
  b: string
  r: Stats
  left: string
  right: string
  path: ReturnType<typeof meetings>
  at: number
  seek: (n: number | null) => void
  playing: boolean
  toggle: () => void
}) {
  const id = useId().replaceAll(':', '')
  const transient = useRef(false)
  const n = r.total
  const x = (i: number) => 6 + (388 * i) / n
  const y = (v: number) => 97 - (88 * v) / Math.max(r.wins, r.losses, 1)
  const m = r.played[at - 1]
  return (
    <div className="fight-chart">
      <div className="fight-head">
        <b>{tr('Wins over time')}</b>
        {n > 1 && (
          <div className="duel-control">
            <button
              aria-label={
                playing ? tr('Pause rivalry') : at === n ? tr('Replay rivalry') : tr('Play rivalry')
              }
              type="button"
              onClick={toggle}
            >
              {playing ? (
                <Pause size={14} fill="currentColor" />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              {playing ? tr('Pause') : at === n ? tr('Replay') : tr('Play')}
            </button>
            <button
              type="button"
              aria-label={tr('Latest meeting')}
              disabled={at === n}
              onClick={() => seek(null)}
            >
              <SkipForward size={15} />
            </button>
          </div>
        )}
      </div>
      <div className="fight-plot">
        <svg viewBox="0 0 400 104" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            {(['a', 'b'] as const).map((k) => (
              <linearGradient key={k} id={id + k} x2="0" y2="1">
                <stop stopColor={'var(--side-' + k + ')'} stopOpacity=".31" />
                <stop offset="1" stopColor={'var(--side-' + k + ')'} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {[9, 53, 97].map((h) => (
            <path
              key={h}
              d={'M6 ' + h + 'H394'}
              stroke={matchup.grid}
              strokeDasharray="3 5"
              strokeWidth="1"
            />
          ))}
          {(['b', 'a'] as const).map((k) => {
            const d = path
              .slice(0, at + 1)
              .map((p, i) => (i ? 'L' : 'M') + x(i) + ',' + y(p[k]))
              .join(' ')
            return (
              <g key={k} fill={'var(--side-' + k + ')'}>
                <path d={d + ' L' + x(at) + ',97H6Z'} fill={'url(#' + id + k + ')'} />
                <path
                  d={d}
                  pathLength="1"
                  className="win-line"
                  stroke={'var(--side-' + k + ')'}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  cx={x(at)}
                  cy={y(path[at][k])}
                  r={k === 'b' ? 6.9 : 5}
                  stroke={matchup.outline}
                  strokeWidth="2"
                />
              </g>
            )
          })}
          <path
            d={'M' + x(at) + ' 3 V98'}
            stroke={matchup.marker}
            strokeWidth="1.1"
            strokeDasharray="3 4"
          />
        </svg>
        <input
          type="range"
          min="1"
          max={n}
          step="1"
          value={at}
          aria-label={tr('Meeting in rivalry history')}
          aria-valuetext={
            pretty(m.day) + ', ' + left + ' ' + path[at].a + ', ' + right + ' ' + path[at].b
          }
          onChange={(e) => {
            transient.current = false
            seek(+e.target.value)
          }}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' && !playing && e.buttons === 0) {
              transient.current = true
              const box = e.currentTarget.getBoundingClientRect()
              seek(Math.round(((e.clientX - box.left) * n) / box.width))
            }
          }}
          onMouseLeave={() => {
            if (transient.current) {
              transient.current = false
              seek(null)
            }
          }}
        />
      </div>
      <div className="fight-kicker">
        <span>{pretty(m.day)}</span>
        <b>
          <i />
          <PlayerLink group={g} id={a} /> {path[at].a}
        </b>
        <b>
          <i />
          <PlayerLink group={g} id={b} /> {path[at].b}
        </b>
      </div>
    </div>
  )
}
function FaceCard({
  g,
  games,
  duel,
  paused,
}: {
  g: Group
  games: Game[]
  duel: Versus
  paused: boolean
}) {
  const { a, b, partners } = duel
  const results = useMemo(() => carry(games, a, b), [games, a, b])
  const r = useMemo(
    () => (partners ? results.pair : record(games, a, b, 'against')),
    [games, a, b, partners, results],
  )
  const left = name(g, a),
    right = name(g, b)
  const ref = useRef<HTMLDivElement>(null)
  const visible = useVisible(ref)
  const path = useMemo(() => meetings(r), [r])
  const [meeting, move] = useState<number | null>(null)
  const [playing, setPlay] = useState(false)
  const at = Math.max(0, Math.min(meeting ?? r.total, r.total))
  const back = at < r.total
  const { a: one, b: two } = path[at]
  function seek(n: number | null) {
    setPlay(false)
    move(n === null ? null : Math.max(1, n))
  }
  function toggle() {
    if (!back) move(1)
    setPlay((v) => !v)
  }
  useEffect(() => {
    if (!playing || paused || !visible) return
    if (!back) {
      setPlay(false)
      move(null)
      return
    }
    const delay = Math.max(230, Math.min(800, 8900 / r.total))
    const timer = setTimeout(() => move(at + 1), delay)
    return () => clearTimeout(timer)
  }, [playing, at, r.total, paused, visible, back])
  const verdict = () => {
    if (!r.total) return partners ? tr('Never teamed up') : tr('Still to meet')
    if (partners) return tr('{0}% win rate', r.rate)
    if (one === two) return tr('All square')
    if (back) {
      const before = path[at - 1]
      return (
        <>
          <PlayerLink group={g} id={one > two ? a : b} />
          {before.a === before.b ? ' ' + tr('takes the lead') : tr(' leads by {0}', Math.abs(one - two))}
        </>
      )
    }
    if (Math.abs(r.streak) >= 3)
      return phrase(
        '{0} on a {1}-win run',
        <PlayerLink group={g} id={r.streak > 0 ? a : b} />,
        Math.abs(r.streak),
      )
    return phrase(
      '{0} leads by {1}',
      <PlayerLink group={g} id={r.wins > r.losses ? a : b} />,
      Math.abs(r.wins - r.losses),
    )
  }
  return (
    <div ref={ref} className={'face-card' + (partners ? ' mates' : '')}>
      <div className="fight-banner">
        <div className="fight-label">{partners ? tr('Partner chemistry') : tr('Head-to-head')}</div>
        <div className="fight-pair">
          {[a, b].map((pid, i) => (
            <div key={i + pid} className="fight-person">
              <PlayerLink group={g} id={pid} size={118} faceOnly />
              <b>
                <PlayerLink group={g} id={pid} />
              </b>
              {!partners && <strong key={i ? two : one}>{i ? two : one}</strong>}
            </div>
          ))}
          <span className="vs-stamp">{partners ? '&' : 'VS'}</span>
        </div>
        {partners && (
          <strong className="duet-score">
            {r.wins} <small>{phrase('{0} together', r.wins === 1 ? tr('win') : tr('wins'))}</small>
          </strong>
        )}
      </div>
      <div className="fight-footer">
        <div key={a + b + partners} className="fight-summary">
          <span>
            <Zap size={17} fill="currentColor" />
            {verdict()}
          </span>
          <small>
            {back
              ? tr('Match {0} of {1}', at, r.total)
              : r.total + (r.total === 1 ? ' ' + tr('match') : ' ' + tr('matches'))}
            {!back && r.draws ? ' · ' + quantity('{0} draws', r.draws) : ''}
          </small>
        </div>
        {!r.total ? (
          <p>{tr('Pick a different square to explore the results so far.')}</p>
        ) : partners ? (
          <div className="lift-chart">
            <div className="fight-head">
              <b>{tr('Who’s carrying who?')}</b>
              <span>
                {!results.enough
                  ? tr('Too early to call')
                  : results.carrier
                    ? phrase('{0} takes it!', <PlayerLink group={g} id={results.carrier} />)
                    : tr('A team effort')}
              </span>
            </div>
            <div className="lift-bars">
              {[r, results.apartA, results.apartB].map((s, i) => (
                <div key={i}>
                  <span>
                    {i === 0
                      ? tr('Together')
                      : phrase('{0} apart', <PlayerLink group={g} id={i === 1 ? a : b} />)}
                  </span>
                  <div>
                    <i style={{ width: s.rate + '%' }} />
                  </div>
                  <b>{s.total ? s.rate + '%' : '—'}</b>
                </div>
              ))}
            </div>
            <small>{tr('Win rates as a pair and with other partners.')}</small>
          </div>
        ) : (
          <FightChart
            r={r}
            g={g}
            a={a}
            b={b}
            left={left}
            right={right}
            path={path}
            at={at}
            seek={seek}
            playing={playing}
            toggle={toggle}
          />
        )}
      </div>
    </div>
  )
}

const palette = heatColors
const bands = (r: Stats) =>
  r.total
    ? palette[
        r.rate < 25
          ? 0
          : r.rate < 40
            ? 1
            : r.rate < 50
              ? 2
              : r.rate === 50
                ? 3
                : r.rate < 60
                  ? 4
                  : r.rate < 75
                    ? 5
                    : 6
      ]
    : ''
export function RivalryGrid({
  g,
  games,
  members,
  value,
  select,
  afterComparison,
  paused = false,
  inApp = false,
}: GridProps) {
  const { a, b, partners } = value
  const [preview, previewPair] = useState<Versus>()
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const aiming = useRef('')
  function clearPreview() {
    aiming.current = ''
    clearTimeout(pending.current)
    previewPair(undefined)
  }
  useEffect(() => () => clearTimeout(pending.current), [])
  const hovered = preview && preview.partners === partners ? preview : value
  const [pageSize, resize] = useState(8)
  const [page, setPage] = useState(() =>
    Math.max(0, Math.floor(members.findIndex((m) => m.id === b) / pageSize)),
  )
  const pages = Math.ceil(members.length / pageSize)
  useEffect(() => {
    // Player selectors and the top-pairs list can pick an opponent on another page.
    const index = members.findIndex((p) => p.id === b)
    setPage((previous) => {
      const start = Math.max(0, Math.min(previous * pageSize, members.length - pageSize))
      return previous < pages && index >= start && index < start + pageSize
        ? previous
        : Math.max(0, Math.floor(index / pageSize))
    })
  }, [b, pageSize, members.length, pages])
  const offset = Math.min(Math.max(0, members.length - pageSize), Math.min(page, pages - 1) * pageSize)
  const cols = members.slice(offset, offset + pageSize)
  const focusRef = useRef<HTMLTableElement>(null)
  useLayoutEffect(() => {
    const table = focusRef.current
    if (!table) return
    const fit = (width: number) => {
      if (!width) return
      // The two grids have different player labels. Budget for those and
      // the actual gaps before deciding how many columns to show.
      const gap = parseFloat(getComputedStyle(table).borderSpacing)
      const label = table.rows[0]?.cells[0]?.getBoundingClientRect().width ?? tapSize
      const columns = Math.floor((width - label - gap * 2) / (tapSize + gap))
      resize(Math.max(1, Math.min(8, columns)))
    }
    // Reserve space for column paging before the first scroll on a small phone.
    fit(table.getBoundingClientRect().width)
    if (!window.ResizeObserver) return
    const observe = new ResizeObserver(([entry]) => fit(entry.contentRect.width))
    observe.observe(table)
    return () => observe.disconnect()
  }, [inApp])
  const values = useMemo(
    () =>
      members.map((p) =>
        members.map((q) => (p === q ? null : record(games, p.id, q.id, partners ? 'with' : 'against'))),
      ),
    [games, members, partners],
  )
  const first = cols.some((p) => p.id === b) ? b : (cols.find((p) => p.id !== a)?.id ?? cols[0]?.id)
  const row =
    members.find((p) => p.id === a && p.id !== first)?.id || members.find((p) => p.id !== first)?.id
  function keyMove(e: KeyboardEvent<HTMLButtonElement>, i: number, j: number) {
    const dr = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    const dc = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    if (!dr && !dc) return
    e.preventDefault()
    const t = focusRef.current
    if (!t) return
    let x = i + dr,
      y = j + dc
    if (x === y + offset) {
      x += dr
      y += dc
    }
    if (x < 0 || y < 0 || x >= members.length || y >= cols.length) return
    const next = t.rows[x + 1]?.cells[y + 1]?.querySelector('button')
    if (next) {
      next.focus()
      next.click()
    }
  }
  return (
    <div className={'duel-layout' + (inApp ? ' detailed-matrix' : '')}>
      <div className={'duel-table' + (inApp ? ' card' : '')}>
        <div className="matrix-tools">
          {inApp && (
            <h2>
              <Grid3x3 />
              {tr('Win rates')}
            </h2>
          )}
          <div className="grid-switch">
            <Tabs
              label={tr('Grid mode')}
              value={partners ? 'partners' : 'rivals'}
              options={[
                ['rivals', tr('Rivals')],
                ['partners', tr('Partners')],
              ]}
              onChange={(tab) => {
                clearPreview()
                select({ a, b, partners: tab === 'partners' })
              }}
            />
            <div>
              <Grid3x3 size={17} />
              {tr('Win % · Matches')}
            </div>
          </div>
        </div>
        {pages > 1 && (
          <div className="grid-pages">
            <button
              aria-label={tr('Previous columns')}
              onClick={() => {
                clearPreview()
                setPage((page + pages - 1) % pages)
              }}
            >
              <ChevronLeft size={19} />
            </button>
            <b>{phrase('Players {0}–{1} of {2}', offset + 1, offset + cols.length, members.length)}</b>
            <button
              aria-label={tr('Next columns')}
              onClick={() => {
                clearPreview()
                setPage((page + 1) % pages)
              }}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        )}
        <table className="heat-table" ref={focusRef} onMouseLeave={clearPreview}>
          <caption className="sr">
            {phrase(
              '{0}. Choose a square or use the arrow keys to compare.',
              partners
                ? tr('Wins as partners')
                : tr('Wins for the row player against the column player'),
            )}
          </caption>
          <thead>
            <tr>
              <th scope="col">
                {partners ? <Handshake /> : <Swords />}
                <span className="sr">{tr('Player')}</span>
              </th>
              {cols.map((q) => (
                <th key={q.id} scope="col" className={q.id === hovered.b ? 'aim-col' : ''}>
                  {inApp ? (
                    <b>
                      <PlayerLink group={g} id={q.id} size={33} />
                    </b>
                  ) : (
                    <PlayerLink group={g} id={q.id} size={33} faceOnly />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((p, i) => (
              <tr key={p.id}>
                <th scope="row" className={p.id === hovered.a ? 'aim-row' : ''}>
                  <div>
                    {!inApp && <PlayerLink group={g} id={p.id} size={33} faceOnly />}
                    <b>
                      <PlayerLink group={g} id={p.id} size={inApp ? 33 : 0} />
                    </b>
                  </div>
                </th>
                {cols.map((q, j) => {
                  const r = values[i][offset + j]
                  if (!r)
                    return (
                      <td key={q.id}>
                        <div className="no-pair">·</div>
                      </td>
                    )
                  const hot = p.id === hovered.a && q.id === hovered.b
                  const pinned = p.id === a && q.id === b
                  const range = p.id === hovered.a || q.id === hovered.b
                  const pick = { a: p.id, b: q.id, partners }
                  return (
                    <td key={q.id} className={hot ? 'picked' : range ? 'cross' : ''}>
                      <button
                        type="button"
                        tabIndex={p.id === row && q.id === first ? 0 : -1}
                        aria-label={
                          lineLabel(p.courtName ?? p.name, q.courtName ?? q.name, r, partners) +
                          (r.total ? ' · ' + r.rate + '% · ' + quantity('{0} matches', r.total) : '')
                        }
                        aria-pressed={pinned}
                        className={r.total ? 'heat-cell' : 'heat-cell empty'}
                        style={{ '--cell': bands(r), '--n': i + j } as CSSProperties}
                        data-band={r.total ? Math.min(5, Math.floor(r.rate / 17)) : undefined}
                        onKeyDown={(e) => keyMove(e, i, j)}
                        onPointerMove={(e) => {
                          // Scrolling the grid under a stationary cursor fires pointerenter.
                          // Only moving the mouse should override a pinned comparison.
                          const cell = i + '/' + (offset + j)
                          if (
                            e.pointerType !== 'mouse' ||
                            e.buttons !== 0 ||
                            aiming.current === cell ||
                            !matchMedia('(hover: hover)').matches ||
                            (e.movementX === 0 && e.movementY === 0)
                          )
                            return
                          clearTimeout(pending.current)
                          aiming.current = cell
                          if (pinned) previewPair(undefined)
                          else pending.current = setTimeout(() => previewPair(pick), 95)
                        }}
                        onPointerLeave={() => {
                          clearTimeout(pending.current)
                          aiming.current = ''
                        }}
                        onClick={() => {
                          clearPreview()
                          select(pick)
                        }}
                      >
                        {r.total ? (
                          <>
                            <span>{r.rate}%</span>
                            <small>{r.total}</small>
                          </>
                        ) : (
                          '–'
                        )}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="matrix-note">
          <span>{partners ? tr('As partners') : tr('Row wins vs column')}</span>
          <span aria-label={tr('Colour shows win rate')}>
            <b>0%</b>
            {inApp ? (
              <span className="heat-legend">
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <i key={n} data-band={n} />
                ))}
              </span>
            ) : (
              <i />
            )}
            <b>100%</b>
          </span>
        </div>
      </div>
      <FaceCard
        key={hovered.a + '-' + hovered.b + '-' + hovered.partners}
        g={g}
        games={games}
        duel={hovered}
        paused={paused}
      />
      {afterComparison?.(hovered)}
      <span aria-live="polite" className="sr">
        {lineLabel(name(g, a), name(g, b), record(games, a, b, partners ? 'with' : 'against'), partners)}
      </span>
    </div>
  )
}
