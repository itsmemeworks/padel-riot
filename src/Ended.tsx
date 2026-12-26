import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Lobby } from '../shared/protocol'
import { Door, DoorTop } from './Door'
import { NightCourt } from './NightCourt'
import { useDark } from './Theme'
import { tr, phrase } from './language'
import { request } from './api'
import './ended.css'

export type EndedAccess = {
  reason: 'ended' | 'profile' | 'squad' | 'closed' | 'elapsed'
  name?: string
  organiser?: string
}

// A revoked session cannot fetch the squad. Only show a name we already knew
// and other, current memberships verified by this device's own lobby.
export function Ended({ id, exit }: { id: string; exit: EndedAccess }) {
  const [others, set] = useState<Lobby['groups']>([])
  const night = useDark()
  useEffect(() => {
    const c = new AbortController()
    void request(undefined, '', c.signal)
      .then((r) => {
        if (!c.signal.aborted) set(r.lobby?.groups.filter((g) => !g.pending && g.id !== id) ?? [])
      })
      .catch(() => {})
    return () => c.abort()
  }, [id])
  const { name, reason, organiser } = exit
  const deleted = reason === 'profile' || reason === 'squad'
  const pending = reason === 'closed' || reason === 'elapsed'
  const who = organiser || tr('your organiser')
  const title = {
    profile: tr('Your profile’s been deleted.'),
    squad: phrase('{0}’s been deleted.', name || tr('Your squad')),
    ended: tr('This device is signed out.'),
    closed: tr('That request’s closed.'),
    elapsed: tr('Nobody answered.'),
  }[reason]
  const lead = {
    profile: phrase(
      'You’ve left {0}. Results you played in now say “Former player”.',
      name || tr('Your squad'),
    ),
    squad: tr('Its matches, chat and photos are gone for everyone.'),
    ended: name
      ? phrase(
          'It can’t open {0} any more. It may have been signed out from another device, or you may no longer be in the squad.',
          name,
        )
      : tr(
          'This device may have been signed out, or your request was declined or expired. Ask your organiser for a fresh invite or use a device link.',
        ),
    closed: phrase(
      'Either {0} closed it or the invite was cancelled. If you think it’s a mistake, talk to {0}.',
      who,
    ),
    elapsed: phrase('Requests last a day. Give {0} a shout, then ask again.', who),
  }[reason]
  return (
    <Door moment="work" kind="ended-page" top={<DoorTop />}>
      <section className="door-flow" data-access-ended>
        <div className="door-story">
          <h1 className="night-title">{title}</h1>
          <p className="night-lead">{lead}</p>
        </div>
        <div className="door-court" aria-hidden="true">
          <NightCourt
            camera="side"
            layout={deleted ? 'empty' : 'outside'}
            night={night}
            players={deleted ? [] : [{ id: 'you', name: tr('You'), colour: 1 }]}
            squad="blue"
            motion={false}
          />
        </div>
        {others.length > 0 && (
          <section className="door-form">
            <h2>{tr('Still signed in here')}</h2>
            <div className="ended-options">
              {others.map((o) => (
                <a href={'#s/' + o.id} key={o.id} aria-label={tr('Open {0}', o.name)}>
                  <span aria-hidden="true">{Array.from(o.name)[0]}</span>
                  <b>{o.name}</b>
                  <ChevronRight aria-hidden />
                </a>
              ))}
            </div>
          </section>
        )}
        <footer className="door-dock">
          {deleted ? (
            <a className="btn primary" href="#app">
              {tr('Join or start another squad')}
            </a>
          ) : (
            <>
              <a className="btn primary" href={pending ? '#enter' : '#returning'}>
                {pending
                  ? reason === 'elapsed'
                    ? tr('Ask again')
                    : tr('Open the invite again')
                  : tr('Get back in')}
              </a>
              <a className="btn soft" href="#app">
                {tr('Go to the front page')}
              </a>
            </>
          )}
        </footer>
      </section>
    </Door>
  )
}
