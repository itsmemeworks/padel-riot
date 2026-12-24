import { useEffect } from 'react'
import { tr } from '../../language'
import { useLive } from '../director'
import { useRun, useWorld } from '../kit'
import { NAMES, type Name } from '../league'
import type { Places } from '../world/types'
import { Scene, Title } from './Scene'

/** Eight mates, eight different problems. */
const moans = (): [Name, string][] => [
  ['finn', tr('Any night works!')],
  ['ruby', tr('Why is it always me?')],
  ['jay', tr('It was 7–6.')],
  ['zoe', tr('Who’s got balls?')],
  ['max', tr('We’re about even.')],
  ['liv', tr('Not with Finn again.')],
  ['nico', tr('I can, but it depends.')],
  ['maya', tr('Can anyone actually play?')],
]
/** The same moans, each with the part of the page that sorts it out. */
const answers = () => [
  ['#find-time', tr('“Any night works for me.”')],
  ['#draw', tr('“Why is it always me sitting out?”')],
  ['#teams', tr('“Not with Finn again.”')],
  ['#picks', tr('“So I just watch, then?”')],
  ['#match-day', tr('“It was definitely 7–6.”')],
  ['#numbers', tr('“We’re about even.”')],
]
const ring = (radius: number): Places =>
  Object.fromEntries(
    NAMES.map((n, i) => {
      const angle = (i / NAMES.length) * Math.PI * 2
      return [n, [Math.cos(angle) * radius * 0.46, Math.sin(angle) * radius, 0]]
    }),
  )

export function Why() {
  const live = useLive('why')
  const world = useWorld()
  const run = useRun()
  useEffect(() => {
    if (!live) return
    world.stand(ring(8), false)
    if (world.still) {
      world.says(...moans()[0], 1e9)
      return
    }
    const moan = (i: number) => {
      const [name, text] = moans()[i % 8]
      world.says(name, text, 2500)
      world.jump(name, 11)
      run.later(() => moan(i + 1), 1050)
    }
    run.later(() => moan(0), 700)
    return run.stop
  }, [live, world, run])
  return (
    <Scene id="why">
      <div className="rw-copy">
        <Title id="why" text={tr('We had all these problems.')} em={6.8} />
        <p>
          {tr(
            'Booking a court takes a minute. Finding a fourth takes three days. Then someone has to sit out, and nobody remembers the score. We couldn’t find an app for that, so we made one for our own group.',
          )}
        </p>
        <nav className="rw-box rw-moans" aria-labelledby="moans-title">
          <h3 id="moans-title">{tr('Which one’s your group?')}</h3>
          {answers().map(([to, text]) => (
            <a key={to} href={to}>
              {text}
            </a>
          ))}
        </nav>
      </div>
    </Scene>
  )
}
