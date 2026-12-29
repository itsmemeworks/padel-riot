import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Eraser } from 'lucide-react'
import { active, name, player, shift } from './display'
import { parts, slotKey, type GameSlot } from '../shared/windows'
import { useClub } from './context'
import { locale, tr } from './language'
import { Avatar } from './ui'
import { periodLabel, symbol } from './period'
import { dayOffset, editRange, sweepSlots } from './paint'

export function civil(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(iso + 'T12:00Z').toLocaleDateString(locale(), { ...opts, timeZone: 'UTC' })
}
export const dayTitle = (day: string) => civil(day, { weekday: 'long', day: 'numeric', month: 'long' })
const stepMonth = (first: string, n: number) =>
  (n < 0 ? shift(first, -1) : shift(first, 32)).slice(0, 7) + '-01'
type Press = PointerEvent<HTMLElement>
function entryAt(e: Press) {
  const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('[data-hit]')
  return hit && e.currentTarget.contains(hit) && !hit.disabled ? hit.dataset.hit : undefined
}
function direction(e: KeyboardEvent, across: number) {
  return { ArrowLeft: -1, ArrowRight: 1, ArrowDown: across, ArrowUp: -across }[e.key]
}
function positive(e: Press) {
  return e.isPrimary && e.button === 0
}
export function MonthPicker({
  today,
  one = false,
  from,
  to,
  change,
}: {
  today: string
  one?: boolean
  from: string
  to: string
  change: (a: string, b: string) => void
}) {
  const first = from.slice(0, 7) + '-01'
  const [cursor, focus] = useState({ where: first, from, on: from })
  const [anchor, setAnchor] = useState('')
  const drag = useRef<{ id: number; start: string; from: string; to: string; over: string } | undefined>(
    undefined,
  )
  const moved = useRef(false)
  const calendar = useRef<HTMLDivElement>(null)
  const min = today.slice(0, 7) + '-01'
  const top = cursor.from === from ? cursor.where : first
  const end = stepMonth(top, 1)
  const size = Number(shift(end, -1).slice(-2))
  const firstDay = shift(top, -dayOffset(top))
  const days = Array.from({ length: Math.ceil((dayOffset(top) + size) / 7) * 7 }, (_, i) =>
    shift(firstDay, i),
  )
  const on =
    days.includes(cursor.on) && cursor.on >= today && cursor.on >= top && cursor.on < end
      ? cursor.on
      : top < today
        ? today
        : top
  const move = (where: string) => {
    setAnchor('')
    focus({ from, where, on: where < today ? today : where })
  }
  const span = (start: string, stop: string) => {
    const [a, b] = one ? [stop, stop] : editRange(start, stop)
    change(a, b)
    focus({ from: a, where: stop.slice(0, 7) + '-01', on: stop })
  }
  function single(key: string) {
    if (one) {
      span(key, key)
      return
    }
    if (anchor) {
      span(anchor, key)
      setAnchor('')
    } else {
      span(key, key)
      setAnchor(key)
    }
  }
  function arrows(e: KeyboardEvent<HTMLButtonElement>, key: string) {
    const delta = direction(e, 7)
    if (!delta) return
    e.preventDefault()
    const next = shift(key, delta)
    if (next < today || next > '2099-12-31') return
    if (e.shiftKey) {
      const start = anchor || (key === from ? to : from)
      setAnchor(start)
      span(start, next)
    } else {
      setAnchor('')
      focus({ from, where: next.slice(0, 7) + '-01', on: next })
    }
    requestAnimationFrame(() =>
      calendar.current?.querySelector<HTMLButtonElement>('[data-hit="' + next + '"]')?.focus(),
    )
  }
  return (
    <div className="ask-calendar">
      <div className="plan-month-title">
        <strong aria-live="polite">{civil(top, { month: 'long', year: 'numeric' })}</strong>
        <button
          type="button"
          disabled={top <= min}
          aria-label={tr('Previous')}
          onClick={() => move(stepMonth(top, -1))}
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          disabled={top >= '2099-12-01'}
          aria-label={tr('Next')}
          onClick={() => move(end)}
        >
          <ChevronRight />
        </button>
      </div>
      <div
        className="ask-dates"
        ref={calendar}
        onPointerDown={(e) => {
          if (!positive(e)) return
          const start = entryAt(e)
          if (!start) return
          moved.current = false
          drag.current = { id: e.pointerId, start, over: start, from, to }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          const stop = entryAt(e)
          if (!stop || stop === d.over) return
          moved.current = true
          d.over = stop
          span(d.start, stop)
        }}
        onPointerUp={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          drag.current = undefined
          if (moved.current) setAnchor('')
          else if (entryAt(e) === d.start) single(d.start)
        }}
        onPointerCancel={() => {
          const d = drag.current
          if (d) change(d.from, d.to)
          drag.current = undefined
        }}
        onLostPointerCapture={() => {
          drag.current = undefined
        }}
      >
        {days.slice(0, 7).map((d) => (
          <small key={d}>{civil(d, { weekday: 'short' })}</small>
        ))}
        {days.map((d) =>
          d < top || d >= end ? (
            <span key={d} />
          ) : (
            <button
              type="button"
              key={d}
              data-hit={d}
              aria-pressed={d >= from && d <= to}
              disabled={d < today}
              aria-label={dayTitle(d)}
              aria-current={d === today ? 'date' : undefined}
              tabIndex={d === on ? 0 : -1}
              data-first={d === from || undefined}
              data-last={d === to || undefined}
              onClick={(e) => {
                if (!e.detail) single(d)
              }}
              onKeyDown={(e) => arrows(e, d)}
            >
              {Number(d.slice(-2))}
            </button>
          ),
        )}
      </div>
      <details className="date-precision">
        <summary>{one ? tr('Date') : tr('Change dates')}</summary>
        <label>
          {one ? tr('Date') : tr('From')}
          <input
            type="date"
            value={from}
            min={today}
            max="2099-12-31"
            onChange={(e) => {
              const d = e.target.value
              if (d && d >= today && d <= '2099-12-31') {
                setAnchor('')
                span(d, one || d > to ? d : to)
              }
            }}
          />
        </label>
        {!one && (
          <label>
            {tr('To')}
            <input
              type="date"
              value={to}
              min={from}
              max={shift(from, 30)}
              onChange={(e) => {
                const d = e.target.value
                if (d && d >= from && d <= '2099-12-31') {
                  setAnchor('')
                  span(from, d)
                }
              }}
            />
          </label>
        )}
      </details>
    </div>
  )
}

type GridProps = {
  slots: GameSlot[]
  selected: string[]
  set: (v: string[]) => void
  disabled: boolean
  large?: boolean
  votes?: Record<string, string[]>
}
const hours = () => [tr('to 12:00'), tr('12 to 17'), tr('from 17')]

export function TimePaint({ slots, selected, set, disabled, large = false, votes = {} }: GridProps) {
  const { g, me, go } = useClub()
  const [group, setGroup] = useState(0)
  const [cursor, setCursor] = useState<string>()
  const area = useRef<HTMLDivElement>(null)
  const gesture = useRef<
    { id: number; add: boolean; start: string[]; over: string; seen: Set<string> } | undefined
  >(undefined)
  const keys = slots.map((s) => s.key)
  const days = [...new Set(slots.map((s) => s.day))]
  const pages = Math.ceil(days.length / 7)
  const page = Math.max(0, Math.min(group, pages - 1))
  const week = days.slice(page * 7, page * 7 + 7)
  const cells = slots.filter((s) => week.includes(s.day))
  const shown = cells.map((s) => s.key)
  const focus = cursor && shown.includes(cursor) ? cursor : shown[0]
  const lookup = new Map(cells.map((s) => [s.key, s]))
  const mine = new Set(selected)
  const presets: [string, string[]][] = [
    [tr('Any evening'), slots.filter((s) => s.part === 'eve').map((s) => s.key)],
    [tr('Weekend'), slots.filter((s) => dayOffset(s.day) > 4).map((s) => s.key)],
    [tr('Any time'), keys],
  ]
  function change(ids: string[]) {
    if (!disabled && ids.length) set(sweepSlots(keys, selected, ids, !ids.every((k) => mine.has(k))))
  }
  function start(e: Press) {
    if (disabled || !positive(e)) return
    const key = entryAt(e)
    if (!key || !lookup.has(key)) return
    gesture.current = {
      id: e.pointerId,
      add: !mine.has(key),
      start: selected,
      over: key,
      seen: new Set([key]),
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    setCursor(key)
    change([key])
  }
  function paint(e: Press) {
    const sweep = gesture.current
    if (disabled || !sweep || sweep.id !== e.pointerId) return
    const key = entryAt(e)
    if (!key || key === sweep.over || !lookup.has(key)) return
    const a = cells[shown.indexOf(sweep.over)],
      b = lookup.get(key)!
    if (a && (large || a.day === b.day || a.part === b.part)) {
      const line = large
        ? shown
        : cells.filter((x) => (a.day === b.day ? x.day === a.day : x.part === a.part)).map((x) => x.key)
      const left = line.indexOf(sweep.over),
        right = line.indexOf(key)
      for (const k of line.slice(Math.min(left, right), Math.max(left, right) + 1)) sweep.seen.add(k)
    }
    sweep.seen.add(key)
    sweep.over = key
    set(sweepSlots(keys, sweep.start, [...sweep.seen], sweep.add))
  }
  function arrows(e: KeyboardEvent<HTMLButtonElement>, s: GameSlot) {
    if (disabled || e.ctrlKey || e.metaKey || e.altKey) return
    if (
      large &&
      !e.shiftKey &&
      (e.key === 'ArrowDown' || e.key === 'ArrowRight') &&
      s.key === shown.at(-1)
    ) {
      e.preventDefault()
      area.current?.querySelector<HTMLButtonElement>('[role="rowheader"] button')?.focus()
      return
    }
    if (large && ['e', 'w'].includes(e.key.toLowerCase())) {
      e.preventDefault()
      change(presets[e.key.toLowerCase() === 'w' ? 1 : 0][1])
      return
    }
    if (!e.key.startsWith('Arrow') && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    const a = shown.indexOf(s.key)
    let key = e.key === 'Home' ? shown[0] : e.key === 'End' ? shown.at(-1) : undefined
    if (e.key.startsWith('Arrow')) {
      if (!large && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))
        key = slotKey(shift(s.day, e.key === 'ArrowDown' ? 1 : -1), s.part)
      else key = shown[a + (direction(e, 3) ?? 0)]
    }
    if (!key || !lookup.has(key)) return
    if (e.shiftKey) set(sweepSlots(keys, selected, [s.key, key], mine.has(s.key)))
    setCursor(key)
    area.current?.querySelector<HTMLButtonElement>('[data-hit="' + key + '"]')?.focus()
  }
  function profiles(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape'].includes(e.key) ||
      !area.current
    )
      return
    e.preventDefault()
    const roster = Array.from(
      area.current.querySelectorAll<HTMLButtonElement>('[role="rowheader"] button'),
    )
    const n =
      e.key === 'Home' || e.key === 'Escape'
        ? -1
        : e.key === 'End'
          ? roster.length - 1
          : i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1)
    if (!roster[n]) area.current.querySelector<HTMLButtonElement>('[data-hit="' + focus + '"]')?.focus()
    else roster[n].focus()
  }
  function showTime(panel: HTMLDivElement, target: Element) {
    if (
      panel.scrollWidth <= panel.clientWidth ||
      !target.matches(':focus-visible') ||
      target.closest('[role=rowheader]')
    )
      return
    // Native focus can stop as soon as a sliver of a time is visible.
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })

    // Keep the date in sight too. Only move the grid sideways, never focus the heading.
    const index = week.indexOf(target.getAttribute('data-day') ?? '')
    if (index < 0) return
    const stamps = panel.querySelector('.paint-stamps')!
    const day = stamps.querySelectorAll('button')[index].getBoundingClientRect()
    const left = stamps.firstElementChild!.getBoundingClientRect().right
    const right = panel.getBoundingClientRect().right
    if (day.width > right - left) return
    const by = day.left < left ? day.left - left : Math.max(0, day.right - right)
    if (by) panel.scrollBy({ left: by, behavior: 'instant' })
  }
  function cell(s: GameSlot, grid = false) {
    const on = mine.has(s.key)
    const n = s.players.length
    const folks = on ? [me, ...s.players.filter((id) => id !== me).slice(0, 3)] : s.players.slice(0, 4)
    const label = [
      dayTitle(s.day),
      periodLabel(s.part),
      tr('{0} available', n),
      s.players.map((id) => name(g, id)).join(', '),
    ]
      .filter(Boolean)
      .join(', ')
    return (
      <button
        type="button"
        className="find-cell"
        key={s.key}
        data-slot={s.key}
        data-day={grid ? s.day : undefined}
        data-hit={s.key}
        disabled={disabled}
        aria-pressed={on}
        tabIndex={s.key === focus ? 0 : -1}
        onFocus={() => setCursor(s.key)}
        onKeyDown={(e) => arrows(e, s)}
        onClick={(e) => {
          if (!e.detail) change([s.key])
        }}
        data-players={n}
        data-ready={n >= 4 || undefined}
        aria-label={label}
        title={label}
      >
        {grid ? (
          on ? (
            '✓'
          ) : (
            '+'
          )
        ) : (
          <>
            {Array.from({ length: 4 }, (_, i) =>
              folks[i] ? (
                <Avatar p={player(g, folks[i])} key={folks[i]} size={21} decorative />
              ) : (
                <span key={i} className="paint-ring" />
              ),
            )}
            {n >= 4 && (
              <span className="paint-ready" aria-hidden="true">
                {n > 4 ? '+' + (n - 4) : ''}
              </span>
            )}
          </>
        )}
      </button>
    )
  }
  const bucket = (id: string, group: GameSlot[], content: React.ReactNode, title: string) => {
    const keys = group.map((s) => s.key)
    return (
      <button
        type="button"
        key={id}
        aria-label={large ? title : undefined}
        data-day={large ? lookup.get(id)?.day : undefined}
        title={title}
        disabled={!keys.length || disabled}
        aria-pressed={!!keys.length && keys.every((k) => mine.has(k))}
        onClick={() => change(keys)}
      >
        {content}
      </button>
    )
  }
  const actions = {
    onPointerDown: start,
    onPointerMove: paint,
    onPointerUp: (e: Press) => {
      paint(e)
      gesture.current = undefined
    },
    onPointerCancel: () => {
      if (gesture.current) set(gesture.current.start)
      gesture.current = undefined
    },
    onLostPointerCapture: () => {
      gesture.current = undefined
    },
  }
  if (!cells.length) return <p role="status">{tr('Choose a future time.')}</p>
  const columnDays = week.map((d) => cells.filter((s) => s.day === d))
  return (
    <section className="paint-choices">
      {!large && (
        <div className="ask-presets">
          {presets.map(([label, arr]) => (
            <button
              key={label}
              disabled={disabled || !arr.length}
              aria-pressed={!!arr.length && arr.every((k) => mine.has(k))}
              onClick={() => change(arr)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="paint-page">
          <button aria-label={tr('Previous')} disabled={!page} onClick={() => setGroup(page - 1)}>
            <ChevronLeft />
          </button>
          <b>{tr('Page {0} of {1}', page + 1, pages)}</b>
          <button
            aria-label={tr('Next')}
            disabled={page + 1 >= pages}
            onClick={() => setGroup(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      {large ? (
        <div
          className="paint-squad"
          style={{ '--columns': cells.length } as CSSProperties}
          onFocus={({ currentTarget, target }) => showTime(currentTarget, target)}
        >
          <div className="court-stacks">
            <small>
              {tr('Over the net,')}
              <br />
              {tr('it’s a game')}
            </small>
            {cells.map((s) => (
              <div key={s.key} title={s.players.map((id) => name(g, id)).join(', ')}>
                {s.players.slice(0, 6).map((id) => (
                  <Avatar key={id} p={player(g, id)} size={24} decorative />
                ))}
                {s.players.length > 6 && <small>+{s.players.length - 6}</small>}
              </div>
            ))}
          </div>
          <div className="paint-stamps">
            <span />
            {week.map((d, i) => (
              <span key={d} style={{ gridColumn: 'span ' + columnDays[i].length }}>
                {bucket(
                  d,
                  columnDays[i],
                  civil(d, { weekday: 'short', day: 'numeric' }),
                  civil(d, { weekday: 'short', day: 'numeric' }) + ', ' + dayTitle(d),
                )}
              </span>
            ))}
          </div>
          <div className="paint-hours">
            <span />
            {cells.map((s) => {
              const Icon = symbol[s.part]
              return bucket(
                s.key,
                slots.filter((t) => s.part === t.part),
                <Icon size={17} />,
                periodLabel(s.part),
              )
            })}
          </div>
          <div className="sweep-grid" role="grid" aria-label={tr('My times')} ref={area} {...actions}>
            <div role="row">
              <div role="rowheader">
                <Avatar p={player(g, me)} size={27} decorative />
                {tr('You')}
              </div>
              {cells.map((s) => (
                <div role="gridcell" key={s.key}>
                  {cell(s, true)}
                </div>
              ))}
            </div>
            {active(g)
              .filter((p) => p.id !== me)
              .map((p, i) => (
                <div role="row" key={p.id} data-hue={i % 5}>
                  <div role="rowheader">
                    <button
                      tabIndex={-1}
                      onKeyDown={(e) => profiles(e, i)}
                      onClick={() => go('player/' + p.id)}
                    >
                      <Avatar p={p} size={27} decorative />
                      {p.courtName ?? p.name}
                    </button>
                  </div>
                  {votes[p.id]?.length ? (
                    cells.map((s) => (
                      <div
                        role="gridcell"
                        key={s.key}
                        data-free={s.players.includes(p.id) || undefined}
                        aria-label={
                          dayTitle(s.day) +
                          ' ' +
                          periodLabel(s.part) +
                          ' ' +
                          (s.players.includes(p.id) ? tr('I can') : tr('I can’t'))
                        }
                      />
                    ))
                  ) : (
                    <div role="gridcell" aria-colspan={cells.length} className="no-time">
                      <span>{votes[p.id] ? tr('None of these work') : tr('Hasn’t said')}</span>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      ) : (
        <div className="sweep-phone" ref={area} {...actions}>
          {selected.length > 0 ? (
            <button
              aria-label={tr('Clear')}
              title={tr('Clear')}
              disabled={disabled}
              onClick={() => set([])}
            >
              <Eraser size={19} />
            </button>
          ) : (
            <span />
          )}
          {parts.map((part, i) => {
            const Icon = symbol[part]
            return bucket(
              part,
              slots.filter((s) => s.part === part),
              <>
                <span>
                  <Icon size={15} />
                  {periodLabel(part)}
                </span>{' '}
                <small>{hours()[i]}</small>
              </>,
              periodLabel(part) + ' ' + hours()[i],
            )
          })}
          {week.map((d, i) => (
            <div key={d} className="paint-day">
              {bucket(
                d,
                columnDays[i],
                <>
                  <strong>{Number(d.slice(-2))}</strong> <small>{civil(d, { weekday: 'short' })}</small>
                </>,
                Number(d.slice(-2)) + ' ' + civil(d, { weekday: 'short' }) + ', ' + dayTitle(d),
              )}
              {parts.map((part) => {
                const key = slotKey(d, part),
                  s = lookup.get(key)
                return s ? cell(s) : <span key={key} />
              })}
            </div>
          ))}
        </div>
      )}
      {large && (
        <div className="paint-shortcuts">
          <span>← → {tr('move')}</span>
          <span>{tr('Space paints')}</span>
          <span>{tr('Shift with an arrow sweeps')}</span>
          {selected.length > 0 && (
            <button disabled={disabled} onClick={() => set([])}>
              {tr('Clear')}
            </button>
          )}
          {presets.slice(0, 2).map(([k, v], i) => (
            <button disabled={disabled || !v.length} key={k} onClick={() => change(v)}>
              <kbd>{i ? 'W' : 'E'}</kbd> {k}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
