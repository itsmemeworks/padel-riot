import { unopened } from './matchReveal'
import { combineEdits } from './last-word'
import { useState } from 'react'
import { ArrowLeft, Link2 } from 'lucide-react'
import { conflict } from '../shared/schedule'
import { tr, phrase } from './language'
import { useClub } from './context'
import { useDraftExit } from './useDraftExit'
import { CupPlaces } from './CupNight'
import { Stack } from './ui'
import { linkIsPlaytomic, possibleStarts, type Game, type Booking } from './display'
import { When, WhenPreview, weekday, keepFieldVisible } from './When'
import { initialBooking } from './PastGames'
import { courtPart } from './BookingTicket'
import { SecondCourt } from './Question'
import { dayTitle } from './TimePaint'
import { PlayerLink } from './PlayerLink'
import './change-booking.css'

export function mayChange(m: Game, admin: boolean, me: string, now: number) {
  return (
    !m.score &&
    !m.session &&
    !m.cancelled &&
    ((!!m.cup && admin) || (m.starts > now && (admin || m.by === me)))
  )
}
export function canCancel(m: Game, admin: boolean, me: string) {
  return !m.cancelled && !m.score && (admin || (!m.cup && m.by === me && !m.slots.length))
}

export function useCancelBooking(m: Game) {
  const { decide, move, go, admin, me } = useClub()
  if (!canCancel(m, admin, me)) return
  return async (after?: (navigate: () => void) => void) => {
    const question = m.cup ? tr('Cancel Cup booking?') : tr('Cancel {0}’s match?', weekday(m.day))
    const keep = m.cup
      ? tr('The squad gets told. Replies, teams and score calls go with it.') +
        ' ' +
        tr('The Cup will need another match in its place.') +
        ' ' +
        tr('The court stays booked. Cancel that with {0} yourself.', m.venue)
      : (Object.values(m.answers).some(Boolean)
          ? tr('Yes so far · {0}.', Object.values(m.answers).filter(Boolean).length) + ' '
          : '') +
        (m.messages?.length ? tr('The chat goes too.') + ' ' : '') +
        (m.slots.length
          ? tr('The squad gets told. Replies, teams and score calls go with it.') +
            ' ' +
            tr('The court stays booked. Cancel that with {0} yourself.', m.venue)
          : tr('Everyone gets an alert. This doesn’t cancel the court. Do that with {0}.', m.venue))
    if (
      !(await decide(
        m.cup ? tr('Cancel Cup booking') : tr('Cancel the match'),
        question + ' ' + keep,
        true,
        m.slots.length ? tr('Keep the match') : tr('Keep it'),
        'compact',
      ))
    )
      return
    if (await move({ type: 'remove', game: m.id }, tr('Removed'))) {
      const leave = () => go('matches')
      if (after) after(leave)
      else leave()
    }
  }
}

// Replies can change in real time without overwriting an edit. A new court,
// a different start or a concurrent draw must be reviewed before saving.
function snapshot(m: Game) {
  return JSON.stringify([
    m.starts,
    m.day,
    m.time,
    m.later,
    m.timeZone,
    m.minutes,
    m.venue,
    m.court,
    m.secondCourt,
    m.link,
    m.slots,
    m.cup,
    m.session,
  ])
}

export function ChangeBooking({ m }: { m: Game }) {
  const { g, admin, me, now, go, back, move, busy, status } = useClub()
  const [initial, reset] = useState(m)
  const form = (item: Game) => initialBooking(item.venue, now, g.settings.timeZone, item)
  const [b, set] = useState<Booking>(() => form(m))
  const [two, both] = useState(!!m.secondCourt)
  const [other, second] = useState(m.secondCourt ?? '')
  const cancel = useCancelBooking(m)
  const [saving, send] = useState(false)
  const cup = m.cup && admin ? g.cups.find((c) => c.id === m.cup) : undefined
  const locked = !!m.slots.length && !(m.cup && admin)
  const at = possibleStarts(b)[b.later ? 1 : 0]
  const stale = snapshot(m) !== snapshot(initial)
  const possible = mayChange(m, admin, me, now)
  const changed =
    JSON.stringify(b) !== JSON.stringify(form(initial)) ||
    (two ? other.trim() : '') !== (initial.secondCourt ?? '')
  const exit = useDraftExit(changed && possible && !stale, {
    title: tr('Leave without saving?') + ' ' + tr('The original booking stays as it is.'),
    leave: tr('Leave'),
    stay: tr('Stay here'),
  })
  const destination = 'match/' + m.id
  const moving = !!at && m.starts !== at
  const players = Object.keys(m.answers)
  const secondCourt = m.slots.length ? undefined : two ? other.trim() : m.secondCourt ? '' : undefined
  const clash = conflict(g, { ...b, secondCourt: two ? other.trim() : undefined }, m.id)
  const small = g.settings.capacity && g.settings.capacity < 8
  const problem = !b.venue.trim()
    ? tr('Enter a venue.')
    : at && at <= now
      ? tr('Choose a future time.')
      : two &&
          (!b.court.trim() ||
            !other.trim() ||
            b.court.trim().toLowerCase() === other.trim().toLowerCase())
        ? tr('Give each court a different name.')
        : b.link && !linkIsPlaytomic(b.link)
          ? tr('Check the Playtomic link.')
          : ''
  const ready =
    possible &&
    !saving &&
    !busy &&
    status !== 'offline' &&
    changed &&
    !stale &&
    at &&
    !clash &&
    !(locked && moving) &&
    !problem &&
    b.minutes >= 15 &&
    b.minutes <= 300
  async function save() {
    if (!ready) return
    send(true)
    try {
      const answer = await move(
        { type: 'edit', game: m.id, booking: b, secondCourt },
        tr('Booking updated'),
      )
      if (answer) exit(() => go(destination))
    } finally {
      send(false)
    }
  }
  function refresh() {
    reset(m)
    set(form(m))
    both(!!m.secondCourt)
    second(m.secondCourt ?? '')
  }
  const bar = (
    <header className="ask-cap">
      <button type="button" className="icon-btn return" aria-label={tr('Back')} onClick={back}>
        <ArrowLeft />
      </button>
      <b>{cup?.title ?? tr('Change the booking')}</b>
    </header>
  )
  if (!possible || stale) {
    const today = { booking: form(m), second: m.secondCourt ?? '' }
    const yours = { booking: b, second: two ? other : '' }
    const merge =
      possible &&
      changed &&
      combineEdits({ booking: form(initial), second: initial.secondCourt ?? '' }, today, yours)
    const combine =
      merge &&
      (!locked ||
        (possibleStarts(merge.booking)[merge.booking.later ? 1 : 0] === m.starts &&
          merge.second === today.second)) &&
      (!merge.second || !!m.secondCourt || (!m.cup && !small))
    return (
      <div className="date-ask ask-screen change-booking">
        {bar}
        <h1 className="night-shout">{tr('Change the booking')}</h1>
        <p role="alert">
          {possible
            ? tr('The booking changed while you were here.')
            : tr('You can’t change this booking.')}
        </p>
        {possible && changed && (
          <div className="edit-compare">
            {[today, yours].map(({ booking: q, second: c }, index) => (
              <article key={index}>
                <b>{index ? tr('Yours, not saved') : tr('Saved')}</b>
                <strong>
                  {dayTitle(q.day)} · {q.time} · {tr('{0} min', q.minutes)}
                </strong>
                <span>{[q.venue, q.court, c].filter(Boolean).join(' · ')}</span>
                {q.link && today.booking.link !== yours.booking.link && <span dir="ltr">{q.link}</span>}
              </article>
            ))}
          </div>
        )}
        {combine && merge && (
          <button
            className="btn primary"
            onClick={() => {
              reset(m)
              set(merge.booking)
              both(!!merge.second)
              second(merge.second)
            }}
          >
            {tr('Review both changes')}
          </button>
        )}
        {possible && (
          <button className={combine ? 'btn soft' : 'btn primary'} onClick={refresh}>
            {changed ? tr('Drop my change') : tr('Load latest details')}
          </button>
        )}
        <button className="btn soft" onClick={() => go(destination)}>
          {tr('View match')}
        </button>
      </div>
    )
  }
  return (
    <div className="date-ask ask-screen change-booking" onFocus={keepFieldVisible}>
      <div className="booking-split" data-preview>
        <div className="booking-edit">
          {bar}
          <h1 className="night-shout">
            {cup
              ? tr('New time. Same teams.')
              : locked
                ? tr('The four’s picked. The time’s fixed.')
                : moving
                  ? tr('Move it to {0}?', b.day === m.day ? b.time : weekday(b.day))
                  : tr('What’s changed?')}
          </h1>
          {cup && (
            <>
              <p>{tr('A Cup night keeps its draw when it moves. Everyone gets told.')}</p>
              <CupPlaces cup={cup} />
            </>
          )}
          <p>
            {tr(
              'Now: {0}.',
              [dayTitle(m.day), m.time, m.court && courtPart(m.court)].filter(Boolean).join(', '),
            )}
          </p>
          {locked && (
            <div className="change-locked">
              <Link2 aria-hidden />
              {tr('Change the place, court or link. Everyone’s replies stay.')}
            </div>
          )}
          {clash ? (
            <div role="alert" className="change-clash">
              <b>{tr('This booking is already in the calendar.')}</b>
              <p>
                {phrase(
                  '{0} already added it. Pick another time or court.',
                  <PlayerLink id={clash.by} />,
                )}
              </p>
              <button className="plain" onClick={() => go('match/' + clash.id)}>
                {tr('View match')}
              </button>
            </div>
          ) : (
            moving &&
            (cup ? null : m.cup ? (
              <p className="change-locked" role="status">
                {tr('The Cup draw stays together. The players keep their places.')}
              </p>
            ) : (
              <div className="change-replies" role="status">
                <div>
                  {players.length > 0 && <Stack g={g} list={players} limit={5} size={34} />}
                  <b>{players.length} → 0</b>
                </div>
                <span>{tr('Moving it clears their replies and asks everyone again.')}</span>
              </div>
            ))
          )}
          <When
            b={b}
            change={set}
            hideClock={locked}
            omitLink
            extras={
              !m.slots.length && !m.cup && (!small || !!m.secondCourt) ? (
                <SecondCourt
                  two={two}
                  value={other}
                  first={b.court}
                  change={(enabled, value) => {
                    both(enabled)
                    second(value)
                  }}
                />
              ) : null
            }
          />
          <label className="plan-info change-link">
            <b>{tr('Playtomic link')}</b>
            <input
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://…"
              maxLength={1024}
              value={b.link}
              onChange={(e) => set({ ...b, link: e.currentTarget.value })}
            />
          </label>
          {problem && <p role="alert">{problem}</p>}
          {status === 'offline' && <p role="status">{tr('Reconnecting to the squad…')}</p>}
          {cancel && (
            <button
              className="plain danger"
              disabled={saving || busy || status === 'offline'}
              onClick={() => void cancel(exit)}
            >
              {tr('Cancel this match')}
            </button>
          )}
          <div className="ask-act find-save">
            <button
              className="btn primary"
              type="button"
              onClick={save}
              aria-busy={saving}
              disabled={!ready}
            >
              {moving ? (cup ? tr('Move it, keep the teams') : tr('Move it and ask again')) : tr('Save')}
            </button>
          </div>
        </div>
        <WhenPreview
          cup={!!cup}
          b={b}
          title={cup ? tr('Cup night’s moved.') : moving ? tr('It’s moved. Still in?') : undefined}
          slots={cup && !unopened(m, me, now) ? m.slots : undefined}
        />
      </div>
    </div>
  )
}
