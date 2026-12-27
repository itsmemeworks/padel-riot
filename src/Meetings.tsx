import { quantity } from './quantities'
import { type KeyboardEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { type Game, type Player, counts, name, names, player } from './display'
import { side } from '../shared/rotation'
import { record, outcome, percent, type Stats as Line } from '../shared/stats'
import { series } from '../shared/season'
import { useClub } from './context'
import { tr } from './language'
import { Avatar, Ball, Stack, Tabs } from './ui'
import { PlayerLink } from './PlayerLink'
import { NightCourt } from './NightCourt'
import { Scrub, usePlayback } from './RaceTrack'
import { StatsPage, Faces, GameRows, useBook } from './StatsDesk'
import type { Answer } from './StatProof'
import './meetings.css'

type Pair = [string, string]
export const both = (a: string, b: string): Pair => [a, b]
export function useSelection() {
  const { me, path } = useClub()
  const { members } = useBook()
  const ids = members.map((p) => p.id)
  const [, , x, y] = path.split('/')
  const [choice, pick] = useState<Pair>(both(x, y))
  const a = ids.includes(choice[0]) ? choice[0] : ids.includes(me) ? me : ids[0]
  const b = choice[1] !== a && ids.includes(choice[1]) ? choice[1] : (ids.find((v) => v !== a) ?? '')
  return { a, b, ids, pick, explicit: a === choice[0] && b === choice[1] }
}
export function useBoxWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, update] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const resize = () => update(el.clientWidth)
    const r = new ResizeObserver(resize)
    r.observe(el)
    resize()
    return () => r.disconnect()
  }, [])
  return [ref, width] as const
}
export function useReturnToAnswer() {
  const { quiet } = useClub()
  return (to = 'h1') => {
    const dest = document.querySelector<HTMLElement>('.questions ' + to)
    if (!dest) return
    const s = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    requestAnimationFrame(() => {
      if (!dest.isConnected) return
      dest.tabIndex = -1
      dest.focus({ preventScroll: true })
      dest.scrollIntoView({ behavior: quiet || s ? 'instant' : 'smooth', block: 'start' })
    })
  }
}

// Each match contributes four directed partner records or eight directed
// opponent records. A 24-player matrix doesn't need 576 history scans.
export function countMeetings(games: Game[], together: boolean) {
  const pairs = new Map<string, { wins: number; total: number }>()
  for (const m of games) {
    if (!m.score || m.cancelled) continue
    const winner = counts(m.score).winner
    for (const a of m.slots)
      for (const b of m.slots) {
        const s = side(m, a)
        if (a === b || (s === side(m, b)) !== together) continue
        const key = a + '/' + b
        const value = pairs.get(key) ?? { wins: 0, total: 0 }
        value.total++
        if (s === winner) value.wins++
        pairs.set(key, value)
      }
  }
  return pairs
}
export function shade(w: number, n: number) {
  const r = (w * 100) / n
  return !n
    ? ''
    : r < 30
      ? 'orange'
      : r < 45
        ? 'grid-low'
        : r <= 55
          ? 'grid-even'
          : r <= 70
            ? 'grid-high'
            : 'lime'
}
export function Matrix({
  together = false,
  selected,
  pick,
}: {
  together?: boolean
  selected?: Pair
  pick: (v: Pair) => void
}) {
  const { g } = useClub()
  const { members, games } = useBook()
  const [ref, w] = useBoxWidth()
  const list = members.map((p) => p.id)
  const cell = useMemo(() => countMeetings(games, together), [games, together])
  const [left, setLeft] = useState(0)
  const [scale, zoom] = useState(16)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() =>
      zoom(parseFloat(getComputedStyle(document.documentElement).fontSize)),
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  const min = Math.max(44, scale * 1.93)
  const width = Math.min(10, Math.max(1, Math.floor(((w || 355) - min - 3) / (min + 3))))
  const per = Math.min(width, list.length)
  const from = Math.min(left, Math.max(0, list.length - per))
  const columns = list.slice(from, from + per)
  const cmd = (row: number, col: number) =>
    ref.current?.querySelector<HTMLButtonElement>('[data-cell="' + row + '/' + col + '"]')
  function move(e: KeyboardEvent, row: number, col: number) {
    const dr = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    const dc = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    if (!dr && !dc) return
    e.preventDefault()
    do {
      row += dr
      col += dc
    } while (row === col)
    if (row < 0 || col < 0 || row >= list.length || col >= list.length) return
    if (col < from) setLeft(col)
    if (col >= from + per) setLeft(col + 1 - per)
    requestAnimationFrame(() => cmd(row, col)?.focus())
  }
  const profile = (p: Player, head = false) => (
    <PlayerLink
      id={p.id}
      faceOnly
      className={head ? 'matrix-head' : 'matrix-side'}
      key={(head ? 'c' : 'r') + p.id}
    >
      <Avatar p={p} size={head ? 31 : 28} decorative />
      {head && <small>{name(g, p.id)}</small>}
    </PlayerLink>
  )
  const label = together ? tr('Win rate together') : tr('Win rate of the row against the column')
  return (
    <section className="night-panel matrix-wrap">
      {per < list.length && (
        <div className="q-line spread">
          <button
            type="button"
            className="q-tool"
            disabled={from === 0}
            onClick={() => setLeft(Math.max(0, from - per))}
            aria-label={tr('Previous')}
          >
            <ChevronLeft />
          </button>
          <b aria-live="polite">{tr('{0} of {1}', from + 1 + '–' + (from + per), list.length)}</b>
          <button
            type="button"
            className="q-tool"
            disabled={from + per >= list.length}
            onClick={() => setLeft(Math.min(list.length - per, from + per))}
            aria-label={tr('Next')}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <div ref={ref} className="win-grid">
        <table aria-label={label}>
          <thead>
            <tr>
              <td />
              {columns.map((id) => (
                <th key={id} scope="col">
                  {profile(player(g, id)!, true)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((p, i) => (
              <tr key={p.id}>
                <th scope="row">{profile(p)}</th>
                {columns.map((b, k) => {
                  const a = p.id
                  const key = a + '/' + b
                  if (a === b) return <td key={key} className="no-cell" />
                  const tally = cell.get(key)
                  const value = tally ? percent(tally.wins, tally.total) : 0
                  const x = name(g, a),
                    y = name(g, b)
                  const on =
                    !!selected &&
                    ((a === selected[0] && b === selected[1]) ||
                      (together && a === selected[1] && b === selected[0]))
                  return (
                    <td key={key}>
                      <button
                        type="button"
                        aria-pressed={on}
                        data-cell={i + '/' + (from + k)}
                        data-shade={tally ? shade(tally.wins, tally.total) : ''}
                        className="win-cell"
                        aria-label={
                          tally
                            ? (together ? tr('{0} with {1}', x, y) : tr('{0} against {1}', x, y)) +
                              ': ' +
                              value +
                              '%, ' +
                              (tally.total === 1 ? tr('1 match') : quantity('{0} matches', tally.total))
                            : tr('{0} and {1}: never', x, y)
                        }
                        onKeyDown={(e) => move(e, i, from + k)}
                        onClick={() => pick(both(a, b))}
                      >
                        {tally ? (
                          <>
                            <span className="night-number">{value}</span> <small>{tally.total}</small>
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
      </div>
      <div className="q-line q-note">
        {together
          ? tr('Win %, and matches together')
          : tr('Read across: the row’s win % against the column, and meetings')}
        <span className="q-line grid-key" aria-hidden>
          {[0, 33, 50, 60, 80].map((n) => (
            <i key={n} data-shade={shade(n, 100)} />
          ))}
        </span>
        {tr('losing to winning')}
      </div>
    </section>
  )
}
const levels = (n: number) => Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2)
function pile(tally: number) {
  const slots: [number, number][] = []
  let left = tally
  for (let row = 0; left > 0; row++) {
    const count = Math.min(levels(tally) - row, left)
    for (let col = 0; col < count; col++) slots.push([col - (count - 1) / 2, row])
    left -= count
  }
  return slots
}
export function StandOff({
  left,
  right,
  winners,
  max,
}: {
  left: string[]
  right: string[]
  winners: number[]
  max?: number
}) {
  const { g, dark, me } = useClub()
  const [ref, width] = useBoxWidth()
  const w = width || 340
  const hits = [0, 1, -1].map((s) => winners.flatMap((x, i) => (x === s ? [i] : [])))
  const size = Math.min(
    w * 0.064,
    (w * 0.41) / levels(Math.max(max ?? 1, hits[0].length, hits[1].length, hits[2].length, 1)),
  )
  const floor = w * (dark ? 0.118 : 0.112)
  const coin = Math.max(44, Math.round(Math.min(74, w * 0.155) * (left.length > 1 ? 0.72 : 1)))
  const height = Math.max(
    floor +
      levels(Math.max(1, max ?? Math.max(hits[0].length, hits[1].length))) * size * 0.84 +
      size * 0.16 +
      coin +
      46,
    w * (dark ? 0.53 : 0.4),
  )
  const summary =
    names(g, left, ' & ') + ' ' + hits[0].length + ', ' + names(g, right, ' & ') + ' ' + hits[1].length
  return (
    <div ref={ref} className="stand-off" style={{ height }} aria-label={summary} role="group">
      <div className="stand-art">
        <NightCourt camera="low" layout="empty" moment="court" />
      </div>
      {[left, right, []].map((team, s) => {
        const draws = s === 2
        const count = hits[s].length
        if (draws && !count) return null
        const group = pile(count)
        const r = draws ? Math.min(size, (w * 0.074) / Math.max(1, levels(count))) : size
        const x = w * [0.263, 0.727, 0.5][s]
        const h = count ? (group.at(-1)![1] + 1) * r * 0.84 + r * 0.16 : 0
        const label = team[0] === me && team.length === 1 ? tr('You') : names(g, team, ' & ')
        return (
          <div key={s}>
            {!draws && (
              <b className="night-number win-total" data-side={s}>
                {count}
              </b>
            )}
            {count > 0 && (
              <i
                className="pile-floor"
                style={{
                  left: x,
                  width: r * (levels(count) + 1),
                  height: r / 2,
                  bottom: floor - r * 0.24,
                }}
              />
            )}
            {group.map(([u, v], i) => (
              <span
                key={i}
                aria-hidden
                className="pile-drop"
                style={{
                  left: x + (u - 0.5) * r,
                  bottom: floor + v * r * 0.84,
                  width: r,
                  height: r,
                  animationDelay: Math.min(hits[s][i] * 60, 680) + 'ms',
                }}
              >
                <Ball size={r} />
              </span>
            ))}
            {!draws ? (
              <span className="net-pair" style={{ left: x, bottom: floor + h + 2 }}>
                <span>{label}</span>
                <span>
                  {team.map((id) => (
                    <PlayerLink id={id} key={id} faceOnly size={coin} />
                  ))}
                </span>
              </span>
            ) : (
              <small style={{ bottom: floor + h + 4 }} className="q-draws">
                {quantity('{0} draws', count)}
              </small>
            )}
          </div>
        )
      })}
    </div>
  )
}
function verdict(a: string, b: string, r: Line, me: string, who: (id: string) => string) {
  const label = (id: string) => (id === me ? tr('You') : who(id))
  if (!r.total) return tr('{0} and {1}. Never met.', label(a), label(b))
  if (r.total < 5) return tr('Early days')
  if (r.wins === r.losses) return tr('{0} and {1}. Dead level.', label(a), b === me ? tr('you') : who(b))
  const [x, y] = r.wins > r.losses ? [a, b] : [b, a]
  const lead = Math.abs(r.wins - r.losses)
  const owns = 100 * Math.max(r.wins, r.losses) >= 70 * r.total
  if (x === me)
    return owns
      ? tr('You own {0}.', who(y))
      : lead === 1
        ? tr('One up on {0}.', who(y))
        : tr('You’re ahead of {0}.', who(y))
  if (y === me)
    return owns
      ? tr('{0} owns you. Sorry.', who(x))
      : lead === 1
        ? tr('{0}’s one up on you.', who(x))
        : tr('{0}’s ahead of you.', who(x))
  return owns ? tr('{0} owns {1}.', who(x), who(y)) : tr('{0}’s ahead of {1}.', who(x), who(y))
}
export function SideList({ a, b, choose }: { a: string; b?: string; choose: (id: string) => void }) {
  const { members, games } = useBook(),
    { g, me } = useClub()
  const rows = useMemo(
    () =>
      members
        .filter((p) => p.id !== a)
        .map((p) => ({ p, r: record(games, a, p.id, 'against') }))
        .sort(
          (x, y) =>
            Number(!x.r.total) - Number(!y.r.total) ||
            y.r.wins - y.r.losses - (x.r.wins - x.r.losses) ||
            y.r.total - x.r.total,
        ),
    [members, a, games],
  )
  const peak = Math.max(4, ...rows.map(({ r }) => Math.abs(r.wins - r.losses)))
  return (
    <div className="night-panel flush k-list">
      {rows.map(({ p, r }) => {
        const d = r.wins - r.losses
        const decisive = Math.max(r.wins, r.losses) * 100 >= r.total * 70
        const sub = !r.total
          ? tr('Never met')
          : r.total < 5
            ? tr('Early days')
            : !d
              ? tr('Level')
              : d > 0
                ? decisive
                  ? tr('Yours')
                  : tr('{0} up', d)
                : decisive
                  ? tr('Not yours')
                  : tr('{0} down', -d)
        return (
          <button type="button" key={p.id} aria-pressed={p.id === b} onClick={() => choose(p.id)}>
            <Avatar p={p} size={34} decorative />
            <span>
              <b>{p.id === me ? tr('You') : name(g, p.id)}</b>
              <small>{sub}</small>
            </span>
            <i className="swing">
              <i data-losing={d < 0} style={{ width: (Math.abs(d) * 50) / peak + '%' }} />
            </i>
            <b className="night-number">{r.total ? r.wins + '–' + r.losses : '–'}</b>
          </button>
        )
      })}
    </div>
  )
}

export function Rivals() {
  const { a, b, ids, pick } = useSelection()
  const { g, me, go } = useClub()
  const { games, period } = useBook()
  const [view, show] = useState('two')
  const [ref, w] = useBoxWidth()
  const phone = w < 700
  const r = useMemo(() => record(games, a, b, 'against'), [games, a, b])
  const times = r.played
  const frame = usePlayback([period, a, b].join('/'), times.length)
  const win = useMemo(() => times.map((m) => outcome(m, a)), [a, times])
  const top = useReturnToAnswer()
  const last = win.at(-1)
  const who = (p: string) => (p === me ? tr('You') : name(g, p))
  const title = verdict(a, b, r, me, (id) => name(g, id))
  const lead = !r.total
    ? undefined
    : last === 'D'
      ? quantity('{0} meetings. The last one was a draw.', r.total)
      : quantity('{0} meetings. {1} took the last one.', r.total, who(last === 'W' ? a : b))
  const x = win[frame.i]
  const note = x === 'D' ? tr('Draw') : tr('{0} won', who(x === 'W' ? a : b))
  const select = ([first, second]: Pair) => {
    pick(both(first, second))
    show('two')
    if (phone) top()
  }
  const claim: Answer | undefined = r.total
    ? {
        kind: 'rivals',
        title: (f) => verdict(a, b, r, '', f),
        words: (f) => verdict(a, b, r, '', f) + ' ' + r.wins + '–' + r.losses,
        group: [a, b],
        focus: { type: 'rivals', scores: [r.wins, r.losses] },
        fact: quantity('{0} matches', r.total),
      }
    : undefined
  return (
    <div ref={ref} className="q-host">
      <StatsPage
        view="rivals"
        title={title}
        lead={lead}
        share={claim}
        empty={!games.length || !b}
        tools={
          phone && (
            <Tabs
              label={tr('Show')}
              value={view}
              onChange={show}
              options={[
                ['two', tr('One on one')],
                ['grid', tr('Everybody')],
              ]}
            />
          )
        }
      >
        <div className="q-split q-versus">
          <div className="q-col q-opponents">
            <div className="q-line spread">
              <b>{a === me ? tr('You against everybody') : tr('{0} against everybody', name(g, a))}</b>
              <button type="button" className="q-text" onClick={() => go('stats/teams')}>
                {tr('Whole pairs')}
              </button>
            </div>
            <Faces ids={ids} selected={a} pick={(id) => pick(both(id, id === b ? a : b))} detail />
            <SideList a={a} b={b} choose={(id) => select(both(a, id))} />
          </div>
          <div className="q-col q-meet">
            {(!phone || view === 'two') && (
              <>
                <StandOff
                  key={a + '/' + b}
                  left={[a]}
                  right={[b]}
                  winners={win.slice(0, frame.i + 1).map((x) => (x === 'D' ? -1 : x === 'W' ? 0 : 1))}
                  max={Math.max(r.wins, r.losses)}
                />
                {r.total ? (
                  <div className="night-panel q-innings">
                    <Scrub
                      frame={frame}
                      game={times[frame.i]}
                      label={tr('Go through the meetings')}
                      winner={note}
                      playLabel={tr('Play every meeting')}
                      caption={tr('Meeting {0} of {1}', frame.i + 1, times.length)}
                      colours={win.map((x) =>
                        x === 'D'
                          ? 'var(--pr-c-quiet)'
                          : x === 'W'
                            ? 'var(--pr-c-lime)'
                            : 'var(--pr-c-lilac)',
                      )}
                    />
                    <GameRows games={[times[frame.i]]} note={() => <b>{note}</b>} />
                  </div>
                ) : (
                  <div className="night-panel">
                    <b>{tr('Nothing to argue about')}</b>
                    <p className="q-note">
                      {tr(
                        '{0} and {1} haven’t been on opposite sides in this period. Give it a Thursday.',
                        who(a),
                        who(b),
                      )}
                    </p>
                  </div>
                )}
                <button type="button" className="q-text" onClick={() => go('stats/pair/' + a + '/' + b)}>
                  {tr('Together')} <ArrowLeftRight size={18} />
                </button>
              </>
            )}
            {(!phone || view === 'grid') && <Matrix pick={select} selected={both(a, b)} />}
          </div>
        </div>
      </StatsPage>
    </div>
  )
}
type Battle = ReturnType<typeof series>[number]
const edge = ({ line }: Battle) => Math.abs(line.wins - line.losses)
function order(q: Battle, me: string, swap: boolean) {
  const flip = q.right.includes(me) || (!q.left.includes(me) && q.line.losses > q.line.wins)
  return flip !== swap ? [q.right, q.left] : [q.left, q.right]
}
export function Scales({
  label,
  left,
  right,
  tone = 'lilac',
  second = 'court',
}: {
  label: string
  left: number
  right: number
  tone?: string
  second?: string
}) {
  const total = left + right
  return (
    <div className="q-divide">
      <small>{label}</small>
      <div className="q-line">
        <strong className="night-number" data-total>
          {left}
        </strong>
        <div>
          <i style={{ backgroundColor: 'var(--pr-c-' + tone + ')', flex: total ? left : 1 }} />
          <i style={{ backgroundColor: 'var(--pr-c-' + second + ')', flex: total ? right : 1 }} />
        </div>
        <strong className="night-number" data-total>
          {right}
        </strong>
      </div>
    </div>
  )
}
export function Teams() {
  const { g, go, me } = useClub()
  const { members, checked } = useBook()
  const [sort, choose] = useState('most')
  const [filter, who] = useState('')
  const [flip, set] = useState(false)
  const [selected, pick] = useState('')
  const [limit, more] = useState(10)
  const all = useMemo(() => series(checked), [checked])
  const rows = all.filter((x) => !filter || x.left.includes(filter) || x.right.includes(filter))
  if (sort === 'close') rows.sort((x, y) => edge(x) - edge(y) || y.line.total - x.line.total)
  if (sort === 'late') rows.sort((x, y) => y.line.played.at(-1)!.starts - x.line.played.at(-1)!.starts)
  const q = rows.find((x) => x.key === selected) ?? rows[0]
  const [l, r] = q ? order(q, me, flip) : [[], []]
  const line = q?.line
  const inverted = q && l === q.right
  const w = line ? (inverted ? line.losses : line.wins) : 0
  const lost = line ? (inverted ? line.wins : line.losses) : 0
  const claim = (f: (id: string) => string) =>
    w === lost ? tr('Nothing in it.') : tr('{0} have the edge.', (w > lost ? l : r).map(f).join(' & '))
  const reset = () => {
    pick('')
    set(false)
    more(10)
  }
  const up = useReturnToAnswer()
  return (
    <StatsPage
      view="teams"
      on="rivals"
      period={false}
      empty={!checked.length}
      title={q ? claim((id) => name(g, id)) : tr('Pair against pair')}
      lead={
        q
          ? all.length === 1 || q.line.total === 1
            ? tr('Line-ups {0} · Meetings {1}', all.length, q.line.total)
            : tr(
                '{0} different line-ups have met. These two pairs, {1} times.',
                all.length,
                q.line.total,
              )
          : undefined
      }
      share={
        q
          ? {
              kind: 'rivals',
              title: claim,
              group: [...l, ...r],
              focus: { type: 'teams', scores: [w, lost] },
              words: (f) => l.map(f).join(' & ') + ' ' + w + '–' + lost + ' ' + r.map(f).join(' & '),
              fact: w + '–' + lost,
            }
          : undefined
      }
    >
      <div className="q-split q-versus q-battles">
        <div className="q-col q-opponents">
          <Tabs
            label={tr('Order')}
            options={[
              ['most', tr('Most played')],
              ['close', tr('Closest')],
              ['late', tr('Latest')],
            ]}
            value={sort}
            onChange={(v) => {
              choose(v)
              reset()
            }}
          />
          <Faces
            ids={members.map((p) => p.id)}
            selected={filter}
            pick={(p) => {
              who(p)
              reset()
            }}
            all
            detail
          />
          <div className="night-panel flush k-list lineups">
            {rows.slice(0, limit).map((t) => {
              const [x, y] = order(t, me, t === q && flip)
              const lin = t.line
              return (
                <button
                  type="button"
                  data-team
                  key={t.key}
                  aria-pressed={t === q}
                  onClick={() => {
                    pick(t.key)
                    set(false)
                    if (window.innerWidth < 1100) up()
                  }}
                >
                  <span className="q-sides">
                    {[x, y].map((z) => (
                      <span key={z[0]}>
                        <Stack list={z} size={24} g={g} />
                        <b>{names(g, z, ' & ')}</b>
                      </span>
                    ))}
                  </span>
                  <span>
                    <b className="night-number">
                      {x === t.left ? lin.wins + '–' + lin.losses : lin.losses + '–' + lin.wins}
                    </b>
                    <small>{quantity('{0} matches', lin.total)}</small>
                  </span>
                </button>
              )
            })}
            {!rows.length && <p>{tr('{0} hasn’t played yet.', name(g, filter))}</p>}
            {rows.length > limit && (
              <button type="button" className="q-text" onClick={() => more(limit + 10)}>
                {quantity('{0} more line-ups', rows.length - limit)}
              </button>
            )}
          </div>
        </div>
        {q && line && (
          <div className="q-col q-meet">
            <StandOff
              key={l.join()}
              left={l}
              right={r}
              winners={line.played.map((m) => {
                const x = outcome(m, l[0])
                return x === 'D' ? -1 : x === 'W' ? 0 : 1
              })}
            />
            <div className="night-panel team-counts">
              <div className="q-line spread">
                <b>{tr('Counted in full')}</b>
                <button type="button" className="q-text" onClick={() => set(!flip)}>
                  <ArrowLeftRight size={17} />
                  {tr('Swap sides')}
                </button>
              </div>
              <Scales
                label={tr('Sets')}
                left={inverted ? line.setsAgainst : line.setsFor}
                right={inverted ? line.setsFor : line.setsAgainst}
              />
              <Scales
                label={tr('Games')}
                left={inverted ? line.gamesAgainst : line.gamesFor}
                right={inverted ? line.gamesFor : line.gamesAgainst}
              />
            </div>
            <b>{tr('The matches')}</b>
            <div className="night-panel">
              <GameRows
                key={q.key}
                games={[...line.played].reverse()}
                first={2}
                note={(m) => (
                  <span>
                    {outcome(m, l[0]) === 'D'
                      ? tr('Draw')
                      : tr('{0} won', names(g, outcome(m, l[0]) === 'W' ? l : r))}
                  </span>
                )}
              />
            </div>
            <button type="button" className="q-text" onClick={() => go('stats/pair/' + l.join('/'))}>
              {tr(l.includes(me) ? 'The two of you' : 'The two of them')}
            </button>
          </div>
        )}
      </div>
    </StatsPage>
  )
}
