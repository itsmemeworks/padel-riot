// Silverware: the Cup, the badges, the wooden spoon and a year in review.
import { useEffect, useEffectEvent } from 'react'
import { catalogue } from '../../../shared/badges'
import { club } from '../../siteSamples'
import { tr } from '../../language'
import { CHALK, LIME, ORANGE, type FeatureProps } from '../kit'
import { label, NAMES, rate, RECORD, SEASON, standings, VERSUS, type Name } from '../league'
import { useLinked } from '../linked'
import { cheer, groan, pock } from '../sfx'
import { Say, shared, useCourt, useShared } from './parts'
import { percent } from './words'

type Prize = 'cup' | 'badge' | 'spoon' | 'wrapped'
const shelf = shared<{ prize: Prize }>({ prize: 'cup' })

export const BADGES = catalogue.length
/** Beating one person this many times earns “Rent free”. */
const RENT_FREE = catalogue.find(([metric]) => metric === 'nemesis')![1]
/** Whoever's closest to it, and who they keep beating. */
const [chaser, target] = NAMES.flatMap((a) => NAMES.map((b): [Name, Name] => [a, b]))
  .filter(([a, b]) => VERSUS[a][b][0] < RENT_FREE)
  .sort(([a, b], [c, d]) => VERSUS[c][d][0] - VERSUS[a][b][0])[0]
const spoon = standings().at(-1)!
const HOURS = Math.round(club.games.reduce((sum, m) => sum + m.minutes, 0) / 60)

function describe(prize: Prize) {
  if (prize === 'cup')
    return tr('Mini Cup: four matches each. Full Cup: twelve. Check who needs what before you play.')
  if (prize === 'badge')
    return tr(
      'Rent free: beat the same person {0} times. {1}’s on {2} against {3}.',
      RENT_FREE,
      label(chaser),
      VERSUS[chaser][target][0],
      label(target),
    )
  if (prize === 'spoon')
    return tr('{0}, {1}. It was the racket.', label(spoon), percent(rate(RECORD[spoon]), 1))
  return tr(
    '{0} matches and {1} hours on court, all in Wrapped. Don’t show whoever you live with.',
    SEASON.length,
    HOURS,
  )
}

export function Prizes({ live }: FeatureProps) {
  const { prize } = useShared(shelf)
  const linked = useLinked().prize
  const { court, run } = useCourt(live, () => show(shelf.get().prize))

  // A link to the badges opens on the badges.
  const arrive = useEffectEvent((to: Prize) => {
    if (shelf.get().prize === to) return
    shelf.set({ prize: to })
    if (live) show(to)
  })
  useEffect(() => {
    if (linked) arrive(linked)
  }, [linked])

  function show(to: Prize) {
    run.stop()
    court.rain(0)
    court.paint(null, null)
    for (const n of NAMES) court.says(n, null)
    court.award(to === 'wrapped' ? null : to)
    if (to === 'wrapped') {
      court.paint(SEASON.length, HOURS, LIME, CHALK, -0.1, 0.8)
      court.stand(
        Object.fromEntries(
          (['maya', 'jay', 'finn', 'zoe', 'max', 'nico', 'liv', 'ruby'] as const).map((n, i) => [
            n,
            [-4, 8.4 - i * 2.4, 0, n === 'maya' ? LIME : CHALK, 0.8],
          ]),
        ),
      )
      court.rain(40)
      cheer()
      return
    }
    const people: Name[] = to === 'cup' ? ['maya', 'jay'] : to === 'badge' ? [chaser, target] : [spoon]
    court.stand(
      Object.fromEntries(
        people.map((n, i) => [
          n,
          [1, i ? -6.4 : 6.4, 0, i ? CHALK : to === 'spoon' ? ORANGE : LIME, 1.1],
        ]),
      ),
    )
    if (to === 'cup') {
      court.rain(50)
      cheer()
      run.later(() => {
        court.jump('maya', 16)
        court.spin('maya', 2)
      }, 700)
    } else if (to === 'spoon') groan()
    run.later(
      () =>
        court.says(
          people.at(-1)!,
          to === 'cup'
            ? tr('One more. For the cup.')
            : to === 'badge'
              ? tr('Please stop.')
              : tr('It’s a nice spoon.'),
          3000,
        ),
      900,
    )
  }

  const items = [
    ['cup', tr('The Cup')],
    ['badge', tr('Badges')],
    ['spoon', tr('The spoon')],
    ['wrapped', tr('Wrapped')],
  ] as const
  return (
    <div className="rw-feat">
      <div className="rw-d-chips rw-d-shelf" role="group" aria-label={tr('Silverware')}>
        {items.map(([key, text]) => (
          <button
            type="button"
            key={key}
            aria-pressed={prize === key}
            onClick={() => {
              shelf.set({ prize: key })
              pock(1.1)
              show(key)
            }}
          >
            {text}
          </button>
        ))}
      </div>
      <Say room={items.map(([key]) => describe(key))}>{describe(prize)}</Say>
    </div>
  )
}
