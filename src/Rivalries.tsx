import {
  useId,
  useMemo,
  useState,
  useRef,
  useEffect,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { ChevronLeft, ChevronRight, Grid3x3, Handshake, Swords, Zap } from 'lucide-react'
import { name, player, pretty, type Game, type Group, type Player } from '../shared/model.js'
import { carry, record, outcome, type Stats } from '../shared/stats.js'
import { Avatar, Tabs } from './ui.js'

export type Versus = { a: string; b: string; partners: boolean }
type GridProps = {
  g: Group
  games: Game[]
  members: Player[]
  value: Versus
  select: (value: Versus) => void
}

function lineLabel(a: string, b: string, r: Stats, partners: boolean) {
  const suffix = r.total
    ? r.wins + ' wins, ' + r.losses + ' losses, ' + r.draws + ' draws'
    : 'no matches'
  return a + (partners ? ' with ' : ' against ') + b + ', ' + suffix
}
// Draw each win at its actual position in the list of meetings. A draw advances
// the x axis but neither side's victory count.
function FightChart({ r, left, right }: { r: Stats; left: string; right: string }) {
  const id = useId().replaceAll(':', '')
  const path = useMemo(() => {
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
  }, [r])
  const [hover, seek] = useState<number | null>(null)
  const n = r.total
  if (!n) return null
  const at = Math.max(1, Math.min(n, hover ?? n))
  const x = (i: number) => 6 + (388 * i) / n
  const y = (v: number) => 97 - (88 * v) / Math.max(r.wins, r.losses, 1)
  const m = r.played[at - 1]
  const leader =
    path[at].a === path[at].b ? 'All square' : (path[at].a > path[at].b ? left : right) + ' ahead'
  return (
    <div className="fight-chart">
      <div className="fight-head">
        <b>Wins over time</b>
        <span>{leader}</span>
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
              stroke="#ffffff30"
              strokeDasharray="3 5"
              strokeWidth="1"
            />
          ))}
          {(['b', 'a'] as const).map((k) => {
            const d = path.map((p, i) => (i ? 'L' : 'M') + x(i) + ',' + y(p[k])).join(' ')
            return (
              <g key={k} fill={'var(--side-' + k + ')'}>
                <path d={d + ' L394,97H6Z'} fill={'url(#' + id + k + ')'} />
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
                  stroke="#111420"
                  strokeWidth="2"
                />
              </g>
            )
          })}
          <path d={'M' + x(at) + ' 3 V98'} stroke="#ffffff86" strokeWidth="1.1" strokeDasharray="3 4" />
        </svg>
        <input
          type="range"
          min="1"
          max={n}
          step="1"
          value={at}
          aria-label="Meeting in rivalry history"
          aria-valuetext={
            pretty(m.day) + ', ' + left + ' ' + path[at].a + ', ' + right + ' ' + path[at].b
          }
          onChange={(e) => seek(+e.target.value)}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse') {
              const box = e.currentTarget.getBoundingClientRect()
              seek(Math.round(((e.clientX - box.left) * n) / box.width))
            }
          }}
          onMouseLeave={() => seek(null)}
        />
      </div>
      <div className="fight-kicker">
        <span>{pretty(m.day)}</span>
        <b>
          <i />
          {left} {path[at].a}
        </b>
        <b>
          <i />
          {right} {path[at].b}
        </b>
      </div>
    </div>
  )
}
function FaceCard({ g, games, duel }: { g: Group; games: Game[]; duel: Versus }) {
  const { a, b, partners } = duel
  const results = useMemo(() => carry(games, a, b), [games, a, b])
  const r = useMemo(
    () => (partners ? results.pair : record(games, a, b, 'against')),
    [games, a, b, partners, results],
  )
  const left = name(g, a),
    right = name(g, b)
  const verdict = () => {
    if (!r.total) return partners ? 'Never teamed up' : 'Still to meet'
    if (partners) return r.rate + '% win rate'
    if (r.wins === r.losses) return 'All square'
    if (Math.abs(r.streak) >= 3)
      return name(g, r.streak > 0 ? a : b) + ' on a ' + Math.abs(r.streak) + '-win run'
    return (r.wins > r.losses ? left : right) + ' leads by ' + Math.abs(r.wins - r.losses)
  }
  return (
    <div className={'face-card' + (partners ? ' mates' : '')}>
      <div className="fight-banner">
        <div className="fight-label">{partners ? 'Partner chemistry' : 'Head-to-head'}</div>
        <div className="fight-pair">
          {[a, b].map((pid, i) => (
            <div key={i + pid} className="fight-person">
              <Avatar p={player(g, pid)} size={118} decorative />
              <b>{name(g, pid)}</b>
              {!partners && <strong>{i ? r.losses : r.wins}</strong>}
            </div>
          ))}
          <span className="vs-stamp">{partners ? '&' : 'VS'}</span>
        </div>
        {partners && (
          <strong className="duet-score">
            {r.wins} <small>{r.wins === 1 ? 'win' : 'wins'} together</small>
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
            {r.total} {r.total === 1 ? 'match' : 'matches'}
            {r.draws ? ' · ' + r.draws + ' drawn' : ''}
          </small>
        </div>
        {!r.total ? (
          <p>Pick a different square to explore the results so far.</p>
        ) : partners ? (
          <div className="lift-chart">
            <div className="fight-head">
              <b>Who’s carrying who?</b>
              <span>
                {!results.enough
                  ? 'Too early to call'
                  : results.carrier
                    ? name(g, results.carrier) + ' takes it!'
                    : 'A team effort'}
              </span>
            </div>
            <div className="lift-bars">
              {[r, results.apartA, results.apartB].map((s, i) => (
                <div key={i}>
                  <span>{['Together', left + ' apart', right + ' apart'][i]}</span>
                  <div>
                    <i style={{ width: s.rate + '%' }} />
                  </div>
                  <b>{s.total ? s.rate + '%' : '—'}</b>
                </div>
              ))}
            </div>
            <small>Win rates as a pair and with other partners.</small>
          </div>
        ) : (
          <FightChart key={a + b} r={r} left={left} right={right} />
        )}
      </div>
    </div>
  )
}

const palette = ['#ff885f', '#ffa578', '#ffcb9d', '#e7dbc8', '#b9e6b4', '#a8f897', '#d1ff36']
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
const pageSize = 8
export function RivalryGrid({ g, games, members, value, select }: GridProps) {
  const { a, b, partners } = value
  const [preview, previewPair] = useState<Versus>()
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  function clearPreview() {
    clearTimeout(pending.current)
    previewPair(undefined)
  }
  useEffect(() => () => clearTimeout(pending.current), [])
  const hovered = preview && preview.partners === partners ? preview : value
  const [page, setPage] = useState(() =>
    Math.max(0, Math.floor(members.findIndex((m) => m.id === b) / pageSize)),
  )
  const pages = Math.ceil(members.length / pageSize)
  useEffect(() => {
    // Player selectors and the top-pairs list can pick an opponent on another page.
    setPage(Math.max(0, Math.floor(members.findIndex((p) => p.id === b) / pageSize)))
  }, [b])
  const offset = Math.min(page, pages - 1) * pageSize
  const cols = members.slice(offset, offset + pageSize)
  const focusRef = useRef<HTMLTableElement>(null)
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
    const next = t.rows[x + 1]?.cells[y + 1]?.querySelector('button')
    if (next) {
      next.focus()
      next.click()
    }
  }
  return (
    <div className="duel-layout">
      <div className="duel-table">
        <div className="grid-switch">
          <Tabs
            label="Grid mode"
            value={partners ? 'partners' : 'rivals'}
            options={[
              ['rivals', 'Rivals'],
              ['partners', 'Partners'],
            ]}
            onChange={(tab) => {
              clearPreview()
              select({ a, b, partners: tab === 'partners' })
            }}
          />
          <div>
            <Grid3x3 size={17} />
            {partners ? 'Pair wins' : 'Head-to-head'}
          </div>
        </div>
        {pages > 1 && (
          <div className="grid-pages">
            <button
              aria-label="Previous columns"
              onClick={() => {
                clearPreview()
                setPage((page + pages - 1) % pages)
              }}
            >
              <ChevronLeft size={19} />
            </button>
            <b>
              Players {offset + 1}–{offset + cols.length} of {members.length}
            </b>
            <button
              aria-label="Next columns"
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
            {partners ? 'Wins as partners' : 'Wins for the row player against the column player'}. Choose
            a square or use the arrow keys to compare.
          </caption>
          <thead>
            <tr>
              <th scope="col">
                {partners ? <Handshake /> : <Swords />}
                <span className="sr">Player</span>
              </th>
              {cols.map((q) => (
                <th key={q.id} scope="col" className={q.id === hovered.b ? 'aim-col' : ''}>
                  <Avatar p={q} size={33} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((p, i) => (
              <tr key={p.id}>
                <th scope="row" className={p.id === hovered.a ? 'aim-row' : ''}>
                  <div>
                    <Avatar p={p} size={33} />
                    <b>{p.name}</b>
                  </div>
                </th>
                {cols.map((q, j) => {
                  const r = values[i][offset + j]
                  if (!r)
                    return (
                      <td key={q.id}>
                        <div className="no-pair">/</div>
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
                        aria-label={lineLabel(p.name, q.name, r, partners)}
                        aria-pressed={pinned}
                        className={r.total ? 'heat-cell' : 'heat-cell empty'}
                        style={{ '--cell': bands(r), '--n': i + j } as CSSProperties}
                        onKeyDown={(e) => keyMove(e, i, j)}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') {
                            clearTimeout(pending.current)
                            pending.current = setTimeout(() => previewPair(pick), 95)
                          }
                        }}
                        onClick={() => {
                          clearPreview()
                          select(pick)
                        }}
                      >
                        {r.total ? r.wins : '–'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="matrix-note">
          <span>{partners ? 'Wins together' : 'Row wins vs column'}</span>
          <span aria-label="Colour shows win rate">
            <b>0%</b>
            <i />
            <b>100%</b>
          </span>
        </div>
      </div>
      <FaceCard g={g} games={games} duel={hovered} />
      <span aria-live="polite" className="sr">
        {lineLabel(name(g, a), name(g, b), record(games, a, b, partners ? 'with' : 'against'), partners)}
      </span>
    </div>
  )
}
