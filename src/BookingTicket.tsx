import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronRight, Check, Link2, X, type LucideIcon } from 'lucide-react'
import { type Booking, localTime, possibleStarts, linkIsPlaytomic } from './display'
import { civil } from './TimePaint'
import { tr } from './language'
import { bookingEnd, When } from './When'
import { useClub } from './context'
import type { BookingHighlight } from '../shared/booking-text'

export function TicketRow({
  icon: Icon,
  title,
  detail,
  open,
  footer,
  disabled,
}: {
  icon: LucideIcon
  title: string
  detail?: string
  open?: () => void
  footer?: ReactNode
  disabled?: boolean
}) {
  const body = (
    <>
      <span className="ticket-symbol">
        <Icon aria-hidden />
      </span>
      <span>
        <b>{title}</b>
        {detail && <small>{detail}</small>}
      </span>
      {footer ?? (open && <ChevronRight aria-hidden />)}
    </>
  )
  return open ? (
    <button disabled={disabled} type="button" className="ticket-row" onClick={open}>
      {body}
    </button>
  ) : (
    <div className="ticket-row">{body}</div>
  )
}

export function PrintedMessage({ text, marks }: { text: string; marks: BookingHighlight[] }) {
  const parts: ReactNode[] = []
  let cursor = 0
  for (const { field, start, end } of marks) {
    parts.push(text.slice(cursor, start))
    parts.push(
      field === 'players' ? (
        <s key={start}>{text.slice(start, end)}</s>
      ) : (
        <mark key={start} data-ink={field}>
          {text.slice(start, end)}
        </mark>
      ),
    )
    cursor = end
  }
  parts.push(text.slice(cursor))
  return (
    <div className="ticket-message">
      <b>{tr('What you pasted')}</b>
      <div dir="auto" className="ticket-paper" tabIndex={text.length > 240 ? 0 : undefined}>
        {parts}
      </div>
    </div>
  )
}
export function AttachedLink({ link, remove }: { link: string; remove: () => void }) {
  if (!link || !linkIsPlaytomic(link)) return null
  const parsed = new URL(link)
  const brief =
    parsed.host +
    parsed.pathname.slice(0, 14) +
    (parsed.pathname.length > 14 || parsed.search ? '…' : '')
  return (
    <div className="attached-link">
      <a className="ticket-row" href={link} target="_blank" rel="noreferrer noopener">
        <span className="ticket-symbol">
          <Link2 aria-hidden />
        </span>
        <span>
          <b>{brief}</b>
          <small>{tr('Attached, so everyone can open it')}</small>
        </span>
      </a>
      <button type="button" className="icon-btn" onClick={remove} aria-label={tr('Remove the link')}>
        <X aria-hidden />
      </button>
    </div>
  )
}
export function courtPart(value: string) {
  return !value.trim() ? tr('Not yet') : /^\d{1,2}[a-z]?$/i.test(value) ? tr('Court {0}', value) : value
}
export function shortDay(day: string) {
  return civil(day, { weekday: 'short', day: 'numeric', month: 'short' })
}

export type Part = 'clock' | 'place'
export function TicketStub({
  b,
  open,
  otherDay,
  second,
  blank,
  showYear,
}: {
  b: Booking
  open?: (part: Part) => void
  otherDay?: string
  second?: string
  blank?: boolean
  showYear?: boolean
}) {
  const data = [
    [
      'day',
      tr('Day'),
      otherDay
        ? tr('{0} or {1}?', civil(b.day, { day: 'numeric' }), civil(otherDay, { day: 'numeric' }))
        : shortDay(b.day) + (showYear ? ' ' + b.day.slice(0, 4) : ''),
    ],
    ['time', tr('Time'), b.time],
    ['venue', tr('Place'), b.venue || tr('Somewhere else')],
    [
      'court',
      tr('Court'),
      second ? [courtPart(b.court), courtPart(second)].join(' + ') : courtPart(b.court),
    ],
  ]
  return (
    <div className="ticket-stub" aria-hidden={blank || undefined}>
      {data.map(([key, label, value], i) => {
        const inner = (
          <>
            <small>
              {!blank && <i aria-hidden />}
              {label}
            </small>
            {blank ? (
              <span className="ticket-space" />
            ) : (
              <div>
                {i < 2 ? <strong>{value}</strong> : <b>{value}</b>}
                {i === 1 && bookingEnd(b) && <small>{tr('to {0}', bookingEnd(b)!.time)}</small>}
              </div>
            )}
          </>
        )
        return !open || blank ? (
          <div data-ink={key} key={key}>
            {inner}
          </div>
        ) : (
          <button key={key} data-ink={key} type="button" onClick={() => open(i < 2 ? 'clock' : 'place')}>
            {inner}
          </button>
        )
      })}
    </div>
  )
}

export function TicketEdit({
  initial,
  part,
  close,
  save,
}: {
  initial: Booking
  part: Part
  close: () => void
  save: (b: Booking) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [b, set] = useState(initial)
  const { now } = useClub()
  const clock = part === 'clock'
  const at = possibleStarts(b)[b.later ? 1 : 0]
  const invalid = clock ? !at || at <= now || b.minutes < 15 || b.minutes > 300 : !b.venue.trim()
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('h2')?.focus({ preventScroll: true })
    return () => el.close()
  }, [])
  const past = b.day < localTime(now, b.timeZone).day
  return (
    <dialog
      ref={ref}
      className="ticket-fix ask-screen date-ask"
      aria-labelledby="edit-piece"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          close()
      }}
    >
      <div className="ticket-panel">
        <header>
          <h2 tabIndex={-1} id="edit-piece">
            {clock ? tr('Day and time') : tr('Where')}
          </h2>
          <button className="icon-btn" type="button" aria-label={tr('Close')} onClick={close}>
            <X aria-hidden />
          </button>
        </header>
        <When b={b} change={set} hidePlace={clock} hideClock={!clock} alwaysCalendar={clock} omitLink />
        {clock && (past || at <= now) && <div role="alert">{tr('Choose a future time.')}</div>}
        <button type="button" disabled={invalid} className="btn primary" onClick={() => save(b)}>
          {clock ? (
            <>
              <CalendarDays aria-hidden />
              {tr('Use {0} at {1}', shortDay(b.day), b.time)}
            </>
          ) : (
            <>
              <Check aria-hidden />
              {tr('Use this court')}
            </>
          )}
        </button>
      </div>
    </dialog>
  )
}
