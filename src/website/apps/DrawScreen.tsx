// The draw: everyone goes up, spins round, and comes down on a side.
import { useState } from 'react'
import { tr } from '../../language'
import { SPOT } from '../court'
import { CHALK, LIME, ORANGE } from '../kit'
import type { Name } from '../league'
import { buzz, pock, thud } from '../sfx'
import type { Place, Places } from '../world/types'
import { useLook, usePhone, useScene, useShot } from './context'
import { MATES } from './evening'
import { Shout } from './pieces'
import { pairTitle } from './words'

const FOUR: Name[] = ['maya', ...MATES]
const TURNS = 9
/** When the first name comes down, and how far apart the four are. */
const FALL = 1750
const APART = 560

export function Draw() {
  const { evening, send, shoot } = usePhone()
  const [us, them] = evening.teams!
  const [landed, setLanded] = useState(0)
  useLook('dusk', { light: 0.6 })
  useShot({ az: 1.1, el: 0.5, w: 25, tall: 14 })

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
          up[n] = [Math.cos(angle) * 2.9, Math.sin(angle) * 3.9, 4.6 + (i % 2)]
          world.hold(n, true)
        })
        world.stand(up, false, 1.15)
        pock(0.8 + k * 0.09)
        shoot({ az: 1.1 + k * 0.16, el: 0.5, w: 25, tall: 14 })
      })

    const falls: [Name, Place][] = [
      [us[0], [...SPOT.a, 0, LIME, 1.15]],
      [us[1], [...SPOT.b, 0, LIME, 1.15]],
      [them[0], [...SPOT.c, 0, ORANGE, 1.15]],
      [them[1], [...SPOT.d, 0, ORANGE, 1.15]],
    ]
    const places: Places = Object.fromEntries(FOUR.map((n) => [n, [0, 0, 6, CHALK, 1.15]]))
    falls.forEach(([name, spot], i) =>
      after(FALL + i * APART, () => {
        if (!i) {
          setLanded(1)
          shoot({ el: 0.55, w: 25.5 })
        }
        places[name] = spot
        world.stand({ ...places }, false)
        after(330, () => world.drop(name, 22))
        after(520, () => {
          thud()
          buzz(25)
          world.shake(0.75)
          if (i % 2) setLanded(i + 1)
        })
      }),
    )
    after(5300, () => send({ type: 'drawn' }))
  })

  if (landed === 0) return <Shout size="loud" title={tr('Shuffling')} sub={tr('No bribes.')} />
  if (landed === 1) return <Shout size="loud" title="" />
  return (
    <Shout size="loud" title={pairTitle(us)}>
      {landed > 2 && (
        <>
          <p className="rw-m-slam">{tr('against')}</p>
          <p className="rw-m-loud rw-m-slam late">{pairTitle(them)}</p>
        </>
      )}
    </Shout>
  )
}
