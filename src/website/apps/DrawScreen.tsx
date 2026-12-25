// The draw: everyone goes up, spins round, and comes down on a side.
import { useState } from 'react'
import { tr } from '../../language'
import { label, type Name } from '../league'
import { buzz, pock, thud } from '../sfx'
import type { Place, Places } from '../world/types'
import { useLook, usePhone, useScene, useShot } from './context'
import { MATES, pairRecord } from './evening'
import { TALL } from './HomeScreens'
import { CLAY, ends, ringed } from './looks'
import { Shout } from './pieces'

const FOUR: Name[] = ['maya', ...MATES]
const TURNS = 9
/** When the first name comes down, and how far apart the four are. */
const FALL = 1750
const APART = 560

export function Draw() {
  const { evening, send, shoot } = usePhone()
  const [us, them] = evening.teams!
  const [landed, setLanded] = useState(0)
  useLook('dusk', { light: 0.75, turf: CLAY })
  useShot({ ...TALL, el: 0.6 })

  useScene('draw', (world, { after }) => {
    // Coming back to a draw starts it again rather than landing half of it.
    setLanded(0)
    if (world.still) {
      after(60, () => send({ type: 'drawn' }))
      return
    }
    for (let k = 0; k < TURNS; k++)
      after(k * (230 - k * 9), () => {
        const up: Places = {}
        FOUR.forEach((n, i) => {
          const angle = (i / 4) * Math.PI * 2 + k * 1.5
          up[n] = [Math.cos(angle) * 2.9, Math.sin(angle) * 3.9, 3.4 + (i % 2)]
          world.hold(n, true)
        })
        world.stand(ringed(up), false, 1.15)
        pock(0.8 + k * 0.09)
      })

    // Your partner lands last: the only name anybody's waiting for.
    const spots = ends(us, them)
    const order: Name[] = [us[0], them[0], them[1], us[1]]
    const places: Places = ringed(Object.fromEntries(FOUR.map((n) => [n, [0, 0, 6, '', 1.15] as Place])))
    order.forEach((name, i) =>
      after(FALL + i * APART, () => {
        if (!i) {
          setLanded(1)
          shoot(TALL)
        }
        places[name] = spots[name]
        world.stand({ ...places }, false)
        after(330, () => world.drop(name, 22))
        after(520, () => {
          thud()
          buzz(25)
          world.shake(0.75)
          if (i === 3) {
            setLanded(4)
            world.stand(spots)
          }
        })
      }),
    )
    after(5300, () => send({ type: 'drawn' }))
  })

  if (landed === 0) return <Shout size="middle" title={tr('Shuffling')} sub={tr('No bribes.')} />
  if (landed === 1) return <Shout size="middle" title={tr('Who’s with who?')} />
  return (
    <Shout
      size="middle"
      title={tr('You’re with {0}.', label(us[1]))}
      sub={tr('{0} wins from {1} together.', ...pairRecord(evening, us))}
    />
  )
}
