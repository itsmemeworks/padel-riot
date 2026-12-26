import { useRef, useState } from 'react'
import {
  CalendarClock,
  CalendarPlus,
  Clock,
  ChevronRight,
  Ellipsis,
  ExternalLink,
  History,
  LogOut,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react'
import { useClub } from './context'
import { active, available, pretty, courtLabel, player, timeLabel, type Game } from './display'
import { useCancelBooking, mayChange } from './ChangeBooking'
import { ChatAlerts } from './ThreadTools'
import { tr, phrase } from './language'
import { cloud } from './edition'
import { NightSheet } from './NightSheet'
import { Share, Stack, Avatar, download } from './ui'
import { PlayerLink } from './PlayerLink'
import { courtHours, courtZone, YourTime } from './TimeZone'
import { fixtureCalendar } from './fixtureCalendar'
import { useMatchReply } from './Home'
import './match-actions.css'

export function Nudge({ m, vacancy = false }: { m: Game; vacancy?: boolean }) {
  const { g, me, admin, base, demo, now } = useClub()
  const [open, set] = useState(false)
  if (
    !admin ||
    m.score ||
    m.starts <= now ||
    (m.slots.length && !(vacancy && m.slots.includes('') && !m.waiting.length)) ||
    m.cancelled
  )
    return null
  const missing = active(g).filter((p) => p.id !== me && m.answers[p.id] === undefined)
  if (!missing.length) return null
  const names = missing.map((p) => p.courtName ?? p.name).join(', ')
  const line = tr('{0}, are you in? 🎾', names)
  const when = [g.name, pretty(m.day, true), courtHours(m), m.venue, courtLabel(g, m)]
    .filter(Boolean)
    .join(' · ')
  // This match address needs a current membership. Never include a joining or device link.
  const url = demo ? '' : location.origin + (cloud ? '/open' : '/') + '#' + base + '/match/' + m.id
  const text = [line, when, url].filter(Boolean).join('\n')
  return (
    <>
      <div className="nudge">
        {available(g, m).length < (m.secondCourt ? 8 : 4) && (
          <span>{tr('{0} yet to reply.', missing.length)}</span>
        )}
        <button
          className="btn soft compact"
          type="button"
          aria-haspopup="dialog"
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true })
            set(true)
          }}
        >
          {tr('Nudge')}
        </button>
      </div>
      {open && (
        <NightSheet
          kind="nudge-preview"
          title={tr('Give them a nudge')}
          close={() => set(false)}
          foot={
            <>
              {typeof navigator.share === 'function' && (
                <Share label={tr('Choose where to send it')} text={text} />
              )}
              <Share copy label={tr('Copy the message')} text={text} />
            </>
          }
        >
          <div className="nudge-to">
            <Stack g={g} list={missing.map((p) => p.id)} size={44} limit={3} />
            <div>
              <b>
                {missing.length === 1
                  ? tr('{0} hasn’t replied', names)
                  : tr('{0} haven’t replied', names)}
              </b>
              <p>{tr('You send it. The app won’t message them for you.')}</p>
            </div>
          </div>
          <div className="nudge-copy">
            <b>{line}</b>
            <span>{when}</span>
            {url && <small>{location.host}/…</small>}
          </div>
          {url && (
            <p>
              {tr(
                'The link opens the match for people already in the squad. It doesn’t let anyone new in.',
              )}
            </p>
          )}
        </NightSheet>
      )}
    </>
  )
}

export function Where({ m, close }: { m: Game; close: () => void }) {
  const { g, me, admin, go, now } = useClub()
  const venue = [m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')
  const by = player(g, m.by)
  const cancel = useCancelBooking(m)
  function calendar() {
    const data = fixtureCalendar(m, venue, 'Padel · ' + m.venue, now)
    download(data, 'padel-' + m.day + '.ics', 'text/calendar;charset=utf-8')
  }
  return (
    <NightSheet
      title={tr('Where and when')}
      kind="match-address"
      close={close}
      foot={
        <>
          {m.link && (
            <a className="btn primary" href={m.link} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              {tr('Open Playtomic')}
            </a>
          )}
          <button type="button" className={'btn ' + (m.link ? 'soft' : 'primary')} onClick={calendar}>
            <CalendarPlus />
            {tr('Add to calendar')}
          </button>
        </>
      }
    >
      <h3 className="ticket-time night-title">
        {pretty(m.day, true)}
        <span>{timeLabel(m)}</span>
      </h3>
      <YourTime b={m} />
      <div className="where-rows">
        <a
          href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(m.venue)}
          rel="noopener noreferrer"
          target="_blank"
        >
          <MapPin />
          <span>
            <b>{m.venue}</b>
            {courtLabel(g, m) && <small>{courtLabel(g, m)}</small>}
          </span>
          <ChevronRight />
        </a>
        <div>
          <Clock />
          {tr('{0} min · {1}', m.minutes, courtZone(m))}
        </div>
        <div>
          {by && <Avatar p={by} size={36} decorative />}
          <span>{phrase('{0} added this', <PlayerLink id={m.by} />)}</span>
        </div>
      </div>
      {mayChange(m, admin, me, now) && (
        <button type="button" className="btn soft" onClick={() => go('edit/' + m.id)}>
          <Pencil />
          {tr('Change the booking')}
        </button>
      )}
      {cancel && (
        <button
          type="button"
          className="plain danger"
          onClick={() => {
            close()
            void cancel()
          }}
        >
          {m.cup ? tr('Cancel Cup booking') : tr('Cancel this match')}
        </button>
      )}
    </NightSheet>
  )
}

export function MatchActions({ m, title, chatting }: { m: Game; title: string; chatting: boolean }) {
  const { g, admin, me, go, now, status, busy } = useClub()
  const [sheet, show] = useState<'menu' | 'booking'>()
  const anchor = useRef<HTMLButtonElement>(null)
  const { giveUp, vote } = useMatchReply(m)
  const cancel = useCancelBooking(m)
  function close() {
    show(undefined)
  }
  function next(action: () => void) {
    close()
    action()
  }
  return (
    <>
      <button
        className="time-trigger"
        type="button"
        aria-haspopup="dialog"
        aria-label={tr('Booking') + ' · ' + title}
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true })
          show('booking')
        }}
      >
        <b>{title}</b>
        <ChevronRight />
      </button>
      {chatting && g.settings.chat ? (
        <ChatAlerts />
      ) : (
        <button
          type="button"
          ref={anchor}
          className="icon-btn"
          aria-label={tr('More')}
          aria-haspopup="dialog"
          aria-expanded={sheet === 'menu'}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true })
            show('menu')
          }}
        >
          <Ellipsis />
        </button>
      )}
      {sheet === 'booking' && <Where m={m} close={close} />}
      {sheet === 'menu' && (
        <NightSheet title={tr('More')} beside={anchor.current} close={close} kind="more-match">
          <button type="button" onClick={() => show('booking')}>
            <MapPin />
            {tr('Where and when')}
          </button>
          <button type="button" onClick={() => go('receipts/' + m.id)}>
            <History />
            {tr('Pick history')}
          </button>
          {g.settings.chat && <ChatAlerts menu />}
          {!m.score && m.starts > now && (
            <button type="button" onClick={() => go('match/' + m.id + '/again')}>
              <CalendarClock />
              {tr('Same time next week')}
            </button>
          )}
          {mayChange(m, admin, me, now) && (
            <button type="button" onClick={() => go('edit/' + m.id)}>
              <Pencil />
              {tr('Edit the booking')}
            </button>
          )}
          {(giveUp || cancel) && <hr />}
          {giveUp && (
            <button
              type="button"
              disabled={busy || status === 'offline'}
              onClick={() => next(() => void vote(false))}
            >
              <LogOut />
              {tr('Give up my place')}
            </button>
          )}
          {cancel && (
            <button
              type="button"
              className="danger"
              disabled={busy || status === 'offline'}
              onClick={() => next(() => void cancel())}
            >
              <Trash2 />
              {tr('Cancel the match')}
            </button>
          )}
        </NightSheet>
      )}
    </>
  )
}
