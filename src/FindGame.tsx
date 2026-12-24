import { useState } from 'react'
import {
  CalendarDays,
  CalendarCheck,
  CalendarSearch,
  Check,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Clock3,
  FlaskConical,
  Plus,
  Send,
  Users,
  X,
  ArrowUpRight,
} from 'lucide-react'
import { type AvailabilityPoll, type ID, active, city, pretty, shift, zone } from './display'
import {
  dayRange,
  openWindows,
  pollsFull,
  parts,
  pollRange,
  slotKey,
  timeSlots,
  windowResults,
  type GameSlot,
} from '../shared/windows'
import { tr, locale, languageQuery } from './language'
import { useClub } from './context'
import { Page } from './Club'
import { Stack, Share, Tabs } from './ui'
import { PlayerLink } from './PlayerLink'
import './find-game.css'

import { symbol, hours, periodLabel } from './period'
export const slotTitle = (s: GameSlot) => pretty(s.day) + ' · ' + periodLabel(s.part)
function format(day: string, style: Intl.DateTimeFormatOptions) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString(locale(), { ...style, timeZone: 'UTC' })
}
function rangeTitle(from: string, to: string) {
  if (from === to) return pretty(from, true)
  const year = from.slice(0, 4) !== to.slice(0, 4) ? 'numeric' : undefined
  const d = (day: string) => format(day, { day: 'numeric', month: 'short', year })
  return d(from) + ' – ' + d(to)
}
export function PollLimit() {
  const { go } = useClub()
  return (
    <section className="card stack narrow">
      <p role="status">{tr('Eight polls are open. Close one before starting another.')}</p>
      <button className="btn soft" onClick={() => go('matches')}>
        <CalendarSearch /> {tr('View all')} <ChevronRight />
      </button>
    </section>
  )
}

export function StartPoll() {
  const { go } = useClub()
  return (
    <button type="button" className="btn soft find-launch" onClick={() => go('find')}>
      <CalendarSearch />
      {tr('Find a game')}
    </button>
  )
}
function Connection({ p }: { p: AvailabilityPoll }) {
  const { g } = useClub()
  return (
    <span className="find-host">
      <PlayerLink id={p.by} size={25} />
      <span aria-hidden="true">·</span>
      <span>{city(p.timeZone)}</span>
      <span aria-hidden="true">·</span>
      {tr('{0} of {1} replied', Object.keys(p.votes).length, active(g).length)}
    </span>
  )
}
export function PollPreview({ p }: { p: AvailabilityPoll }) {
  const { g, me, go, now } = useClub()
  const best = windowResults(g, p, now).best[0]
  const voted = p.votes[me] !== undefined
  return (
    <section className="card find-preview">
      <CalendarSearch aria-hidden="true" />
      <div>
        <span className="flag">{tr('Find a game')}</span>
        <h2>{rangeTitle(p.from, p.to)}</h2>
        <Connection p={p} />
      </div>
      {best && (
        <div className="find-leading">
          <Stack profiles g={g} list={best.players} size={28} limit={4} />
          <span>
            {slotTitle(best)} <b>{tr('{0} available', best.players.length)}</b>
          </span>
        </div>
      )}
      <button className={'btn ' + (voted ? 'soft' : 'primary')} onClick={() => go('find/' + p.id)}>
        {voted ? tr('View poll') : tr('Add my times')}
        <ChevronRight />
      </button>
    </section>
  )
}

function PeriodGrid({
  slots,
  selected,
  set,
  zoneName,
  disabled,
}: {
  slots: GameSlot[]
  selected: string[]
  set: (next: string[]) => void
  zoneName: string
  disabled: boolean
}) {
  const days = [...new Set(slots.map((s) => s.day))]
  const [step, setStep] = useState(0)
  const page = Math.min(step, Math.max(0, Math.ceil(days.length / 7) - 1))
  const week = days.slice(page * 7, page * 7 + 7)
  const byKey = new Map(slots.map((s) => [s.key, s]))
  const toggle = (keys: string[]) => {
    const remove = keys.every((k) => selected.includes(k))
    const on = new Set(selected)
    for (const k of keys)
      if (remove) on.delete(k)
      else on.add(k)
    set(slots.map((s) => s.key).filter((k) => on.has(k)))
  }
  return (
    <div className="find-grid-wrap">
      <div className="find-toolbar">
        <small>
          <Clock3 size={15} />
          {zoneName}
        </small>
        <button
          type="button"
          className="plain"
          disabled={disabled}
          onClick={() => set(slots.map((s) => s.key))}
        >
          {tr('Any time')}
        </button>
        <button
          type="button"
          className="plain"
          disabled={disabled || !selected.length}
          onClick={() => set([])}
        >
          {tr('Clear')}
        </button>
      </div>
      {days.length > 7 && (
        <div className="find-weeks">
          <button
            type="button"
            className="icon-btn"
            aria-label={tr('Previous')}
            disabled={!page}
            onClick={() => setStep(page - 1)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">{rangeTitle(week[0], week[week.length - 1])}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label={tr('Next')}
            disabled={(page + 1) * 7 >= days.length}
            onClick={() => setStep(page + 1)}
          >
            <ChevronRight />
          </button>
          <small>{tr('Column headings select all dates, including other weeks.')}</small>
        </div>
      )}
      <div className="find-grid" role="group" aria-label={tr('My availability')}>
        <span className="find-day-head">{tr('All day')}</span>
        {parts.map((part) => {
          const Icon = symbol[part]
          const keys = slots.filter((s) => s.part === part).map((s) => s.key)
          return (
            <button
              type="button"
              className={'find-col ' + part}
              key={part}
              aria-label={tr('{0} · all dates', periodLabel(part) + ' ' + hours[part])}
              aria-pressed={!!keys.length && keys.every((k) => selected.includes(k))}
              disabled={disabled || !keys.length}
              onClick={() => toggle(keys)}
            >
              <Icon aria-hidden="true" />
              {periodLabel(part)} <small>{hours[part]}</small>
            </button>
          )
        })}
        {week.map((day) => {
          const choices = parts.map((part) => slotKey(day, part)).filter((key) => byKey.has(key))
          return (
            <div role="group" aria-label={pretty(day, true)} className="find-line" key={day}>
              <button
                type="button"
                className="find-day"
                disabled={disabled}
                aria-pressed={choices.every((k) => selected.includes(k))}
                aria-label={
                  format(day, { weekday: 'short' }) +
                  ' ' +
                  format(day, { day: 'numeric', month: 'short' }) +
                  ' · ' +
                  tr('All day')
                }
                onClick={() => toggle(choices)}
              >
                <b>{format(day, { weekday: 'short' })}</b>{' '}
                <span>{format(day, { day: 'numeric', month: 'short' })}</span>
              </button>
              {parts.map((part) => {
                const key = slotKey(day, part),
                  slot = byKey.get(key)
                if (!slot)
                  return (
                    <span className="find-past" key={part}>
                      –
                    </span>
                  )
                const pressed = selected.includes(key)
                const count = slot.players.length
                return (
                  <button
                    type="button"
                    className="find-cell"
                    data-slot={key}
                    data-ready={count >= 4}
                    key={key}
                    aria-pressed={pressed}
                    disabled={disabled}
                    aria-label={
                      pretty(day, true) +
                      ' · ' +
                      periodLabel(part) +
                      (count ? ' · ' + tr('{0} available', count) : '')
                    }
                    onClick={() => toggle([key])}
                  >
                    {pressed ? <Check aria-hidden="true" /> : count ? null : <Plus aria-hidden="true" />}
                    {count > 0 && (
                      <span>
                        {!pressed && <Users size={15} />}
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
      <p className="find-help">
        {tr('Tap a day or a column heading to select the whole row or column.')}
      </p>
    </div>
  )
}

export function NewPoll() {
  const { g, move, go, now, busy, demo } = useClub()
  const timeZone = g.settings.timeZone ?? zone
  const initial = pollRange(now, timeZone)
  const [from, start] = useState(initial.from),
    [to, end] = useState(initial.to)
  const [picked, pick] = useState<string[]>([])
  if (pollsFull(g, now))
    return (
      <Page title={tr('Find a game')}>
        <PollLimit />
      </Page>
    )
  const days = dayRange(from, to)
  const slots = from >= initial.today ? timeSlots({ from, to, timeZone }, now) : []
  const selected = slots.map((s) => s.key).filter((k) => picked.includes(k))
  function range(a: string, b: string) {
    start(a)
    end(b)
    pick((prev) => prev.filter((k) => k.slice(0, 10) >= a && k.slice(0, 10) <= b))
  }
  const sat = shift(initial.today, (6 - new Date(initial.today + 'T12:00Z').getUTCDay() + 7) % 7)
  const same = openWindows(g, now).find((p) => p.from === from && p.to === to && p.timeZone === timeZone)
  const max = dayRange(from, from).length ? shift(from, 30) : '2099-12-31'
  const valid = !!days.length && from >= initial.today
  async function submit() {
    if (!valid || !slots.length || busy || same) return
    const r = await move(
      { type: 'findGame', from, to, ...(selected.length ? { choices: selected } : {}) },
      demo ? tr('Demo poll created') : tr('Availability check sent'),
    )
    if (r?.windowId) go('find/' + r.windowId)
  }
  return (
    <Page title={tr('Find a game')}>
      <div className="find-layout find-create">
        <div className="stack">
          <section className="card stack find-dates">
            <div className="find-intro">
              <CalendarSearch />
              <div>
                <h2>{tr('Which dates could work?')}</h2>
                <p>{tr('Ask everyone before you book a court. Choose one day or up to 31 days.')}</p>
              </div>
            </div>
            <div className="fields two">
              <label>
                {tr('From')}
                <input
                  type="date"
                  min={initial.today}
                  max="2099-12-31"
                  value={from}
                  onChange={(e) => {
                    const day = e.target.value
                    if (!dayRange(day, day).length) {
                      start(day)
                      return
                    }
                    range(day, dayRange(day, to).length ? to : shift(day, Math.max(0, days.length - 1)))
                  }}
                />
              </label>
              <label>
                {tr('To')}
                <input
                  type="date"
                  min={from || initial.today}
                  max={max}
                  value={to}
                  onChange={(e) => range(from, e.target.value)}
                />
              </label>
            </div>
            <div className="button-row">
              {[
                [initial.from, initial.to, tr('Next 7 days')],
                [sat, shift(sat, 1), tr('Weekend')],
                [from, from, tr('One day')],
              ].map(([a, b, label]) => (
                <button
                  type="button"
                  key={label}
                  className="btn compact ghost"
                  aria-pressed={from === a && to === b}
                  disabled={!a}
                  onClick={() => range(a, b)}
                >
                  {label}
                </button>
              ))}
            </div>
            {!valid ? (
              <p role="alert">{tr('Choose up to 31 days starting today or later.')}</p>
            ) : !slots.length ? (
              <p role="alert">{tr('Choose a future time.')}</p>
            ) : null}
            {same && (
              <div role="status" className="hint stack">
                {tr('There’s already a poll for these dates.')}
                <button className="btn soft" onClick={() => go('find/' + same.id)}>
                  {tr('View poll')}
                  <ChevronRight />
                </button>
              </div>
            )}
            <p className="find-disclaimer">
              {tr('This asks who’s free. Nobody is booked in and rotation stays the same.')}
            </p>
          </section>
        </div>
        {!!slots.length && !same && (
          <section className="card find-picks">
            <div className="side-by">
              <h2>{tr('My availability')}</h2>
              <small>{tr('Optional')}</small>
            </div>
            <PeriodGrid
              slots={slots}
              selected={selected}
              set={pick}
              zoneName={city(timeZone)}
              disabled={busy}
            />
            <div className="find-save">
              <button className="btn primary" disabled={busy} onClick={submit}>
                <Send />
                {tr('Start poll')}
              </button>
              <small aria-live="polite">
                {selected.length ? tr('{0} selected', selected.length) : tr('You can reply later.')}
              </small>
            </div>
          </section>
        )}
      </div>
    </Page>
  )
}

function People({ ids, label }: { ids: ID[]; label: string }) {
  return ids.length ? (
    <div className="find-people">
      <small>
        {label} · {ids.length}
      </small>
      <div>
        {ids.map((id) => (
          <PlayerLink id={id} size={24} key={id} />
        ))}
      </div>
    </div>
  ) : null
}
function ResultRow({ p, s, first }: { p: AvailabilityPoll; s: GameSlot; first: boolean }) {
  const { admin, me, go } = useClub()
  const ready = s.players.length >= 4
  const Icon = symbol[s.part]
  return (
    <article className={'find-result' + (ready ? ' ready' : '')} data-best={first} data-choice={s.key}>
      <div className="find-bar">
        <Icon aria-hidden="true" />
        <strong>{slotTitle(s)}</strong>
        <span>
          {ready ? <Check /> : <Users />}
          {s.players.length}
        </span>
      </div>
      <div className="find-faces">
        {s.players.map((id) => (
          <PlayerLink id={id} key={id} size={24} showForm />
        ))}
      </div>
      {ready && (admin || p.by === me) && (
        <button
          type="button"
          className="btn compact ghost"
          onClick={() => go('find/' + p.id + '/' + s.key)}
        >
          {tr('Add booking')}
          <ChevronRight />
        </button>
      )}
    </article>
  )
}
function Results({ p }: { p: AvailabilityPoll }) {
  const { decide, g, now, me, admin, busy, move, go } = useClub()
  const [more, expand] = useState(false)
  const { best, pending, unavailable } = windowResults(g, p, now)
  const ready = best.some((s) => s.players.length >= 4)
  const manage = admin || me === p.by
  return (
    <section className="card find-results stack">
      <div className="side-by">
        <h2>{tr('Best times')}</h2>
        {ready && (
          <span className="find-quorum">
            <CalendarCheck />
            {tr('Four or more')}
          </span>
        )}
      </div>
      {!best.length ? (
        <p>{tr('The best times will appear as people reply.')}</p>
      ) : (
        <div className="find-ranks">
          {(more ? best : best.slice(0, 3)).map((s, i) => (
            <ResultRow key={s.key} p={p} s={s} first={i === 0} />
          ))}
          {best.length > 3 && (
            <button className="plain" aria-expanded={more} onClick={() => expand(!more)}>
              {more ? tr('Show less') : tr('All times · {0}', best.length)}
              <ChevronDown size={17} />
            </button>
          )}
        </div>
      )}
      {ready && manage && (
        <div className="find-book-help">
          <p>
            {tr(
              'Book a court first, then add the booking here. Everyone confirms the exact time separately.',
            )}
          </p>
          <a href="https://app.playtomic.com/" className="plain" target="_blank" rel="noreferrer">
            {tr('Open Playtomic')}
            <ArrowUpRight size={16} />
          </a>
        </div>
      )}
      <People ids={pending} label={tr('Still to reply')} />
      <People ids={unavailable} label={tr('No times work')} />
      {manage && (
        <button
          className="plain find-close"
          disabled={busy}
          onClick={async () => {
            if (
              (await decide(tr('Close poll'), tr('Close this availability check?'))) &&
              (await move({ type: 'closePoll', poll: p.id }))
            )
              go('matches')
          }}
        >
          <X />
          {tr('Close poll')}
        </button>
      )}
    </section>
  )
}

function ReplyGrid({ p, showResults }: { p: AvailabilityPoll; showResults: () => void }) {
  const { me, g, now, busy, move } = useClub()
  const { slots } = windowResults(g, p, now)
  const saved = p.votes[me] ?? null
  const [draft, edit] = useState<{ next: string[]; previous: string[] | null }>()
  const selected = slots.filter((s) => (draft?.next ?? saved ?? []).includes(s.key)).map((s) => s.key)
  const stale = !!draft && JSON.stringify(draft.previous) !== JSON.stringify(saved)
  const changed = JSON.stringify(saved) !== JSON.stringify(selected)
  const adjust = (next: string[]) =>
    edit({ next, previous: draft?.previous === undefined ? saved : draft.previous })
  async function reply(choices: string[]) {
    if (busy || stale) return
    if (
      await move(
        { type: 'windowVote', poll: p.id, choices, previous: saved },
        choices.length ? tr('Availability saved') : tr('Marked unavailable'),
      )
    ) {
      edit(undefined)
      showResults()
    }
  }
  return (
    <section className="card find-picks">
      <h2>{tr('My availability')}</h2>
      <p>{tr('Pick all the times you’re free. Numbers show saved replies.')}</p>
      <PeriodGrid
        slots={slots}
        selected={selected}
        set={adjust}
        zoneName={city(p.timeZone)}
        disabled={busy || stale}
      />
      {stale ? (
        <div role="status" className="hint stack">
          {tr('Your reply changed on another device. Check your times and try again.')}
          <button className="btn soft" onClick={() => edit(undefined)}>
            {tr('View latest reply')}
          </button>
        </div>
      ) : (
        <div className="find-save">
          <button
            className={'btn ' + (changed && selected.length ? 'primary' : 'soft')}
            disabled={busy || !changed}
            onClick={() => reply(selected)}
          >
            {changed ? (
              selected.length ? (
                <>
                  <Check />
                  {tr('Save availability')}
                </>
              ) : (
                <>
                  <X />
                  {tr('No times work')}
                </>
              )
            ) : (
              <>
                <Check />
                {saved?.length ? tr('Availability saved') : tr('Marked unavailable')}
              </>
            )}
          </button>
          <small aria-live="polite">
            {selected.length
              ? tr('{0} selected', selected.length)
              : saved !== null && !changed
                ? tr('You can change your reply.')
                : tr('You can reply later.')}
          </small>
        </div>
      )}
    </section>
  )
}

export function PollPage({ p }: { p: AvailabilityPoll }) {
  const { base, demo, me, g } = useClub()
  const [tab, setTab] = useState(p.votes[me] !== undefined ? 'best' : 'mine')
  function showResults() {
    setTab('best')
    if (window.matchMedia('(max-width: 900px)').matches) window.scrollTo({ top: 0 })
  }
  const title = rangeTitle(p.from, p.to)
  const link = location.origin + '/' + languageQuery() + '#' + base + '/find/' + p.id
  const text = [
    '🎾 ' + g.name + ' · ' + tr('Who’s free?'),
    title + ' · ' + city(p.timeZone),
    tr('No court booked yet'),
    ...(demo ? [] : [link]),
  ].join('\n')
  const simulate = demo && active(g).some((x) => x.id !== me && !p.votes[x.id])
  return (
    <Page title={tr('Find a game')} action={<Share label={tr('Share')} text={text} />}>
      <header className="find-head">
        <div>
          <h2>{title}</h2>
          <Connection p={p} />
        </div>
        {simulate ? (
          <button
            type="button"
            className="btn soft compact"
            onClick={() => {
              demo('replies', p.id)
              showResults()
            }}
          >
            <FlaskConical />
            {tr('Simulate replies')}
          </button>
        ) : (
          <small>{tr('No court booked yet')}</small>
        )}
      </header>
      <div className="find-mobile-tabs">
        <Tabs
          label={tr('Find a game')}
          value={tab}
          options={[
            ['mine', tr('My availability')],
            ['best', tr('Best times')],
          ]}
          onChange={setTab}
        />
      </div>
      <div className="find-layout" data-tab={tab}>
        <ReplyGrid key={me} p={p} showResults={showResults} />
        <Results p={p} />
      </div>
    </Page>
  )
}
export function PollClosed() {
  const { go } = useClub()
  return (
    <Page title={tr('Find a game')}>
      <section className="card stack">
        <h2>
          <CalendarDays />
          {tr('This poll is closed.')}
        </h2>
        <div className="button-row">
          <button className="btn primary" onClick={() => go('matches')}>
            {tr('Matches')}
          </button>
          <StartPoll />
        </div>
      </section>
    </Page>
  )
}
