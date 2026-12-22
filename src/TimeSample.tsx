import { Fragment, useState } from 'react'
import { ArrowRight, CalendarSearch, Check, Users, RotateCcw } from 'lucide-react'
import { exampleGroup } from '../shared/demo'
import { dayRange, parts, slotKey, windowResults } from '../shared/windows'
import { locale, tr } from './language'
import { hours, periodLabel, symbol } from './period'
import { Stack, Burst, useReducedMotion } from './ui'

// A fixed Friday to Sunday, just like the other Thursday Club samples.
// The same tally and time-of-day boundaries drive the real squad poll.
const squad = exampleGroup(5, 'UTC')
const weekend = dayRange('2027-01-08', '2027-01-10')
const keys = weekend.flatMap((d) => parts.map((p) => slotKey(d, p)))
const available = (...i: number[]) => i.map((k) => keys[k])
const votes = {
  p1: available(0, 2, 3, 6),
  p2: available(1, 2, 5, 7),
  p3: available(1, 2, 3, 7),
  p4: available(3, 4, 5, 6, 7),
}
function dayName(day: string, weekday: 'long' | 'short' = 'long') {
  return new Date(day + 'T12:00:00Z').toLocaleDateString(locale(), { timeZone: 'UTC', weekday })
}

export type EarlyPoll = { slots: string[]; current: string; focused: boolean; visible: boolean }

export function readEarlyPoll(): EarlyPoll | undefined {
  const grid = document.querySelector('#root .weekend-grid')
  if (!grid) return
  const slots = Array.from(grid.querySelectorAll<HTMLInputElement>('input:checked'), (el) => el.value)
  const focused = grid.querySelector<HTMLInputElement>('input:focus')
  if (!slots.length && !focused) return
  // On touch browsers that don't focus a tapped checkbox, prefer a playable time.
  const fourth = grid.querySelector<HTMLInputElement>('[data-people="3"] input:checked')
  const { top, bottom } = grid.getBoundingClientRect()
  return {
    slots,
    current: focused?.value ?? fourth?.value ?? slots[0],
    focused: !!focused,
    visible: bottom > 0 && top < window.innerHeight,
  }
}

export function TimeSample({ paused, early }: { paused: boolean; early?: EarlyPoll }) {
  const [mine, mark] = useState(() => keys.filter((key) => early?.slots.includes(key)))
  const [current, inspect] = useState(early && keys.includes(early.current) ? early.current : keys[2])
  const reduced = useReducedMotion()
  const { slots } = windowResults(
    squad,
    {
      id: 'weekend',
      by: 'p1',
      from: weekend[0],
      to: weekend[2],
      timeZone: 'UTC',
      votes: { ...votes, p0: mine },
    },
    Date.UTC(2027, 0, 7),
  )
  const chosen = slots.find((s) => s.key === current)!
  const ready = chosen.players.length >= 4
  const faces = chosen.players.filter((id) => id !== squad.owner)
  if (mine.includes(current)) faces.push(squad.owner)
  const names = faces.map((id) =>
    id === squad.owner ? tr('You') : squad.players.find((p) => p.id === id)!.name,
  )
  const slotLabel = dayName(chosen.day) + ' · ' + periodLabel(chosen.part)
  return (
    <section className="time-sample" id="find-time" aria-labelledby="time-head">
      <div className="frame feature arrive">
        <div className="sell">
          <div className="label">
            <CalendarSearch aria-hidden="true" />
            {tr('Find a time')}
          </div>
          <h2 id="time-head">
            {tr('Thursday’s off.')} <em>{tr('Friday?')}</em>
          </h2>
          <p>{tr('Everyone’s free “most nights”. Just never the same night.')}</p>
          <p>
            {tr(
              'Share a date range. Your mates tap the mornings, afternoons and evenings they can play. Get an alert when four line up, then book the court as usual.',
            )}
          </p>
          <a className="btn primary" href="#demo/find">
            {tr('Try the full poll')}
            <ArrowRight aria-hidden="true" />
          </a>
        </div>
        <div className="weekend">
          <div className="side-by">
            <h3>{tr('Find a game')}</h3>
            <span className="sample-flag">{tr('Sample')}</span>
          </div>
          <p id="weekend-tip">{tr('Tap a time to join in. Try Friday evening.')}</p>
          <div
            className="weekend-grid"
            role="group"
            aria-label={tr('My availability')}
            aria-describedby="weekend-tip"
          >
            <span />
            {parts.map((part) => {
              const Icon = symbol[part]
              return (
                <span key={part}>
                  <Icon aria-hidden="true" />
                  <span>{periodLabel(part)}</span>
                  <abbr title={periodLabel(part)}>{hours[part]}</abbr>
                </span>
              )
            })}
            {weekend.map((day, i) => (
              <Fragment key={day}>
                <b>
                  <span>{dayName(day)}</span>
                  <abbr title={dayName(day)}>{dayName(day, 'short')}</abbr>
                </b>
                {slots.slice(i * 3, i * 3 + 3).map(({ key, part, players }) => {
                  const count = players.length
                  const pressed = mine.includes(key)
                  const label = [dayName(day), periodLabel(part), tr('{0} available', count)].join(' · ')
                  // The build-time HTML is visible before the interactive bundle or
                  // translation arrives. Native inputs give immediate feedback even then.
                  if (typeof document === 'undefined') {
                    return (
                      <label
                        key={key}
                        className="early-slot"
                        data-people={count}
                        data-current={key === current}
                      >
                        <input type="checkbox" value={key} aria-label={label} autoComplete="off" />
                        <span>
                          <Users aria-hidden="true" />
                          {count}
                        </span>
                        <span>
                          <Check aria-hidden="true" />
                          {count + 1}
                        </span>
                      </label>
                    )
                  }
                  const Icon = pressed ? Check : Users
                  return (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={pressed}
                      data-people={count}
                      data-current={key === current}
                      aria-label={label}
                      onClick={() => {
                        inspect(key)
                        mark(pressed ? mine.filter((x) => x !== key) : [...mine, key])
                      }}
                    >
                      <Icon aria-hidden="true" />
                      <span key={count}>{count}</span>
                    </button>
                  )
                })}
              </Fragment>
            ))}
          </div>
          <div className="weekend-result" data-ready={ready} role="status" aria-atomic="true">
            <div>
              <small>{slotLabel}</small>
              <strong>{ready ? tr('That’s four. Game on!') : tr('{0} available', faces.length)}</strong>
              <span>{names.join(', ') || '–'}</span>
            </div>
            <div aria-hidden="true">
              <Stack g={squad} list={faces} size={35} />
              {!paused && !reduced && ready && <Burst key={current} count={16} />}
            </div>
          </div>
          <button
            type="button"
            className="plain weekend-reset"
            disabled={!mine.length && current === keys[2]}
            onClick={() => {
              mark([])
              inspect(keys[2])
            }}
          >
            <RotateCcw aria-hidden="true" />
            {tr('Reset poll')}
          </button>
        </div>
      </div>
    </section>
  )
}
