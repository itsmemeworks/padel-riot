// The other three tabs: the table, one rivalry at a time, and everything else.
import { useState, type CSSProperties } from 'react'
import { tr } from '../../language'
import { SPOT } from '../court'
import { FEATURES, featureNote, featureTitle } from '../features'
import { BLUE, CHALK, Choice, Face, FaceButton, LIME, ORANGE, type FeatureId } from '../kit'
import { NAMES, SEASON, TABLE, label, rate, standings, type Name } from '../league'
import { pock } from '../sfx'
import type { World } from '../world/types'
import { useLook, usePhone, useScene, useShot } from './context'
import { pairRecord } from './evening'
import type { Look } from './looks'
import { podium } from './Moments'
import { Sheet, Shout } from './pieces'
import { menu, percentOf } from './words'

/** Everyone round the court, waiting for you to pick something. */
export function circle(world: World) {
  world.stand(
    Object.fromEntries(
      NAMES.map((n, i) => {
        const angle = (i / NAMES.length) * Math.PI * 2
        const at = [Math.cos(angle) * 3.4, Math.sin(angle) * 7.6] as const
        return [n, [...at, 0, n === 'maya' ? LIME : CHALK, 0.9]]
      }),
    ),
    false,
  )
}

const SETS = TABLE.reduce((sum, row) => sum + row.setsFor + row.setsAgainst, 0) / 4
const HOURS = TABLE.reduce((sum, row) => sum + row.minutes, 0) / 4 / 60

export function Table() {
  const { evening } = usePhone()
  const now = evening.numbers.record
  const before = evening.done?.before.record ?? now
  // After a match, last week's table first. Then everyone moves.
  const [record, setRecord] = useState(before)
  const [shown, setShown] = useState(false)
  useScene('table', (world, { after }) => {
    podium(world, now)
    setRecord(before)
    after(30, () => setShown(true))
    after(700, () => {
      setRecord(now)
      if (standings(before).join() !== standings(now).join()) pock(1.4)
    })
  })
  useLook('day')
  useShot({ el: 0.26, w: 21, tall: 9, y: 1.7 })
  const order = standings(record)
  return (
    <>
      <Shout
        title={tr('The table')}
        sub={
          evening.done
            ? tr('After tonight')
            : tr('{0} matches, {1} sets, {2} hours', SEASON.length, SETS, HOURS)
        }
      />
      <Sheet>
        <ol className="rw-m-table" data-shown={shown}>
          {standings(now).map((n) => {
            const place = order.indexOf(n)
            const [won, played] = record[n]
            return (
              <li
                key={n}
                className={(n === 'maya' ? 'you' : '') + (place ? '' : ' top')}
                style={{ '--place': place, '--rate': rate(record[n]) + '%' } as CSSProperties}
              >
                <em>{place + 1}</em>
                <Face name={n} />
                <span>
                  {label(n)} <small>{tr('{0} of {1}', won, played)}</small>
                </span>
                <b>{percentOf(record[n])}</b>
              </li>
            )
          })}
        </ol>
      </Sheet>
    </>
  )
}

const OTHERS: Name[] = ['finn', 'jay', 'zoe', 'max', 'liv', 'nico', 'ruby']

export function Rivals() {
  const { evening, send } = usePhone()
  const { foe, together } = evening
  const [won, lost] = together
    ? (([w, played]) => [w, played - w])(pairRecord(evening, ['maya', foe]))
    : evening.numbers.against[foe]
  useScene(foe + together, (world) => {
    world.stand(
      together
        ? { maya: [...SPOT.a, 0, LIME], [foe]: [...SPOT.b, 0, LIME] }
        : { maya: [0, 8.2, 0, LIME, 1.15], [foe]: [0, -8.2, 0, ORANGE, 1.15] },
    )
    world.paint(won, lost, LIME, CHALK, -1.3, 0.8)
    world.tally(won, lost, LIME, together ? CHALK : ORANGE)
  })
  useLook(together ? 'dusk' : 'night', { flood: together ? 0 : 0.75, light: together ? 0.7 : 0.35 })
  useShot({ el: 0.95, w: 25.5, lit: !together })
  return (
    <>
      <Shout
        title={together ? tr('You & {0}', label(foe)) : tr('You v {0}', label(foe))}
        sub={
          together
            ? tr('Won {0}, lost {1} together', won, lost)
            : won === lost
              ? tr('Dead level at {0}–{1}', won, lost)
              : won > lost
                ? tr('You lead by {0}', won - lost)
                : tr('{0} leads by {1}', label(foe), lost - won)
        }
      />
      <Sheet>
        <div className="rw-m-card">
          <div className="rw-m-faces" role="group" aria-label={tr('Pick a player')}>
            {OTHERS.map((n) => (
              <FaceButton
                key={n}
                name={n}
                pressed={n === foe}
                onClick={() => {
                  send({ type: 'foe', foe: n })
                  pock(1.2)
                }}
              />
            ))}
          </div>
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
      </Sheet>
    </>
  )
}

export function Everything() {
  const { send } = usePhone()
  useScene('everything', circle)
  useLook('day')
  useShot({ w: 26 })
  return (
    <>
      <Shout title={tr('Everything')} sub={tr('Pick one and have a go.')} />
      <Sheet>
        <ul className="rw-m-menu">
          {menu().map(([id, name, note]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => {
                  send({ type: 'open', feature: id })
                  pock(1.2)
                }}
              >
                <b>{name}</b>
                <span>{note}</span>
              </button>
            </li>
          ))}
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
