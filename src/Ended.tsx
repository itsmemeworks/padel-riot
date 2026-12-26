import { useEffect, useState } from 'react'
import type { Lobby } from '../shared/protocol'
import { Door } from './Door'
import { NightCourt } from './NightCourt'
import { tr, phrase } from './language'
import { request } from './api'

export type EndedAccess = { reason: 'ended' | 'profile' | 'squad'; name?: string }
// A revoked session has no permission to fetch player or squad details.
// Show only a name we already knew, and other sessions still on this device.
export function Ended({ id, exit }: { id: string; exit: EndedAccess }) {
  const [other, set] = useState<Lobby['groups'][number]>()
  useEffect(() => {
    const c = new AbortController()
    void request(undefined, '', c.signal)
      .then((r) => {
        if (!c.signal.aborted) set(r.lobby?.groups.find((g) => !g.pending && g.id !== id))
      })
      .catch(() => {})
    return () => c.abort()
  }, [id])
  const { name, reason } = exit
  const profile = reason === 'profile',
    squad = reason === 'squad'
  const known = name && !profile && !squad
  return (
    <Door moment="work" kind="ended-page">
      <section className="door-flow" data-access-ended>
        <div className="door-story">
          <NightCourt camera="low" layout="empty" turf="blue" motion={false} />
          <h1 className="night-title">
            {profile
              ? tr('Your profile’s been deleted.')
              : squad && name
                ? phrase('{0}’s been deleted.', name)
                : known
                  ? tr('You’re not in this squad any more.')
                  : tr('Access has ended')}
          </h1>
          <p>
            {squad
              ? tr('Its matches, chat and photos are gone for everyone.')
              : profile && name
                ? phrase('You’ve left {0}. Results you played in now say “Former player”.', name)
                : known
                  ? phrase(
                      '{0} can’t be opened here now. If that’s a surprise, ask your organiser.',
                      name,
                    )
                  : tr(
                      'This device may have been signed out, or your request was declined or expired. Ask your organiser for a fresh invite or use a device link.',
                    )}
          </p>
        </div>
        <footer className="door-dock">
          {other && (
            <a className="btn primary" href={'#s/' + other.id}>
              {phrase('Open {0}', other.name)}
            </a>
          )}
          <a className={other ? 'btn soft' : 'btn primary'} href="#app">
            {tr('Join or start another squad')}
          </a>
        </footer>
      </section>
    </Door>
  )
}
