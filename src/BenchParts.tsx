import { ArrowLeft, Check, Moon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useClub } from './context'
import { type Game, type Player, localTime, clockLabel, pretty, type ID } from './display'
import { secondsLeft, type TurnClock } from '../shared/standby'
import { tr } from './language'
import { Avatar } from './ui'
import './bench.css'

export function NightBack({ m, details = false }: { m: Game; details?: boolean }) {
  const { go, back } = useClub()
  return (
    <div className="match-topbar">
      <button
        type="button"
        className="icon-btn"
        aria-label={tr('Back')}
        onClick={details ? back : () => go('match/' + m.id)}
      >
        <ArrowLeft />
      </button>
      <b>
        {pretty(m.day)}, {m.time}
      </b>
      {details && (
        <button className="plain" onClick={() => go('match/' + m.id + '/details')}>
          {tr('Details')}
        </button>
      )}
    </div>
  )
}
export function BenchFaces({
  title,
  people,
  picked,
  disabled,
  select,
  radio = false,
}: {
  title: string
  people: Player[]
  picked: ID[]
  disabled: (id: ID) => boolean
  select: (id: ID) => void
  radio?: boolean
}) {
  const { me } = useClub()
  return (
    <div role="group" aria-label={title} className="bench-faces" data-single={radio}>
      {people.map((p) => (
        <button
          key={p.id}
          type="button"
          disabled={disabled(p.id)}
          aria-pressed={picked.includes(p.id)}
          onClick={() => select(p.id)}
        >
          <Avatar size={52} p={p} decorative />
          <b>{p.id === me ? tr('You') : (p.courtName ?? p.name)}</b>
          {picked.includes(p.id) && (
            <i aria-hidden>
              <Check />
            </i>
          )}
        </button>
      ))}
    </div>
  )
}
export function wallTime(stamp: number, now: number, zone?: string) {
  const day = localTime(stamp, zone).day,
    time = clockLabel(stamp, zone)
  return day === localTime(now, zone).day ? time : pretty(day) + ' · ' + time
}
export function useGameTime(stamp: number, active: boolean) {
  // The board gives us server time. Rebase it on every live update.
  const base = useMemo(() => ({ origin: Date.now(), stamp }), [stamp])
  const [, tick] = useState(0)
  useEffect(() => {
    if (!active) return
    const change = () => tick((t) => t + 1)
    const timer = setInterval(change, 1000)
    document.addEventListener('visibilitychange', change)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', change)
    }
  }, [active])
  return base.stamp + Math.max(0, Date.now() - base.origin)
}
export function TurnTime({
  clock,
  title,
  now,
  zone,
  after,
  mine = true,
}: {
  clock: TurnClock
  title: string
  now: number
  zone?: string
  after?: string
  mine?: boolean
}) {
  const remaining = secondsLeft(clock, now)
  const long = remaining > 5999
  const part = (unit: number) => String(Math.floor(unit)).padStart(2, '0')
  const paused = clock.stop != null && clock.resume != null && clock.stop <= now && now < clock.resume
  return (
    <div className="bench-clock" data-paused={paused}>
      <b>
        {paused ? (
          <>
            <Moon size={19} />
            {tr('Stopped until 08:00')}
          </>
        ) : (
          title
        )}
      </b>
      <strong data-long={long} role="timer" aria-label={title} aria-live="off">
        {long ? part(remaining / 3600) + ':' : ''}
        {part(long ? (remaining / 60) % 60 : remaining / 60)}:{part(remaining % 60)}
      </strong>
      <p>
        {paused && mine
          ? tr(
              'It starts again in the morning with the same time left. Say yes now if you already know.',
            )
          : (after ?? tr('Until {0}', wallTime(clock.until, now, zone)))}
      </p>
    </div>
  )
}
