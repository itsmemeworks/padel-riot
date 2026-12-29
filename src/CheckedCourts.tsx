import { useEffect, useReducer, type ReactNode } from 'react'
import { ChevronRight, KeyRound, Laptop, Link2, Play, Plus, Smartphone, UserPlus } from 'lucide-react'
import type { Lobby } from '../shared/protocol'
import { tr, locale } from './language'
import { Door, DoorTop } from './Door'
import { courtPlate, NightCourt } from './NightCourt'
import { savedNight, nightPrefix } from './offline'
import { useDark } from './Theme'
import { cloud } from './edition'
import './checked-courts.css'

function Choice({
  href,
  icon,
  title,
  note,
}: {
  href: string
  icon: ReactNode
  title: string
  note: string
}) {
  return (
    <a href={href}>
      <span aria-hidden="true">{icon}</span>
      <span>
        <b>{title}</b>
        <small>{note}</small>
      </span>
      <ChevronRight aria-hidden="true" />
    </a>
  )
}

function CourtLink({ club, index }: { club: Lobby['groups'][number]; index: number }) {
  const [refresh, redraw] = useReducer((n) => n + 1, 0)
  const saved = club.pending ? undefined : savedNight(club.id)
  const until = saved?.until
  useEffect(() => {
    function storage(e: StorageEvent) {
      if (!e.key || e.key === nightPrefix + club.id) redraw()
    }
    // Month-ahead bookings exceed the maximum setTimeout delay.
    const timer = until
      ? window.setTimeout(redraw, Math.max(1, Math.min(until - Date.now(), 2_000_000_000)))
      : undefined
    window.addEventListener('storage', storage)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('storage', storage)
    }
  }, [club.id, until, refresh])
  const turf = club.pending ? 'green' : index % 2 ? 'clay' : 'blue'
  return (
    <a className="checked-court" data-turf={turf} href={'#s/' + club.id}>
      <span>{club.name}</span>
      {club.pending ? (
        <b>{tr('Waiting')}</b>
      ) : (
        saved && (
          <time dateTime={saved.day + 'T' + saved.time}>
            {new Date(saved.day + 'T12:00Z').toLocaleDateString(locale(), {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              timeZone: 'UTC',
            })}
            , {saved.time}
          </time>
        )
      )}
      <img src={courtPlate('side-' + turf + '-day')} alt="" />
    </a>
  )
}

export function CheckedCourts({ lobby }: { lobby: Lobby }) {
  const { groups, installation, operator } = lobby
  const none = !groups.length
  const fresh = installation === 'ready' || installation === 'missing'
  const night = useDark()
  const first = groups.find((g) => !g.pending)
  return (
    <Door
      moment="work"
      kind="checked-courts"
      top={<DoorTop exit={first ? '#s/' + first.id : undefined} />}
    >
      <h1 className="night-title">
        {none
          ? tr('No squads here yet.')
          : groups.length === 1
            ? tr('Just the one lot, then.')
            : tr('Which lot tonight?')}
      </h1>
      {none ? (
        <>
          <p className="night-lead">
            {operator || fresh
              ? tr('Start one, or open a link somebody sent you.')
              : tr(
                  'Your clubhouse is ready. Open a private invite or a device link from a player who is already signed in.',
                )}
          </p>
          <div className="empty-squads">
            <NightCourt
              night={night}
              turf="blue"
              layout="partners"
              players={[null, null, null, null]}
              label={() => ''}
            />
          </div>
        </>
      ) : (
        <div className="checked-grid">
          {groups.map((club, index) => (
            <CourtLink club={club} key={club.id} index={index} />
          ))}
        </div>
      )}
      <div className="checked-actions">
        <div className="checked-choices">
          <Choice
            href="#enter"
            icon={<Link2 />}
            title={tr('I’ve got a link')}
            note={tr('An invite, or one for your own device')}
          />
          {(operator || fresh) && (
            <Choice
              href="#create"
              icon={<Plus />}
              title={none ? tr('Start a squad') : tr('Start another squad')}
              note={tr('They stay completely separate')}
            />
          )}
        </div>
        <div className="checked-choices">
          <Choice
            href="#demo"
            icon={<Play />}
            title={tr('Look round the demo')}
            note={tr('Nothing you do there is real')}
          />
          <Choice
            href="#returning"
            icon={<Laptop />}
            title={tr('Missing one?')}
            note={tr('Add this browser from a device that’s signed in')}
          />
        </div>
      </div>
      {cloud && (
        <a className="night-row" href="#help">
          {tr('Help without signing in')}
          <ChevronRight />
        </a>
      )}
    </Door>
  )
}

export function AlreadyPlayed({ back }: { back: string | (() => void) }) {
  const night = useDark()
  return (
    <Door moment="work" kind="checked-before" top={<DoorTop exit={back} />}>
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-title">{tr('Then don’t join twice.')}</h1>
          <p className="night-lead">
            {tr('You’d end up with two of you on the table. Come back as yourself instead.')}
          </p>
        </div>
        <div className="door-court">
          <NightCourt
            night={night}
            layout="gate"
            turf="blue"
            players={[null, null, null, null, { id: 'question', name: '?', colour: 1 }]}
            label={() => ''}
          />
        </div>
        <div className="door-form">
          <h2>{tr('Which one’s you?')}</h2>
          <div className="checked-choices">
            <Choice
              href="#enter"
              icon={<Smartphone />}
              title={tr('I’m still signed in somewhere')}
              note={tr('There, open My devices and choose Add a device')}
            />
            <Choice
              href="#enter"
              icon={<KeyRound />}
              title={tr('I saved a private link')}
              note={tr('Paste it and your profile comes back')}
            />
            {cloud ? (
              <Choice
                href="#help"
                icon={<UserPlus />}
                title={tr('I’ve lost everything')}
                note={tr('Your organiser can reconnect you in a minute')}
              />
            ) : (
              <div>
                <span aria-hidden="true">
                  <UserPlus />
                </span>
                <span>
                  <b>{tr('I’ve lost everything')}</b>
                  <small>
                    {tr(
                      'Lost every device? Paste your private recovery link or ask your organiser for a one-time link.',
                    )}
                  </small>
                </span>
              </div>
            )}
          </div>
          <a className="btn primary" href="#enter">
            {tr('Paste my link')}
          </a>
        </div>
      </div>
    </Door>
  )
}
