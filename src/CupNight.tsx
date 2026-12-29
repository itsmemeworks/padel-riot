import { ChevronLeft, ChevronRight, Users } from 'lucide-react'
import { confirmed, name, player, type Cup, type Game } from './display'
import { cupGames, cupLength, cupQuota } from '../shared/rotation'
import { tr } from './language'
import { useClub } from './context'
import { unopened } from './matchReveal'
import { Avatar } from './ui'
import { WhenPreview, keepFieldVisible } from './When'
import './cup-night.css'

export function nightsLeft(c: Cup, held: number) {
  const n = Math.max(0, cupLength(c) - held)
  return n === 5
    ? tr('Five Cup nights left.')
    : n === 0
      ? tr('All Cup places are booked.')
      : tr('Cup nights left: {0}', n)
}

export function CupPlaces({ cup }: { cup: Cup }) {
  const { g, go, me, now } = useClub()
  const games = cupGames(g, cup),
    quota = cupQuota(cup)
  // Booking rings identify the selected players just as clearly as a roster.
  const pending = games.find((m) => unopened(m, me, now))
  if (pending)
    return (
      <button type="button" className="btn soft" onClick={() => go('match/' + pending.id)}>
        {tr('Watch the draw')}
      </button>
    )
  const seats = cup.roster
    .map((id) => {
      const all = games.filter((m) => m.slots.includes(id))
      const played = all.filter((m) => confirmed(m, now)).length
      return { id, played, booked: all.length - played, left: Math.max(0, quota - all.length) }
    })
    .sort((a, b) => a.left - b.left || b.played - a.played)
  return (
    <section className="cup-places plan-info">
      <b>{tr('Cup matches out of {0}. Solid dots are played, rings are booked.', quota)}</b>
      <div>
        {seats.map(({ id, played, booked, left }) => {
          const p = player(g, id)
          return (
            <button key={id} type="button" disabled={!p} onClick={() => go('player/' + id)}>
              <Avatar decorative p={p} size={40} />
              <b>{name(g, id)}</b>
              <span role="img" aria-label={tr('Played {0}, booked {1}, left {2}', played, booked, left)}>
                {Array.from({ length: quota }, (_, i) => (
                  <i key={i} data-mark={i < played ? 'played' : i < played + booked ? 'held' : 'open'} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function CupFallback({
  cup,
  m,
  close,
  friendly,
}: {
  cup: Cup
  m: Game
  close: () => void
  friendly: () => void
}) {
  const { g } = useClub()
  const full = cupGames(g, cup).length >= cupLength(cup)
  return (
    <div className="date-ask ask-screen cup-fallback" onFocus={keepFieldVisible}>
      <div className="booking-split" data-preview>
        <div className="booking-edit">
          <header className="ask-cap">
            <button className="icon-btn return" onClick={close} aria-label={tr('Back')}>
              <ChevronLeft />
            </button>
            <b>{cup.title}</b>
          </header>
          <div className="ticket-intro">
            <h1 className="night-shout">{tr('That four can’t count.')}</h1>
            <p>
              {full
                ? tr('All Cup places are booked.')
                : tr(
                    'Everyone gets {0} Cup matches. With these replies, you can’t all play the same number.',
                    cupQuota(cup),
                  )}
            </p>
          </div>
          <CupPlaces cup={cup} />
          <button type="button" className="plan-info night-row cup-check" onClick={close}>
            <Users aria-hidden />
            <span className="grow">
              <b>{tr('Check who’s in')}</b>
              <small>{tr('Only players can change their own replies.')}</small>
            </span>
            <ChevronRight aria-hidden />
          </button>
          <div className="ask-act find-save">
            <button className="btn primary" onClick={friendly}>
              {tr('Play it as a friendly')}
            </button>
          </div>
        </div>
        <WhenPreview cup b={m} title={tr('A friendly. You in?')} />
      </div>
    </div>
  )
}
