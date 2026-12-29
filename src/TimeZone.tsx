import { useId, useRef, useState } from 'react'
import { TownPicker, townName } from './CourtTowns'
import { ChevronDown, Globe2 } from 'lucide-react'
import { tr } from './language'
import {
  clockGap,
  city,
  deviceZone,
  sameZone,
  localTime,
  possibleStarts,
  pretty,
  timeLabel,
  utcLabel,
  zone,
  type Booking,
} from './display.js'

export function ZoneField({
  value = zone,
  onChange,
  at = Date.now(),
  label,
  court = false,
}: {
  value?: string
  onChange: (timeZone: string) => void
  at?: number
  label?: string
  court?: boolean
}) {
  const [open, toggle] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  function close(next?: string) {
    if (next) onChange(next)
    toggle(false)
    trigger.current?.focus({ preventScroll: true })
  }
  return (
    <div
      className="zone-field"
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.stopPropagation()
          e.preventDefault()
          close()
        }
      }}
    >
      <span id={id}>{label ?? (court ? tr('Court time zone') : tr('Squad time zone'))}</span>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-describedby={id}
        className="zone-current"
        onClick={() => (open ? close() : toggle(true))}
      >
        <Globe2 aria-hidden="true" />
        <b>{townName(value)}</b>
        <small>{utcLabel(at, value)}</small>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="zone-picker">
          <TownPicker selected={value} at={at} choose={close} />
        </div>
      )}
    </div>
  )
}

export function CourtField({
  b,
  onChange,
  compact = false,
  lockZone = false,
}: {
  b: Booking
  compact?: boolean
  lockZone?: boolean
  onChange: (next: Booking) => void
}) {
  const starts = possibleStarts(b)
  const gap = starts.length ? undefined : clockGap(b)
  const zoneControl = (
    <ZoneField
      court
      value={b.timeZone}
      at={starts[b.later ? 1 : 0]}
      onChange={(timeZone) => onChange({ ...b, timeZone, later: false })}
    />
  )
  return (
    <>
      {!lockZone &&
        (compact ? (
          <details className="when-zone">
            <summary>{tr('Court time zone')}</summary>
            {zoneControl}
          </details>
        ) : (
          zoneControl
        ))}
      {gap ? (
        <div className="clock-choice">
          <div role="alert">
            <b>{tr('There is no {0} that night', b.time)}</b>
            <p>{tr('The clocks go straight from {0} to {1}.', gap.from, gap.until)}</p>
          </div>
          {[gap.until, gap.before].map((t, i) => (
            <button type="button" key={t} onClick={() => onChange({ ...b, time: t, later: false })}>
              <b>{t}</b>
              <small>{i ? tr('Before they change') : tr('Just after the clocks change')}</small>
            </button>
          ))}
        </div>
      ) : b.day && b.time && !starts.length ? (
        <p className="error" role="alert">
          {tr('Check the date and time. This time may not exist after a clock change.')}
        </p>
      ) : null}
      {starts.length === 2 && (
        <div
          className="clock-choice"
          role="group"
          aria-label={tr('The clocks go back. Which start time?')}
        >
          <b>{tr('{0} happens twice that night. Which one?', b.time)}</b>
          {starts.map((start, i) => {
            const utc = utcLabel(start, b.timeZone)
            return (
              <button
                type="button"
                key={start}
                aria-pressed={!!b.later === (i === 1)}
                onClick={() => onChange({ ...b, later: i === 1 })}
              >
                <b>{i ? tr('The second one') : tr('The first one')}</b>
                <small>
                  {i ? tr('After they go back, {0}', utc) : tr('Before the clocks go back, {0}', utc)}
                </small>
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}
export function courtZone(b: Booking & { starts?: number }, always = true) {
  const candidates = possibleStarts(b)
  const at = b.starts ?? candidates[b.later ? 1 : 0]
  const hours = timeLabel(b)
  const repeated = candidates.length === 2 && !hours.includes('UTC')
  if (!always && sameZone(b.timeZone)) return repeated ? utcLabel(at, b.timeZone) : ''
  return city(b.timeZone) + (repeated ? ' (' + utcLabel(at, b.timeZone) + ')' : '')
}
export function courtHours(b: Booking & { starts?: number }, always = false) {
  return [timeLabel(b), courtZone(b, always)].filter(Boolean).join(' · ')
}
export function YourTime({ b }: { b: Booking & { starts?: number } }) {
  const timeZone = deviceZone()
  if (sameZone(b.timeZone)) return null
  const starts = b.starts ?? possibleStarts(b)[b.later ? 1 : 0]
  if (starts === undefined) return null
  const local = localTime(starts, timeZone)
  if (
    local.day === b.day &&
    local.time === b.time &&
    timeLabel({ ...local, starts, timeZone, minutes: b.minutes }) === timeLabel(b)
  )
    return null
  return (
    <small className="your-time">
      {tr(
        'Your time · {0}',
        [
          local.day === b.day ? '' : pretty(local.day),
          timeLabel({ ...local, starts, timeZone, minutes: b.minutes }),
          city(timeZone),
        ]
          .filter(Boolean)
          .join(' · '),
      )}
    </small>
  )
}
