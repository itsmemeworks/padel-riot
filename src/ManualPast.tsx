import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarClock, MapPin, Upload } from 'lucide-react'
import { useClub } from './context'
import { tr, problemText } from './language'
import {
  name,
  names,
  active,
  player,
  booking,
  possibleStarts,
  scoreError,
  linkIsPlaytomic,
  city,
  shift,
  type Score,
  type Booking,
} from './display'
import { type HistoryEntry } from '../shared/schema'
import { conflict, otherCourt } from '../shared/schedule'
import { initialBooking } from './new-booking'
import { NightCourt } from './NightCourt'
import { TicketRow, TicketEdit, courtPart, type Part } from './BookingTicket'
import { civil } from './TimePaint'
import { CheckLine } from './When'
import { PlayerNames } from './PlayerLink'
import { Stack, Avatar } from './ui'

const sixCells = ['', '', '', '', '', '']
const numbers = [0, 1, 2, 3, 4, 5, 6, 7]

export function pastSets(values: string[], timed: boolean, tiebreak: boolean) {
  const used = values[4] || values[5] ? 3 : values[2] || values[3] ? 2 : 1
  const score: Score = { sets: [], tiebreak, timed }
  for (let i = 0; i < used; i++) {
    const [a, b] = values.slice(i * 2, i * 2 + 2)
    score.sets.push([a === '' ? NaN : Number(a), b === '' ? NaN : Number(b)])
  }
  return score
}

export function ManualPast({
  given,
  mark,
  intro,
  saving,
  pass,
  save,
  needsPass,
}: {
  needsPass?: (entry: HistoryEntry) => boolean
  given?: Booking
  mark: () => void
  intro: (title: string, copy: ReactNode) => ReactNode
  saving: boolean
  pass: (entry?: HistoryEntry) => ReactNode
  save: (entry: HistoryEntry) => void
}) {
  const { g, go, busy, now, status } = useClub()
  const [raw, change] = useState(() => {
    if (given) return given
    const proposed = initialBooking(g.settings.venue, now, g.settings.timeZone, undefined, true)
    // Avoid starting with an error just because yesterday was a match night.
    for (let i = 0; i < 14; i++) {
      if (!conflict(g, proposed)) break
      proposed.day = shift(proposed.day, -1)
    }
    return proposed
  })
  const [edit, setPart] = useState<Part>()
  const [four, set] = useState(['', '', '', ''])
  const [cursor, point] = useState(0)
  const [values, enter] = useState(sixCells)
  const [timed, time] = useState(false)
  const [tie, decider] = useState(false)
  const roster = active(g)
  const slots = four.map((id) => (roster.some((p) => p.id === id) ? id : ''))
  const all = slots.every(Boolean)
  const score = pastSets(values, timed, tie)
  const scoreIssue = scoreError(score)
  const date = possibleStarts(raw)[raw.later ? 1 : 0]
  const where = raw.venue.trim()
  const error =
    !date ||
    date > now ||
    !where ||
    raw.minutes < 15 ||
    raw.minutes > 300 ||
    (raw.link && !linkIsPlaytomic(raw.link))
      ? tr('Check the date, venue, link and duration.')
      : conflict(g, { ...raw, starts: date }) ||
          otherCourt(g, booking('', raw, ''), slots.filter(Boolean))
        ? tr('Duplicate match.')
        : undefined
  const entry: HistoryEntry | undefined =
    all && !error && !scoreIssue ? { booking: raw, slots, score } : undefined
  const input = useRef<(HTMLInputElement | null)[]>([])
  const advance = useRef(false)
  const pad = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (all && advance.current) {
      pad.current?.scrollIntoView({ block: 'nearest' })
      input.current[0]?.focus({ preventScroll: true })
      advance.current = false
    }
  }, [all])
  function choose(id: string) {
    const exists = slots.includes(id)
    const index = exists ? slots.indexOf(id) : slots.indexOf('')
    if (index < 0) return
    mark()
    const next = slots.map((x, i) => (i !== index ? x : exists ? '' : id))
    set(next)
    advance.current = next.every(Boolean)
    // A score entered against a different four must not be reused.
    point(0)
    enter(sixCells)
    time(false)
    decider(false)
  }
  function setCell(i: number, text: string, move = false) {
    if (!/^\d{0,2}$/.test(text)) return
    enter(values.map((v, j) => (j === i ? text : v)))
    mark()
    if (move) {
      const j = Math.min(5, i + 1)
      point(j)
      input.current[j]?.focus({ preventScroll: true })
    }
  }
  const pair = [slots.slice(0, 2), slots.slice(2)]
  const next = slots.indexOf('')
  return (
    <>
      {intro(
        all ? tr('And the score?') : tr('Who played?'),
        tr('It counts straight away, so check it with somebody who was there.'),
      )}
      <div className="past-columns" data-four={all}>
        <section className="past-more">
          <NightCourt
            players={slots.map((id) => (id ? player(g, id) : null))}
            scale={2.1}
            select={(p) => choose(p.id)}
          />
          <div className="past-players" role="group" aria-label={tr('Who played?')}>
            {roster.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={saving || (all && !slots.includes(p.id))}
                aria-pressed={slots.includes(p.id)}
                onClick={() => choose(p.id)}
              >
                <Avatar size={34} p={p} decorative />
                <span>{name(g, p.id)}</span>
              </button>
            ))}
          </div>
          <span className="sr-only" role="status">
            {next === -1 ? tr('And the score?') : tr('Place {0} of four', next + 1)}
          </span>
          <div className="plan-info ticket-ways">
            <TicketRow
              title={
                civil(raw.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) +
                ', ' +
                raw.time
              }
              detail={tr('{0} minutes', raw.minutes) + ', ' + city(raw.timeZone)}
              icon={CalendarClock}
              open={() => setPart('clock')}
            />
            <TicketRow
              title={raw.venue || tr('Where')}
              detail={raw.court ? courtPart(raw.court) : tr('Court not known')}
              icon={MapPin}
              open={() => setPart('place')}
            />
          </div>
          {error && (
            <p className="past-warning" role="alert">
              {error}
            </p>
          )}
        </section>
        <section className="past-more">
          {all && (
            <div className="plan-info past-board" ref={pad}>
              {pair.map((ids, side) => (
                <div key={side} className="past-side">
                  <div>
                    <Stack profiles g={g} list={ids} size={28} />
                    <b>
                      <PlayerNames ids={ids} />
                    </b>
                  </div>
                  <div className="past-sets">
                    {[0, 1, 2].map((k) => {
                      const i = k * 2 + side
                      const first = values[i],
                        second = values[k * 2 + (1 - side)]
                      return (
                        <input
                          key={i}
                          ref={(el) => {
                            input.current[i] = el
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          aria-label={tr('Set {0}', k + 1) + ', ' + names(g, ids)}
                          data-current={cursor === i}
                          data-win={first !== '' && second !== '' && +first > +second}
                          maxLength={2}
                          onFocus={(e) => {
                            point(i)
                            e.currentTarget.select()
                          }}
                          value={first}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && i < 5) {
                              e.preventDefault()
                              input.current[i + 1]?.focus()
                            }
                          }}
                          onChange={(e) => setCell(i, e.currentTarget.value)}
                        />
                      )
                    })}
                  </div>
                </div>
              ))}
              <div className="past-numbers">
                {(tie && cursor >= 4 ? [...numbers, 8, 9, 10] : numbers).map((k) => (
                  <button key={k} type="button" onClick={() => setCell(cursor, String(k), true)}>
                    {k}
                  </button>
                ))}
              </div>
              <CheckLine
                title={tr('Ran out of time')}
                note={tr('The last set didn’t finish')}
                value={timed}
                change={(v) => {
                  time(v)
                  mark()
                  if (v) decider(false)
                }}
              />
              {(values.slice(0, 4).every(Boolean) || tie) && (
                <CheckLine
                  title={tr('Match tie-break')}
                  value={tie}
                  change={(v) => {
                    decider(v)
                    mark()
                    if (v) time(false)
                    point(4)
                  }}
                />
              )}
              {scoreIssue && values.some(Boolean) && (
                <small role="status">{problemText(scoreIssue)}</small>
              )}
              {pass(entry)}
            </div>
          )}
          <div className="plan-info ticket-ways">
            <TicketRow
              icon={Upload}
              title={tr('Got more than one?')}
              detail={tr('Bring in a whole spreadsheet')}
              open={() => go('history')}
            />
          </div>
        </section>
      </div>
      <footer className="ask-act find-save">
        <button
          className="btn primary"
          disabled={!entry || needsPass?.(entry) || saving || busy || status === 'offline'}
          onClick={() => {
            if (entry) save(entry)
          }}
        >
          {saving ? tr('Saving…') : tr('Add it to the league')}
        </button>
      </footer>
      {edit && (
        <TicketEdit
          pastResult
          part={edit}
          initial={raw}
          close={() => setPart(undefined)}
          save={(b) => {
            mark()
            change(b)
            setPart(undefined)
          }}
        />
      )}
    </>
  )
}
