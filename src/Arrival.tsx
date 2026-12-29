import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useClub } from './context'
import { Avatar, useReducedMotion } from './ui'
import { Door, DoorTop } from './Door'
import { NightCourt } from './NightCourt'
import { avatarTint } from './design'
import { courtName, active, name, player, pretty, startLabel, upcoming, available } from './display'
import { tr, locale } from './language'
import { readSlate, writeSlate } from './pencil'
import { ReplyStep } from './AfterReply'
import { RSVP } from './Home'
import { IntroPhoto } from './Photo'
import './arrival.css'

// Joining has already succeeded. This is a one-time introduction on this device,
// never another request or an automatic RSVP, even after an interrupted landing.
export function Arrival({
  onPrompt,
  feedback,
}: {
  onPrompt: () => void
  feedback: import('react').ReactNode
}) {
  const { g, me, now, board, go, quiet, sound, voices } = useClub()
  const reduce = useReducedMotion()
  const [step, set] = useState(() => (readSlate(board).landed || reduce || quiet ? 3 : 0))
  const stage = quiet || reduce ? 3 : step
  // Restoring motion must not take a focused reply back to the entrance.
  if (stage !== step) set(stage)
  const title = useRef<HTMLHeadingElement>(null)
  const coin = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const token = coin.current
    if (stage !== 2 || !token) return
    const surface = token.closest<HTMLElement>('.gate-arrival')
    const court = token.offsetParent
    if (!surface || !(court instanceof HTMLElement)) return
    const centre = () => {
      // The button's left and top anchor its centre. Its painted rectangle
      // can still include the last bounce when the splash starts.
      const anchor = court.getBoundingClientRect()
      const page = surface.getBoundingClientRect()
      const x = anchor.left + court.clientLeft + token.offsetLeft - page.left
      const y = anchor.top + court.clientTop + token.offsetTop - page.top
      surface.style.setProperty('--splash-origin', x + 'px ' + y + 'px')
      surface.style.setProperty(
        '--splash-radius',
        Math.ceil(Math.hypot(Math.max(x, page.width - x), Math.max(y, page.height - y))) + 'px',
      )
    }
    centre()
    const observer = new ResizeObserver(centre)
    observer.observe(surface)
    observer.observe(court)
    return () => observer.disconnect()
  }, [stage])
  const heard = useRef(0)
  const landed = stage >= 2,
    done = stage === 3
  useEffect(() => {
    if (done) return
    const timer = window.setTimeout(() => set(stage + 1), [900, 1050, 850][stage])
    return () => clearTimeout(timer)
  }, [stage, done])
  useEffect(() => {
    if ((stage !== 1 && stage !== 2) || heard.current >= stage) return
    heard.current = stage
    if (document.hidden) return
    try {
      navigator.vibrate?.(stage === 1 ? 8 : 20)
    } catch {
      // The host can disable vibration.
    }
    if (stage === 2 && sound && navigator.userActivation?.hasBeenActive) voices.play('in')
  }, [stage, sound, voices])
  useEffect(() => {
    if (landed) {
      const slate = readSlate(board)
      if (!slate.landed) writeSlate(board, { ...slate, landed: true })
    }
  }, [board, landed])
  useEffect(() => {
    if (landed) title.current?.focus({ preventScroll: true })
  }, [landed])
  const self = player(g, me)
  const short = name(g, me)
  const group = active(g)
  const others = group.filter((p) => p.id !== me).slice(0, 4)
  const [focus] = useState(
    () => upcoming(g).find((m) => m.starts > now && m.answers[me] === undefined)?.id,
  )
  const match = upcoming(g).find((m) => m.id === focus && m.starts > now)
  const next = match && match.answers[me] === undefined ? match : undefined
  const titleText = landed
    ? tr('You’re in, {0}.', short)
    : stage === 1
      ? tr('In you come.')
      : tr('{0} says…', name(g, g.owner))
  const lead =
    match || upcoming(g).some((m) => m.starts > now)
      ? tr('Welcome to {0}. You’re player number {1}.', g.name, group.length)
      : tr('Welcome to {0}. Nothing’s booked yet, so have a look round.', g.name)
  const count = next && available(g, next).length
  const place = next && [next.venue, courtName(next.court)].filter(Boolean).join(', ')
  const day =
    next &&
    new Intl.DateTimeFormat(locale(), { weekday: 'long', timeZone: 'UTC' }).format(
      new Date(next.day + 'T12:00:00Z'),
    )
  return (
    <Door
      moment={landed ? 'agree' : 'court'}
      keep
      top={<DoorTop prefs={false} />}
      kind="gate-arrival"
      backdrop={avatarTint(self?.colour)}
    >
      <ReplyStep onPrompt={onPrompt}>
        <section className="door-flow" data-stage={stage}>
          <header className="door-story">
            <h1 className="night-shout" tabIndex={-1} ref={title}>
              {titleText}
            </h1>
            <p role="status">{done ? lead : ''}</p>
          </header>
          <div className="door-court" inert={!done}>
            <NightCourt
              players={Array.from({ length: 4 }, (_, i) => others[i])}
              moment="agree"
              turf="blue"
              night={!landed}
              motion={false}
              label={(p) => (landed ? name(g, p.id) : '')}
              scale={2.3}
              // The arriving coin and its speech bubble sit over the net.
              // Keep the four ordinary labels clear of both.
              reserve={(w, h) => ({ left: 0.35 * w, top: 0, w: 0.26 * w, h: 0.7 * h })}
              select={landed ? (p) => go('player/' + p.id) : undefined}
            >
              <button
                className="arrival-you"
                ref={coin}
                disabled={!done}
                onClick={() => go('player/' + me)}
                aria-label={short}
              >
                {done && self?.alias && <span className="arrival-phrase">{self.alias}</span>}
                <Avatar p={self} size={62} decorative />
              </button>
            </NightCourt>
          </div>
          {done && next && (
            <div className="door-form landing-booking">
              <button onClick={() => go('match/' + next.id)}>
                <span>{pretty(next.day)}</span>
                <span>{startLabel(next)}</span>
              </button>
              <p>
                {place}
                {count && count >= 4 && !next.session ? (
                  <>
                    {place && <br />}
                    {tr('{0} are in for four places, so saying yes puts you in the running.', count)}
                  </>
                ) : (
                  ''
                )}
              </p>
            </div>
          )}
          <div className="door-dock">
            {!done ? (
              <button className="btn soft" onClick={() => set(3)}>
                {tr('Skip')}
              </button>
            ) : (
              <div className="first-step">
                {next ? (
                  <RSVP m={next} arrival={day} />
                ) : (
                  <>
                    <button className="btn primary" onClick={() => go()}>
                      {tr('Go to the squad')}
                    </button>
                    {match ? (
                      <button className="btn soft" onClick={() => go('alerts')}>
                        {tr('Alert settings')}
                      </button>
                    ) : (
                      <button className="btn soft" onClick={() => go('first/taste')}>
                        {tr('Play a pretend night')}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </section>
        {done && (
          <aside className="landing-options">
            {g.settings.chat && match && (
              <button className="btn soft" onClick={() => go('chat/' + match.id)}>
                {tr('Match chat')}
              </button>
            )}
            {!match && (
              <button className="btn soft" onClick={() => go('ask')}>
                {tr('Ask who’s free')}
              </button>
            )}
            <button className="btn soft" onClick={() => go('tour')}>
              {tr('Inside Padel Riot')}
            </button>
            {next && (
              <button className="btn soft" onClick={() => go()}>
                {tr('Go home')}
              </button>
            )}
            {self && g.settings.photos && (
              <div className="card welcome-photo">
                <IntroPhoto p={self} />
              </div>
            )}
          </aside>
        )}
      </ReplyStep>
      {feedback}
    </Door>
  )
}
