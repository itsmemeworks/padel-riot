import { useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Globe2 } from 'lucide-react'
import { tr } from './language'
import {
  city,
  ukZone,
  deviceZone,
  localTime,
  possibleStarts,
  pretty,
  timeLabel,
  utcLabel,
  validZone,
  zone,
  type Booking,
} from './display.js'

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .replaceAll('_', ' ')
const place = (s: string) => (ukZone(s) ? tr('UK time') : s.replaceAll('_', ' ').replaceAll('/', ' / '))
function places(selected: string) {
  const list = Intl.supportedValuesOf?.('timeZone') ?? [
    'Europe/Madrid',
    'Atlantic/Canary',
    'Europe/Paris',
    'Europe/Rome',
    'Europe/Lisbon',
    'Europe/Berlin',
    'Europe/Stockholm',
    'Europe/Amsterdam',
    'Europe/Helsinki',
    'Europe/Copenhagen',
    'America/New_York',
    'America/Argentina/Buenos_Aires',
    'America/Mexico_City',
    'America/Sao_Paulo',
    'Australia/Sydney',
  ]
  return Array.from(new Set([selected, deviceZone(), zone, 'UTC', ...list]))
}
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
  const [query, find] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  const choices = useMemo(() => places(value), [value])
  const q = query.trim()
  const matching = open
    ? choices.filter((s) =>
        fold(s + ' ' + place(s) + (ukZone(s) ? ' UK GMT BST United Kingdom' : '')).includes(fold(q)),
      )
    : []
  if (q && !matching.length && validZone(q)) matching.push(q)
  function close(next?: string) {
    if (next) onChange(next)
    toggle(false)
    find('')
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
        <b>{place(value)}</b>
        <small>{utcLabel(at, value)}</small>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="zone-picker">
          <input
            type="search"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            placeholder={tr('Search city or time zone')}
            aria-label={tr('Search city or time zone')}
            value={query}
            maxLength={64}
            onChange={(e) => find(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                if (matching.length === 1) close(matching[0])
              }
            }}
          />
          <div className="zone-results">
            {!matching.length && <small role="status">{tr('No match. Try a nearby city.')}</small>}
            {matching.map((s) => (
              <button type="button" key={s} aria-pressed={s === value} onClick={() => close(s)}>
                <span>{place(s)}</span>
                {s === value && <Check aria-hidden="true" />}
              </button>
            ))}
          </div>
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
      {b.day && b.time && starts.length === 0 && (
        <p className="error" role="alert">
          {tr('Check the date and time. This time may not exist after a clock change.')}
        </p>
      )}
      {starts.length === 2 && (
        <div className="stack">
          <small>{tr('The clocks go back. Which start time?')}</small>
          <div className="seg">
            {starts.map((start, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={!!b.later === (i === 1)}
                onClick={() => onChange({ ...b, later: i === 1 })}
              >
                {b.time} · {utcLabel(start, b.timeZone)}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
export function courtHours(b: Booking & { starts?: number }) {
  const candidates = possibleStarts(b)
  const at = b.starts ?? candidates[b.later ? 1 : 0]
  const hours = timeLabel(b)
  const repeated = candidates.length === 2 && !hours.includes('UTC')
  return hours + ' · ' + city(b.timeZone) + (repeated ? ' (' + utcLabel(at, b.timeZone) + ')' : '')
}
export function YourTime({ b }: { b: Booking & { starts?: number } }) {
  const timeZone = deviceZone()
  if (timeZone === (b.timeZone ?? zone)) return null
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
