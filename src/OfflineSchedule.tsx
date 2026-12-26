import { useEffect, useState } from 'react'
import { WifiOff, MapPin, RefreshCw, Users, Flag } from 'lucide-react'
import { useTheme } from './Theme'
import { locale, tr } from './language'
import { city, clockLabel, pretty, timeLabel } from './display'
import { lastSchedule, scheduleKey } from './offline'
import { NightCourt } from './NightCourt'
import { useWidth } from './useWidth'
import './offline.css'

const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone
function recorded(when: number) {
  const then = new Date(when)
  const time = clockLabel(when, here())
  return then.toDateString() === new Date().toDateString()
    ? time
    : then.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) +
        ' · ' +
        time
}

export function NetworkStrip({ updated, message }: { updated: number; message?: string }) {
  return (
    <div className="signal-strip network-strip" role="status">
      <WifiOff aria-hidden />
      <span>{message || tr('No connection. This is from {0}.', recorded(updated))}</span>
      <button type="button" onClick={() => window.dispatchEvent(new Event('riot:refresh'))}>
        {tr('Try now')}
      </button>
    </div>
  )
}

// No photos, account IDs, invites or links. An initial is enough here.
export function QuietCourt({ names = [], loading = false }: { names?: string[]; loading?: boolean }) {
  const wide = useWidth(640)
  const dark = useTheme()
  return (
    <div aria-hidden className={loading ? 'opening-court' : 'silent-court'}>
      <NightCourt
        night={dark}
        moment="court"
        camera={wide ? 'corner' : 'side'}
        scale={wide ? 1.8 : 2.1}
        layout={names.length ? 'partners' : 'empty'}
        motion={false}
        players={names.slice(0, 4).map((name, i) => ({ id: String(i), colour: i, name }))}
      />
    </div>
  )
}

export function OfflineSchedule({
  id,
  retry,
  signingOut = false,
  opening = false,
  slow = false,
}: {
  id?: string
  retry: () => void
  signingOut?: boolean
  opening?: boolean
  slow?: boolean
}) {
  const dark = useTheme()
  const [, refresh] = useState(0)
  useEffect(() => {
    function changed(e: StorageEvent) {
      if (e.key === scheduleKey || !e.key) refresh((n) => n + 1)
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  const saved = lastSchedule(id)
  const games = saved?.games.slice(0, 4) ?? []
  const first = games[0]
  const day =
    first &&
    new Date(first.day + 'T12:00:00Z').toLocaleDateString(locale(), { timeZone: 'UTC', weekday: 'long' })
  return (
    <div data-theme={dark ? 'night' : 'day'}>
      <main
        className={'app offline-schedule' + (dark ? '' : ' day')}
        data-moment="work"
        data-squad-mark={saved?.palette}
      >
        <div className="offline-wrap">
          <header>
            <Flag aria-hidden />
            <b>{saved?.squad ?? 'Padel Riot'}</b>
          </header>
          {opening && (
            <div role="status" className={slow ? 'signal-strip' : 'sr'}>
              {slow ? tr('Slow connection. Still trying.') : tr('Opening your clubhouse…')}
            </div>
          )}
          <div className="offline-space" aria-busy={opening}>
            <div className="offline-message">
              <h1
                className="night-title"
                ref={(node) => {
                  if (node && !opening && document.activeElement === document.body)
                    node.focus({ preventScroll: true })
                }}
                tabIndex={-1}
              >
                {opening && day
                  ? day
                  : day
                    ? tr('No signal. Here’s {0}.', day)
                    : tr('No signal, and nothing saved.')}
              </h1>
              <p className="night-lead" role={opening ? undefined : 'status'}>
                {first && saved
                  ? new Date(saved.updated).toDateString() === new Date().toDateString()
                    ? tr('Saved today at {0}. It may have changed since.', recorded(saved.updated))
                    : tr('Saved {0}. It may have changed since.', recorded(saved.updated))
                  : tr(
                      'Matches are kept on this device once you’ve seen them here. You’ll need a connection for the first look.',
                    )}
              </p>
              {signingOut && (
                <p role="alert">
                  {tr('This device is still signed in on the server. Check your signal and try again.')}
                </p>
              )}
              <QuietCourt names={first?.players} />
            </div>
            <div className="offline-details">
              {games.map((m, i) => (
                <article key={i}>
                  <div>
                    <MapPin aria-hidden />
                    <div>
                      <h2>{[m.venue, m.court].filter(Boolean).join(', ')}</h2>
                      <span>
                        {pretty(m.day, true)}, {timeLabel(m)}
                        {m.timeZone && m.timeZone !== here() ? ' · ' + city(m.timeZone) : ''}
                      </span>
                    </div>
                  </div>
                  <div>
                    <Users aria-hidden />
                    <div>
                      {m.paired && m.players.length === 4 ? (
                        <>
                          <strong>{tr('A · {0}', m.players.slice(0, 2).join(' & '))}</strong>
                          <strong>{tr('B · {0}', m.players.slice(2).join(' & '))}</strong>
                        </>
                      ) : (
                        <>
                          {!!m.players.length && <strong>{m.players.join(' · ')}</strong>}
                          <span>{tr('Teams weren’t out yet')}</span>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
              {!opening && games.length > 0 && (
                <p>
                  {games.length === 1
                    ? tr(
                        'This is the only match saved. Replies, draws, chat and scores need a connection.',
                      )
                    : tr('Replies, draws, chat and scores need a connection.')}
                </p>
              )}
              {!opening && (
                <button type="button" className="btn primary" onClick={retry}>
                  <RefreshCw />
                  {tr('Try again')}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
