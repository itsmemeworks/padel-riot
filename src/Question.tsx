import { useState } from 'react'
import { CalendarCheck, ChevronRight, Send, Check, X } from 'lucide-react'
import { availability, conflict, openPolls } from '../shared/schedule'
import { fitsSlot, windowBooking, pollsFull, type GameSlot } from '../shared/windows'
import { useClub } from './context'
import {
  type Booking,
  type Poll,
  type AvailabilityPoll,
  localTime,
  linkIsPlaytomic,
  shift,
  possibleStarts,
  name,
  active,
  city,
  sameZone,
} from './display'
import { dayTitle } from './TimePaint'
import { tr, languageQuery } from './language'
import { PollTop, PollLimit, PollClosed, longSlot, ClosePollButton } from './FindGame'
import { CheckLine, When, WhenPreview, weekday, bookingEnd } from './When'
import { NightCourt } from './NightCourt'
import { YourTime, courtHours } from './TimeZone'
import { Share, Stack } from './ui'
import { PlayerLink } from './PlayerLink'

type QProps = { seed?: Booking; p?: Poll; windowChoice?: { p: AvailabilityPoll; slot: GameSlot } }
function questionTime(day: string, time: string) {
  return dayTitle(day) + ', ' + time
}
export function AskOrBook({ seed, p, windowChoice }: QProps) {
  const { g, me, now, go, busy, status, move, toast, admin } = useClub()
  const asking = !p && !windowChoice
  const authorized = asking || admin || (p?.by ?? windowChoice?.p.by) === me
  const [b, set] = useState<Booking>(() =>
    seed
      ? { ...seed, link: '', court: '' }
      : windowChoice
        ? windowBooking(g, windowChoice.p, windowChoice.slot)
        : (p && availability(g, now, p.id)) || {
            venue: g.settings.venue,
            day: shift(localTime(now, g.settings.timeZone).day, 1),
            time: '19:00',
            timeZone: g.settings.timeZone,
            minutes: 90,
            court: '',
            link: '',
          },
  )
  const [can, reply] = useState(false)
  const [confirmed, check] = useState(false)
  const [two, both] = useState(false)
  const [courtTwo, second] = useState('')
  const [sending, send] = useState(false)
  if (!authorized) return <PollClosed />
  const day = weekday(b.day)
  const starts = possibleStarts(b)
  const start = starts[b.later ? 1 : 0]
  const wrong = windowChoice && !fitsSlot(b, windowChoice.p, windowChoice.slot.key)
  const taken = windowChoice && windowChoice.slot.players.length < 4
  const full = asking && pollsFull(g, now)
  const selected = windowChoice?.slot
  const positive =
    selected?.players ??
    (p
      ? active(g)
          .filter((x) => p.votes[x.id])
          .map((x) => x.id)
      : [])
  const busyCourt =
    !asking &&
    two &&
    (!b.court.trim() ||
      !courtTwo.trim() ||
      b.court.trim().toLowerCase() === courtTwo.trim().toLowerCase())
  const existing = conflict(g, { ...b, secondCourt: two ? courtTwo : undefined })
  const open = asking && openPolls(g, now).find((x) => x.starts === start)
  const zoneConfirm = starts.length === 2
  const needsTick = !asking || zoneConfirm
  const count = positive.length
  const place = existing?.by
  const occupied = !!existing || !!open
  const blocked =
    busy ||
    sending ||
    status === 'offline' ||
    !start ||
    start <= now ||
    full ||
    wrong ||
    taken ||
    occupied ||
    busyCourt ||
    !b.venue.trim() ||
    b.minutes < 15 ||
    b.minutes > 300 ||
    !Number.isInteger(b.minutes) ||
    (needsTick && !confirmed) ||
    !!(b.link && !linkIsPlaytomic(b.link))
  const title = asking ? tr('Ask about one time') : selected ? longSlot(selected) : dayTitle(b.day)
  const heading = asking
    ? tr('{0} at {1}, anyone?', day, b.time)
    : selected
      ? tr('What time did you get?')
      : count === 4
        ? tr('{0}’s got four. Which court?', weekday(p!.day))
        : tr('Which court?')
  function change(next: Booking) {
    set(next)
    check(false)
  }
  async function submit() {
    if (blocked) return
    send(true)
    try {
      if (asking) {
        // A question and its author’s reply are separate existing writes. Never send the
        // question again if the reply loses a race. Only a newly returned poll is eligible.
        const prior = new Set(g.polls?.map((x) => x.id))
        const result = await move(
          { type: 'ask', booking: { ...b, court: '', link: '' } },
          tr('Availability check sent'),
        )
        if (!result) return
        const created = result.board?.group.polls?.find(
          (x) => !prior.has(x.id) && x.by === me && x.starts === start,
        )
        if (
          can &&
          (!created || !(await move({ type: 'vote', poll: created.id, yes: true }, tr('I’m free'))))
        )
          toast(tr('The question’s out. Tap I can to add your reply.'), true)
        go(created ? 'ask/detail/' + created.id : 'matches')
        return
      }
      const r = await move(
        {
          type: 'book',
          booking: b,
          poll: p?.id ?? windowChoice?.p.id,
          slot: selected?.key,
          secondCourt: two ? courtTwo.trim() : undefined,
        },
        tr('Squad notified'),
      )
      if (r?.game) go('match/' + r.game)
    } finally {
      send(false)
    }
  }
  return (
    <div className="date-ask ask-screen booking-page">
      <PollTop
        title={
          asking ? (
            title
          ) : (
            <time dateTime={b.day} title={dayTitle(b.day)}>
              {title}
              {selected && <span className="sr"> · {dayTitle(b.day)}</span>}
            </time>
          )
        }
      />
      <div className="booking-split">
        <div className="booking-edit">
          <h1 className="night-shout">{heading}</h1>
          {asking ? (
            <p>{tr('A quick yes or no. No court needed until four of you can.')}</p>
          ) : (
            <>
              {count > 0 && (selected || count !== 4) && (
                <div className="agreed-line">
                  <Stack g={g} list={positive} profiles limit={6} />
                  <b>
                    {selected
                      ? tr('{0} said {1}', count, longSlot(selected))
                      : tr('{0} available', count)}
                  </b>
                </div>
              )}
              {!selected && (
                <p>{tr('Everyone gets asked again now it’s real, because “could” isn’t “will”.')}</p>
              )}
            </>
          )}
          {full ? (
            <PollLimit />
          ) : (
            <>
              <When
                b={b}
                change={change}
                fixed={!asking}
                ask={asking}
                extras={
                  !g.settings.capacity || g.settings.capacity >= 8 ? (
                    <SecondCourt
                      first={b.court}
                      two={two}
                      value={courtTwo}
                      change={(t, v) => {
                        both(t)
                        second(v)
                        check(false)
                      }}
                    />
                  ) : null
                }
              />
              <div className="plan-info">
                {asking && (
                  <>
                    <CheckLine className="vote-author" title={tr('I can')} value={can} change={reply} />
                    <button type="button" className="week-instead" onClick={() => go('find')}>
                      <CalendarCheck aria-hidden />
                      <span>
                        <b>{tr('Not sure of the day?')}</b>
                        <small>{tr('Ask about a whole week at once')}</small>
                      </span>
                      <ChevronRight />
                    </button>
                  </>
                )}
                {needsTick && (
                  <CheckLine
                    className="court-confirm"
                    title={
                      asking
                        ? tr('I’ve checked the date and time')
                        : tr('The court’s booked with the club')
                    }
                    note={asking ? undefined : tr('Padel Riot doesn’t book or pay for courts')}
                    value={confirmed}
                    change={check}
                  />
                )}
              </div>
              {occupied ? (
                <div role="alert" className="plan-info">
                  <b>
                    {place
                      ? tr('{0} beat you to it.', name(g, place))
                      : tr('This booking is already in the calendar.')}
                  </b>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      go(existing ? 'match/' + existing.id : open ? 'ask/detail/' + open.id : 'matches')
                    }
                  >
                    {existing ? tr('View match') : tr('Open the poll')}
                  </button>
                </div>
              ) : taken || wrong || busyCourt || (start && start <= now) ? (
                <div role="alert" className="plan-info">
                  {taken
                    ? tr('Fewer than four players are free. Check the poll again.')
                    : wrong
                      ? tr('Check the date and time against the selected slot.') +
                        ' ' +
                        longSlot(selected!)
                      : busyCourt
                        ? tr('Give each court a different name.')
                        : tr('Choose a future start time.')}
                  {windowChoice && (
                    <button
                      className="btn"
                      type="button"
                      onClick={() => go('find/' + windowChoice.p.id)}
                    >
                      {tr('View poll')}
                    </button>
                  )}
                </div>
              ) : null}
              {status === 'offline' && (
                <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>
              )}
              <div className="ask-act find-save">
                <button
                  type="button"
                  className="btn primary"
                  onClick={submit}
                  disabled={blocked}
                  aria-busy={sending}
                >
                  <Send aria-hidden />
                  {sending ? tr('Telling everyone') : asking ? tr('Ask everyone') : tr('Tell everyone')}
                </button>
              </div>
            </>
          )}
        </div>
        {!full && <WhenPreview b={b} ask={asking} />}
      </div>
    </div>
  )
}

export function SecondCourt({
  two,
  value,
  first,
  change,
}: {
  two: boolean
  first: string
  value: string
  change: (two: boolean, court: string) => void
}) {
  const used = first.trim().replace(/^Court /i, '')
  return (
    <div className="second-choice">
      <CheckLine
        title={tr('Two courts')}
        note={tr('You’ll need eight yeses to pick teams')}
        value={two}
        change={(v) => change(v, value)}
      />
      {two && (
        <>
          <div>
            <b>{tr('The other court')}</b>
            {first && <small> · {tr('Not {0} as well', first)}</small>}
          </div>
          <div className="when-picks" role="group" aria-label={tr('The other court')}>
            {['1', '2', '3', '4']
              .filter((x) => x !== used)
              .map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={n === value}
                  onClick={() => change(true, n === value ? '' : n)}
                >
                  {n}
                </button>
              ))}
          </div>
          <label>
            {tr('Second court')}
            <input value={value} maxLength={30} onChange={(e) => change(true, e.target.value)} />
          </label>
        </>
      )}
    </div>
  )
}

export function Question({ p }: { p: Poll }) {
  const { me, g, admin, busy, move, go, demo, base, status } = useClub()
  const manage = admin || p.by === me
  const who = active(g)
  const yes = who.filter((x) => p.votes[x.id] === true)
  const no = who.filter((x) => p.votes[x.id] === false)
  const others = who.filter((x) => p.votes[x.id] === undefined)
  const silent = others.filter((x) => x.id !== me).map((x) => x.courtName ?? x.name)
  const can = yes.length
  const day = weekday(p.day)
  const end = bookingEnd(p)
  const top =
    can === 4
      ? tr('Four for {0}. Get a court.', day)
      : can > 4
        ? tr('{0} available', can)
        : can === 3
          ? tr('Three can. One to go.')
          : can === 2
            ? tr('Two can. Two to go.')
            : can === 1
              ? p.by === me && p.votes[me]
                ? tr('Asked. You make one.')
                : tr('One can. Three to go.')
              : tr('Who’s free?')
  const label = questionTime(p.day, p.time)
  const content = [
    tr('Who’s free?'),
    dayTitle(p.day) + ' · ' + courtHours(p),
    p.venue,
    tr('This asks who’s free. Nobody is booked in and rotation stays the same.'),
  ]
  if (!demo) content.push(location.origin + '/' + languageQuery() + '#' + base + '/ask/detail/' + p.id)
  const action = manage && (
    <div className="ask-act find-save">
      <button
        type="button"
        className={'btn ' + (can >= 4 ? 'primary' : 'soft')}
        onClick={() => go('poll/' + p.id)}
      >
        <CalendarCheck />
        {tr('We’ve booked it')}
      </button>
      <ClosePollButton by={p.by} id={p.id} single n={can} />
    </div>
  )
  return (
    <div className="date-ask ask-screen">
      <PollTop title={label} action={<Share text={content.join('\n')} />} />
      <div className="booking-split ask-detail">
        <div className="booking-edit">
          <h1 className="night-shout" aria-live="polite">
            {top}
          </h1>
          <p>
            {tr('{0} to {1}, probably {2}. No court yet.', label, end?.time ?? p.time, p.venue)}
            {!sameZone(p.timeZone) && ' · ' + city(p.timeZone)}
          </p>
          <YourTime b={p} />
          <NightCourt
            players={Array.from({ length: Math.max(4, can) }, (_, i) => yes[i])}
            layout={can > 4 ? 'net' : 'partners'}
            moment="find"
            select={(who) => go('player/' + who.id)}
            turf="blue"
          />
          <div className="when-reply" role="group" aria-label={tr('Who’s free?')}>
            {[true, false].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={p.votes[me] === value}
                disabled={busy || status === 'offline'}
                onClick={() =>
                  move(
                    { type: 'vote', poll: p.id, yes: value },
                    value ? tr('I’m free') : tr('Marked unavailable'),
                  )
                }
              >
                {value ? tr('I can') : tr('I can’t')}
              </button>
            ))}
          </div>
          {status === 'offline' && (
            <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>
          )}
        </div>
        <div className="booking-edit">
          <div className="agreed-line">
            <h2>{tr('Who’s said what')}</h2>
            {silent.length > 0 && (
              <Share
                label={tr('Nudge')}
                text={[tr('{0}, are you in? 🎾', silent.join(', ')), ...content].join('\n')}
              />
            )}
          </div>
          <div className="agreed-line">
            <PlayerLink id={p.by} caption={tr('Asked by')} size={27} />
          </div>
          <div className="plan-info said-list">
            {[...yes, ...no, ...others].map((x) => (
              <div key={x.id} className="said">
                <PlayerLink id={x.id} size={38} showForm />
                <span>
                  {p.votes[x.id] === true ? (
                    <>
                      <Check size={17} />
                      {tr('Free')}
                    </>
                  ) : p.votes[x.id] === false ? (
                    <>
                      <X size={17} />
                      {tr('Can’t do {0}', day)}
                    </>
                  ) : (
                    tr('Hasn’t said')
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {action}
    </div>
  )
}
