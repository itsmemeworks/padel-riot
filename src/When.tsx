import { useState, useRef, type FocusEvent, type ReactNode } from 'react'
import { CalendarDays, Check, MapPin, Minus, Plus } from 'lucide-react'
import { useClub } from './context'
import { useWidth } from './useWidth'
import { MonthPicker, civil, dayTitle } from './TimePaint'
import { CourtField, YourTime } from './TimeZone'
import { tr } from './language'
import {
  courtName,
  localTime,
  possibleStarts,
  shift,
  city,
  linkIsPlaytomic,
  type Booking,
  type Group,
} from './display'
import { NightCourt } from './NightCourt'
import './when.css'

export const weekday = (day: string) => civil(day, { weekday: 'long' })

// A browser can tab to a field that is inside the viewport but behind Save.
// After native scrolling, move only the part still covered by a sticky action.
export function keepFieldVisible({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (target.closest('.ask-act, dialog') || !currentTarget.contains(target)) return
  requestAnimationFrame(() => {
    if (document.activeElement !== target || !target.matches(':focus-visible')) return
    const mark = target.matches('input[type=checkbox]') ? target.nextElementSibling : target
    const field = (mark ?? target).getBoundingClientRect()
    let overlap = 0
    for (const bar of currentTarget.querySelectorAll('.ask-act')) {
      if (getComputedStyle(bar).position !== 'sticky') continue
      const box = bar.getBoundingClientRect()
      if (box.right <= field.left || box.left >= field.right || box.height === 0) continue
      // Include the outer edge of the checkbox focus ring.
      overlap = Math.max(overlap, field.bottom + 8 - box.top)
    }
    if (overlap > 0) window.scrollBy({ top: Math.ceil(overlap), behavior: 'instant' })
  })
}

export function bookingEnd(b: Booking) {
  const t = possibleStarts(b)[b.later ? 1 : 0]
  return t && b.minutes ? localTime(t + b.minutes * 60000, b.timeZone) : undefined
}

export function halfHour(t: string, delta: number) {
  const [h, m] = t.split(':').map(Number)
  const minutes = ((h * 60 + m || 0) + delta * 30 + 1440) % 1440
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

export function venues(g: Group) {
  const seen = new Map<string, string>()
  for (const v of [g.settings.venue, ...g.games.filter((m) => !m.cancelled).map((m) => m.venue)]) {
    const key = v.trim().toLowerCase()
    if (key && !seen.has(key)) seen.set(key, v.trim())
    if (seen.size === 3) break
  }
  return [...seen.values()]
}

export function CheckLine({
  className = '',
  value,
  change,
  title,
  note,
  disabled = false,
}: {
  className?: string
  value: boolean
  change: (value: boolean) => void
  title: string
  note?: string
  disabled?: boolean
}) {
  return (
    <label className={'check-line ' + className}>
      <span>
        <b>{title}</b>
        {note && <small>{note}</small>}
      </span>
      <input
        type="checkbox"
        aria-label={title}
        disabled={disabled}
        checked={value}
        onChange={(e) => change(e.currentTarget.checked)}
      />
      <span className="mark-box" aria-hidden="true">
        {value && <Check size={18} />}
      </span>
    </label>
  )
}

export function WhenPreview({
  b,
  ask = false,
  extra,
  slots,
  cup,
  title,
}: {
  b: Booking
  ask?: boolean
  extra?: ReactNode
  cup?: boolean
  slots?: string[]
  title?: string
}) {
  const { g, me } = useClub()
  const end = bookingEnd(b)
  const tall = useWidth(1210)
  const host = g.players.find((x) => x.id === me)
  return (
    <aside className="plan-info when-preview">
      <strong>{tr('What everyone gets')}</strong>
      <h2 className="night-shout">
        {title ??
          (ask ? tr('{0} at {1}?', weekday(b.day), b.time) : tr('{0}’s on. You in?', weekday(b.day)))}
      </h2>
      <NightCourt
        camera={tall ? 'tall' : 'corner'}
        turf="blue"
        layout="partners"
        moment={cup ? 'draw' : ask ? 'find' : 'agree'}
        players={
          slots?.length === 4
            ? slots.map((id) => g.players.find((p) => p.id === id))
            : [host, undefined, undefined, undefined]
        }
      />
      <div>
        <CalendarDays aria-hidden />
        <span>
          <b>
            {dayTitle(b.day)}, {b.time}
          </b>
          {end && (
            <small>
              {tr('Finishes at {0}', end.time)} · {city(b.timeZone)}
            </small>
          )}
        </span>
      </div>
      <div>
        <MapPin aria-hidden />
        <span>
          <b>{b.venue || tr('Somewhere else')}</b>
          <small>{ask ? tr('Nothing booked yet') : courtName(b.court) || tr('Court to follow')}</small>
        </span>
      </div>
      {extra}
    </aside>
  )
}
type Props = {
  b: Booking
  change: (b: Booking) => void
  fixed?: boolean
  ask?: boolean
  past?: boolean
  extras?: ReactNode
  chooseCourt?: boolean
  hidePlace?: boolean
  hideClock?: boolean
  alwaysCalendar?: boolean
  omitLink?: boolean
}
export function When({
  b,
  change,
  fixed = false,
  ask = false,
  past = false,
  extras,
  chooseCourt = true,
  hidePlace = false,
  hideClock = false,
  alwaysCalendar = false,
  omitLink = false,
}: Props) {
  const { g, now } = useClub()
  const [more, expand] = useState(false)
  const [venue, showVenue] = useState(false)
  const [custom, showCourt] = useState(false)
  const [length, showLength] = useState(false)
  const venueField = useRef<HTMLInputElement>(null)
  const courtField = useRef<HTMLInputElement>(null)
  const large = useWidth(820)
  const today = localTime(now, b.timeZone).day
  const [start] = useState(() =>
    past
      ? shift(b.day, -7)
      : b.day < today
        ? b.day
        : shift(b.day, -2) > today
          ? shift(b.day, -2)
          : today,
  )
  const days = Array.from({ length: 10 }, (_, i) => shift(start, i)).filter(
    (d) => d >= '2000-01-01' && d <= '2099-12-31' && (!past || d <= today),
  )
  if (!days.includes(b.day)) days.splice(0, 0, b.day)
  const time = (value: string) => change({ ...b, time: value, later: false })
  const setDay = (day: string) => {
    if (day >= '2000-01-01' && day <= '2099-12-31') change({ ...b, day, later: false })
  }
  const locations = venues(g)
  const current = b.court.match(/^(?:Court )?([1-4])$/i)?.[1]
  const otherPlace = venue || !locations.includes(b.venue)
  const otherCourt = custom || (!!b.court && !current)
  const end = bookingEnd(b)
  const options = [60, 90, 120]
  const calendar = !fixed && !hideClock && (large || alwaysCalendar) && !past
  return (
    <div className="when-parts" data-calendar={calendar || undefined}>
      {calendar && <MonthPicker one today={today} from={b.day} to={b.day} change={setDay} />}
      {!hideClock && (
        <div className="plan-info when-clock">
          {!fixed && !calendar && (
            <>
              <div className="date-strip" role="group" aria-label={tr('Date')}>
                {days.map((day) => (
                  <button
                    type="button"
                    key={day}
                    aria-label={dayTitle(day)}
                    aria-pressed={b.day === day}
                    onClick={() => setDay(day)}
                  >
                    <small>{civil(day, { weekday: 'short' })}</small>
                    <span>{Number(day.slice(8))}</span>
                  </button>
                ))}
                <button type="button" aria-expanded={more} onClick={() => expand(!more)}>
                  <small>{tr('More')}</small>
                  <CalendarDays size={20} />
                </button>
              </div>
              {more && (
                <label>
                  {tr('Date')}
                  <input
                    type="date"
                    value={b.day}
                    min={past ? '2000-01-01' : today}
                    max={past ? today : '2099-12-31'}
                    onChange={(e) => setDay(e.target.value)}
                  />
                </label>
              )}
            </>
          )}
          <div className="big-clock">
            {alwaysCalendar && <b>{tr('Starts at')}</b>}
            <button
              type="button"
              aria-label={tr('Half an hour earlier')}
              onClick={() => time(halfHour(b.time, -1))}
            >
              <Minus />
            </button>
            <div className="clock-field">
              <span aria-hidden="true">{b.time}</span>
              <input
                type="time"
                required
                value={b.time}
                aria-label={tr('Start time')}
                onChange={(e) => time(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault()
                    time(halfHour(b.time, e.key === 'ArrowUp' ? 1 : -1))
                  }
                }}
              />
            </div>
            <button
              type="button"
              aria-label={tr('Half an hour later')}
              onClick={() => time(halfHour(b.time, 1))}
            >
              <Plus />
            </button>
          </div>
          <div className="time-picks" role="group" aria-label={tr('How long')}>
            {options.map((n, i) => (
              <button
                type="button"
                key={n}
                aria-pressed={b.minutes === n}
                onClick={() => {
                  showLength(false)
                  change({ ...b, minutes: n })
                }}
              >
                {[tr('1 hour'), tr('90 min'), tr('2 hours')][i]}
              </button>
            ))}
          </div>
          {length || !options.includes(b.minutes) ? (
            <label>
              {tr('Duration in minutes')}
              <input
                type="number"
                min={15}
                max={300}
                value={b.minutes || ''}
                required
                onChange={(e) => change({ ...b, minutes: Number(e.currentTarget.value) })}
              />
            </label>
          ) : (
            <button
              type="button"
              className="when-finish"
              aria-label={tr('Duration in minutes')}
              onClick={() => showLength(true)}
            >
              {end
                ? tr('Finishes at {0}', end.time) +
                  (end.day !== b.day ? ' · ' + dayTitle(end.day) : '') +
                  ' · ' +
                  city(b.timeZone)
                : tr('Duration in minutes')}
            </button>
          )}
          <CourtField b={b} onChange={change} compact lockZone={fixed} />
          {end && <YourTime b={b} />}
        </div>
      )}
      {!hidePlace && (
        <div className="plan-info when-place">
          <b>{tr('Where')}</b>
          <div className="when-picks">
            {locations.map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={b.venue === v && !venue}
                onClick={() => {
                  showVenue(false)
                  change({ ...b, venue: v })
                }}
              >
                {v}
              </button>
            ))}
            <button
              type="button"
              aria-expanded={!!otherPlace}
              aria-pressed={!!otherPlace}
              onClick={() => {
                showVenue(true)
                requestAnimationFrame(() => {
                  venueField.current?.focus()
                  venueField.current?.select()
                })
              }}
            >
              {tr('Somewhere else')}
            </button>
          </div>
          {otherPlace && (
            <label>
              {tr('Venue')}
              <input
                ref={venueField}
                required
                maxLength={80}
                autoComplete="off"
                value={b.venue}
                onChange={(e) => change({ ...b, venue: e.target.value })}
              />
            </label>
          )}
          {!ask && chooseCourt && (
            <>
              <div>
                <b>{tr('Which court')}</b> <small>{tr('if you know')}</small>
              </div>
              <div className="when-picks">
                {['1', '2', '3', '4'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={n === current && !custom}
                    onClick={() => {
                      showCourt(false)
                      change({ ...b, court: current === n && !custom ? '' : n })
                    }}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  aria-expanded={otherCourt}
                  aria-pressed={otherCourt}
                  onClick={() => {
                    showCourt(true)
                    requestAnimationFrame(() => {
                      courtField.current?.focus()
                      courtField.current?.select()
                    })
                  }}
                >
                  {tr('Other')}
                </button>
              </div>
              {otherCourt && (
                <label>
                  {tr('Court')}
                  <input
                    ref={courtField}
                    maxLength={30}
                    value={b.court}
                    onChange={(e) => change({ ...b, court: e.target.value })}
                  />
                </label>
              )}
              {extras}
              {!past && !omitLink && (
                <details className="when-link" open={!!b.link || undefined}>
                  <summary>
                    {tr('Playtomic link')} · {tr('Optional')}
                  </summary>
                  <input
                    aria-label={tr('Playtomic link')}
                    type="url"
                    inputMode="url"
                    maxLength={1024}
                    autoComplete="off"
                    value={b.link}
                    onChange={(e) => change({ ...b, link: e.target.value })}
                  />
                  {b.link && !linkIsPlaytomic(b.link) && (
                    <p role="alert">
                      {tr('Use an HTTPS link from Playtomic or leave this field blank.')}
                    </p>
                  )}
                </details>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
