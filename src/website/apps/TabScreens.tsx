// The other four tabs: matches and everything round them, the Cup, the numbers
// and the squad itself.
import {
  Armchair,
  CalendarSearch,
  ClipboardCheck,
  MessageCircle,
  Play,
  Server as ServerIcon,
  Shuffle,
  Swords,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { tr } from '../../language'
import { SPOT } from '../court'
import { FEATURES, featureNote, featureTitle } from '../features'
import { BLUE, Choice, LIME, type FeatureId } from '../kit'
import { NAMES, SEASON, STEPS, label, rate, standings, type Name, type Tally } from '../league'
import { pock } from '../sfx'
import type { World } from '../world/types'
import { hosts } from './Connect'
import { useLook, usePhone, useScene, useShot, useTimers } from './context'
import { pairRecord, type View } from './evening'
import { lineUp } from './HomeScreens'
import { RING, ringed, type Look } from './looks'
import { podium } from './Moments'
import { Coin, Row, Sheet, Shout } from './pieces'
import { menu, percentOf, topLine } from './words'

/** Everyone round the court, waiting for you to pick something. */
export function circle(world: World) {
  world.stand(
    ringed(
      Object.fromEntries(
        NAMES.map((n, i) => {
          const angle = (i / NAMES.length) * Math.PI * 2
          return [n, [Math.cos(angle) * 3.4, Math.sin(angle) * 7.6, 0, '', 0.9]]
        }),
      ),
    ),
    false,
  )
}

const ICONS: Partial<Record<FeatureId, LucideIcon>> = {
  'find-time': CalendarSearch,
  chat: MessageCircle,
  draw: Armchair,
  teams: Shuffle,
  picks: Target,
  'match-day': ClipboardCheck,
}

export function Matches() {
  const { evening, send } = usePhone()
  useScene('matches', (world) => world.stand(lineUp(evening.in)))
  useLook('day')
  useShot({ w: 25, el: 0.66 })
  return (
    <>
      <Shout title={tr('Pick one and have a go.')} />
      <Sheet>
        <ul className="rw-m-card rw-m-rows">
          {menu().map(([id, name, note]) => (
            <Row
              key={id}
              icon={ICONS[id]!}
              name={name}
              note={note}
              onClick={() => {
                send({ type: 'open', feature: id })
                pock(1.2)
              }}
            />
          ))}
        </ul>
      </Sheet>
    </>
  )
}

/** Who led after each match, as stretches of the season. */
const LEADERS = STEPS.slice(1).reduce<[Name, number][]>((runs, record) => {
  const [first] = standings(record)
  const last = runs.at(-1)
  if (last?.[0] === first) last[1]++
  else runs.push([first, 1])
  return runs
}, [])

/** The table as a race: the further along your bar, the better you've done. */
function Race() {
  const { evening, send, live } = usePhone()
  const timers = useTimers()
  const now = evening.numbers.record
  const before = evening.done?.before.record ?? now
  // After a match, last week's table first. Then everyone moves.
  const [record, setRecord] = useState(before)
  useEffect(() => {
    if (!live || before === now) return
    timers.after(700, () => {
      setRecord(now)
      if (standings(before).join() !== standings(now).join()) pock(1.4)
    })
    return timers.stop
  }, [live, before, now, timers])
  const order = standings(record)
  // The bars share their width out, so the longest nearly fills it.
  const most = Math.max(...Object.values(now).map(rate), ...Object.values(before).map(rate)) * 1.12
  return (
    <div className="rw-m-card rw-m-race">
      <ol>
        {standings(now).map((n) => {
          const place = order.indexOf(n)
          return (
            <li
              key={n}
              className={(n === 'maya' ? 'you' : '') + (place ? '' : ' top')}
              style={
                {
                  '--place': place,
                  '--own': RING[n],
                  '--rate': (100 * rate(record[n])) / most + '%',
                } as CSSProperties
              }
            >
              <em>{place + 1}</em>
              <i>
                <span>
                  <span>{n === 'maya' ? tr('You') : label(n)}</span>
                  <Coin name={n} />
                </span>
              </i>
              <Share of={record[n]} />
            </li>
          )
        })}
      </ol>
      <button
        type="button"
        onClick={() => {
          send({ type: 'open', feature: 'replay' })
          pock(1.2)
        }}
      >
        <i>
          <Play size={20} fill="currentColor" aria-hidden="true" />
        </i>
        <span>
          <span className="rw-m-strip" aria-hidden="true">
            {LEADERS.map(([n, length], i) => (
              <i key={i} style={{ flexGrow: length, background: RING[n] }} />
            ))}
          </span>
          <span className="rw-m-ends">
            <b>{tr('Season race')}</b> <span>{tr('96 matches, 12 seconds')}</span>
          </span>
        </span>
      </button>
    </div>
  )
}
function Share({ of }: { of: Tally }) {
  return (
    <span>
      <b>{percentOf(of)}</b>
      <small>{tr('{0} of {1}', ...of)}</small>
    </span>
  )
}

const OTHERS: Name[] = ['finn', 'jay', 'zoe', 'max', 'liv', 'nico', 'ruby']

export function Stats() {
  const { evening, send } = usePhone()
  const { foe, together, view, numbers } = evening
  const race = view === 'table'
  const [won, lost] = together
    ? (([w, played]) => [w, played - w])(pairRecord(evening, ['maya', foe]))
    : numbers.against[foe]
  useScene(race ? 'table' : foe + together, (world) => {
    if (race) return podium(world, numbers.record)
    world.stand(
      ringed(
        together
          ? { maya: [...SPOT.a], [foe]: [...SPOT.b] }
          : { maya: [0, 8.2, 0, '', 1.15], [foe]: [0, -8.2, 0, '', 1.15] },
      ),
    )
    world.paint(won, lost, LIME, undefined, -1.3, 0.8)
    world.tally(won, lost, LIME, together ? undefined : RING[foe])
  })
  useLook(race ? 'day' : together ? 'dusk' : 'night', {
    flood: race || together ? 0 : 0.75,
    light: race ? 1 : together ? 0.7 : 0.35,
  })
  useShot(
    // Nothing competes with the table, so the podium waits for a screen with room for both.
    race ? { el: 0.34, w: 15, tall: 9.5, y: 2.4, aside: true } : { el: 0.95, w: 25.5, lit: !together },
  )
  const [title, sub] = race
    ? topLine(numbers.record)
    : [
        together ? tr('You & {0}', label(foe)) : tr('You v {0}', label(foe)),
        together
          ? tr('Won {0}, lost {1} together', won, lost)
          : won === lost
            ? tr('Dead level at {0}–{1}', won, lost)
            : won > lost
              ? tr('You lead by {0}', won - lost)
              : tr('{0} leads by {1}', label(foe), lost - won),
      ]
  return (
    <>
      <Shout title={title} sub={sub}>
        <Choice<View>
          name={tr('Stats')}
          value={view}
          set={(next) => {
            send({ type: 'view', view: next })
            pock(0.9)
          }}
          items={[
            ['table', tr('Table')],
            ['rivals', tr('Rivals')],
          ]}
        />
      </Shout>
      <Sheet key={view} name={race ? 'rw-m-sheet-race' : ''}>
        {race ? (
          <Race />
        ) : (
          <>
            <div className="rw-m-card">
              <div className="rw-m-faces" role="group" aria-label={tr('Pick a player')}>
                {OTHERS.map((n) => (
                  <button
                    type="button"
                    key={n}
                    aria-label={label(n)}
                    aria-pressed={n === foe}
                    onClick={() => {
                      send({ type: 'foe', foe: n })
                      pock(1.2)
                    }}
                  >
                    <Coin name={n} size={36} />
                  </button>
                ))}
              </div>
              <Choice
                name={tr('Which side of the net')}
                value={together ? 'with' : 'against'}
                set={(side) => {
                  send({ type: 'together', together: side === 'with' })
                  pock(0.9)
                }}
                items={[
                  ['with', tr('With them')],
                  ['against', tr('Against them')],
                ]}
              />
            </div>
            <ul className="rw-m-card rw-m-rows">
              <Row
                icon={Swords}
                name={tr('Who owns who')}
                note={tr('Any two of you, with or against')}
                onClick={() => {
                  send({ type: 'open', feature: 'numbers' })
                  pock(1.2)
                }}
              />
            </ul>
          </>
        )}
      </Sheet>
    </>
  )
}

export function Squad() {
  const { evening, send } = usePhone()
  const home = hosts().find(([id]) => id === evening.joined)![1]
  useScene('squad', circle)
  useLook('day')
  useShot({ w: 26 })
  return (
    <>
      <Shout
        title={tr('The Thursday Club')}
        sub={tr('Eight players, {0} matches, same old excuses.', SEASON.length)}
      />
      <Sheet>
        <ul className="rw-m-card rw-m-people">
          <li>
            <Coin name="maya" size={52} />
            <span>{tr('You')}</span>
          </li>
          {OTHERS.map((n) => (
            <li key={n}>
              <button
                type="button"
                onClick={() => {
                  send({ type: 'foe', foe: n })
                  pock(1.2)
                }}
              >
                <Coin name={n} size={52} />
                <span>{label(n)}</span>
              </button>
            </li>
          ))}
        </ul>
        <ul className="rw-m-card rw-m-rows">
          <Row
            icon={ServerIcon}
            name={tr('Where your squad lives')}
            note={home}
            onClick={() => {
              send({ type: 'connect' })
              pock()
            }}
          />
        </ul>
      </Sheet>
    </>
  )
}

type Setting = {
  look: Look
  turf: string
  el?: number
  w?: number
  talk?: boolean
  flood?: number
  light?: number
}
const SETTING: Record<FeatureId, Setting> = {
  'find-time': { look: 'sunset', turf: BLUE },
  chat: { look: 'dawn', talk: true, turf: '#1F9D68' },
  draw: { look: 'night', turf: BLUE, flood: 1, light: 0.5 },
  teams: { look: 'pink', turf: '#6A3BE8' },
  picks: { look: 'chat', turf: BLUE },
  'match-day': { look: 'dawn', turf: '#E85C97' },
  numbers: { look: 'night', turf: BLUE, el: 0.95, w: 25.5, flood: 0.75, light: 0.4 },
  replay: { look: 'sunset', turf: '#1F9D68', el: 1.05, w: 25 },
  cup: { look: 'dusk', turf: BLUE, el: 0.42, w: 25 },
}

/** Any of the nine features, in Maya's hand. It does its own court work. */
export function FeatureScreen({ id }: { id: FeatureId }) {
  const { live, send } = usePhone()
  const { look, turf, el = 0.72, w = 27, talk, flood, light } = SETTING[id]
  useScene(id, () => {})
  useLook(look, { turf, flood, light })
  useShot({ el, w, talk, lit: !!flood })
  const Feature = FEATURES[id]
  return (
    <>
      <Shout title={featureTitle(id)} sub={featureNote(id)} />
      <Sheet name="rw-m-sheet-feature">
        <Feature live={live} next={(feature) => send({ type: 'open', feature })} />
      </Sheet>
    </>
  )
}
