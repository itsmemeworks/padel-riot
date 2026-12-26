import { useEffect, useState } from 'react'
import { WifiOff, MapPin, RefreshCw, CalendarDays, Clock3 } from 'lucide-react'
import { BrandArt } from './BrandArt'
import { ThemeSwitch, useTheme } from './Theme'
import { tr } from './language'
import { city, clockLabel, pretty, timeLabel } from './display'
import { lastSchedule, scheduleKey } from './offline'
import './offline.css'

export function OfflineSchedule({
  id,
  retry,
  signingOut = false,
}: {
  id?: string
  retry: () => void
  signingOut?: boolean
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
  const localClock = Intl.DateTimeFormat().resolvedOptions().timeZone
  return (
    <main className={dark ? 'app offline-schedule' : 'app day offline-schedule'}>
      <div className="offline-wrap">
        <header>
          <span className="brand" aria-label="Padel Riot" role="img">
            <BrandArt />
          </span>
          <ThemeSwitch />
        </header>
        <div className="offline-info" role="status">
          <span className="label">
            <WifiOff />
            {tr('Offline')}
          </span>
          {saved && <span>{tr('Last updated {0}', clockLabel(saved.updated, localClock))}</span>}
        </div>
        {signingOut && (
          <p role="alert">
            {tr('This device is still signed in on the server. Check your signal and try again.')}
          </p>
        )}
        {saved && <h1>{saved.squad}</h1>}
        {saved?.games.length ? (
          <div className="offline-fixtures">
            {saved.games.map((game, index) => (
              <article key={index} className="card">
                <h2>
                  <CalendarDays />
                  {pretty(game.day, true)}
                </h2>
                <div>
                  <Clock3 />
                  {timeLabel(game)} · {city(game.timeZone)}
                </div>
                <div>
                  <MapPin />
                  {[game.venue, game.court].filter(Boolean).join(' · ')}
                </div>
                <section>
                  {game.paired && game.players.length === 4 ? (
                    <>
                      <strong>{tr('A · {0}', game.players.slice(0, 2).join(' & '))}</strong>
                      <strong>{tr('B · {0}', game.players.slice(2).join(' & '))}</strong>
                    </>
                  ) : game.players.length ? (
                    <strong>{game.players.join(' · ')}</strong>
                  ) : (
                    tr('Teams to be confirmed')
                  )}
                </section>
              </article>
            ))}
          </div>
        ) : (
          <p>{tr('No matches saved on this device. Connect to see the latest.')}</p>
        )}
        {saved?.games.length ? (
          <p>{tr('Showing saved matches. Changes and replies will be available when you reconnect.')}</p>
        ) : null}
        <button className="btn primary" onClick={retry}>
          <RefreshCw />
          {tr('Retry connection')}
        </button>
      </div>
    </main>
  )
}
