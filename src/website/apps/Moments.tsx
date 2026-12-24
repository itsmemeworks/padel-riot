// The good bit: the score, the streak, the rivalry and the table, one at a
// time, like they matter. Tap for the next one.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { tr } from '../../language'
import { foursome } from '../court'
import { CHALK, LIME, ORANGE } from '../kit'
import { label, rate, standings, type Name, type Tally } from '../league'
import { buzz, cheer, groan, pock, thud } from '../sfx'
import type { World } from '../world/types'
import { useLook, usePhone, useScene, useShot } from './context'
import { scoreLine } from './evening'
import { paintScore } from './HomeScreens'
import { Shout } from './pieces'
import { nth, pairTitle, percentOf, points } from './words'

export function podium(world: World, record: Record<Name, Tally>) {
  const heights = [3, 2.1, 1.4]
  const top = standings(record).slice(0, 3)
  world.podium(heights)
  world.stand(
    Object.fromEntries(
      top.map((n, i) => [n, [-0.6, [0, 3.5, -3.5][i], heights[i], n === 'maya' ? LIME : CHALK, 1.2]]),
    ),
  )
}

const BEATS = [Score, Streak, Rivalry, Rank]
/** The streak takes longer to count, and nobody minds. */
const lengthOf = (beat: number, won: boolean) => (beat === 1 && won ? 4100 : 3400)

export function Moments() {
  const { evening, send, live, world } = usePhone()
  const won = evening.done!.won
  const [beat, setBeat] = useState(0)
  const tap = useRef<HTMLButtonElement>(null)
  const length = lengthOf(beat, won)
  const next = () => (beat + 1 < BEATS.length ? setBeat(beat + 1) : send({ type: 'seen' }))
  useEffect(() => tap.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    if (!live || world.still) return
    const id = window.setTimeout(() => {
      if (beat + 1 < BEATS.length) setBeat(beat + 1)
      else send({ type: 'seen' })
    }, length)
    return () => clearTimeout(id)
  }, [beat, length, live, world, send])
  const Beat = BEATS[beat]
  return (
    <>
      <div className="rw-m-steps" aria-hidden="true">
        {BEATS.map((_, i) => (
          <i
            key={i}
            className={i < beat ? 'done' : i === beat && live ? 'on' : ''}
            style={{ '--time': length + 'ms' } as CSSProperties}
          />
        ))}
      </div>
      <Beat />
      <button type="button" className="rw-m-tap" ref={tap} aria-label={tr('Next')} onClick={next} />
    </>
  )
}

function Score() {
  const { evening } = usePhone()
  const { won, sets } = evening.done!
  const [us, them] = evening.teams!
  const winners = won ? us : them
  useScene('score', (world, { after }) => {
    world.stand(foursome(us, them))
    paintScore(world, sets.at(-1)!)
    world.shake(1)
    buzz([40, 40, 80])
    if (won) {
      cheer()
      world.rain(74)
    } else groan()
    for (let k = 0; k < 3; k++)
      winners.forEach((n, i) =>
        after(k * 1000 + i * 90, () => {
          world.jump(n, 15)
          world.spin(n)
        }),
      )
  })
  useLook(won ? 'dusk' : 'sunset', { flood: 1, light: 0.5 })
  useShot({ az: won ? 2.2 : 1, el: 0.52, w: 24.5, lit: true })
  return <Shout size="loud" title={tr('{0} take it', pairTitle(winners))} sub={scoreLine(sets)} />
}

function Streak() {
  const { evening, world } = usePhone()
  const { won, before } = evening.done!
  const { streak } = evening.numbers
  const [count, setCount] = useState(world.still ? streak : 1)
  const number = useRef<HTMLParagraphElement>(null)
  useScene('streak', (court, { after }) => {
    court.stand({ maya: [1.5, 3.5, 0, won ? LIME : CHALK, 1.5] }, false)
    if (!won) {
      court.squash('maya', 1)
      groan()
      return
    }
    for (let k = 1; k <= streak; k++) {
      const last = k === streak
      after(court.still ? 0 : 120 + k * 150 + (last ? 200 : 0), () => {
        setCount(k)
        if (!court.still)
          number.current?.animate(
            [{ transform: `scale(${last ? 1.6 : 1.35})` }, { transform: 'none' }],
            {
              duration: last ? 320 : 180,
              easing: 'ease-out',
            },
          )
        court.jump('maya', last ? 15 : 7)
        pock(0.7 + k * 0.13)
        if (!last) return
        court.spin('maya', 3, 1100)
        court.shake(1)
        buzz(60)
        thud()
      })
    }
  })
  useLook(won ? 'fire' : 'night', { light: won ? 0.8 : 0.5 })
  useShot({ el: 0.34, w: 8.4, tall: 6.4, x: 1.5, y: 1.3, z: 3.5 })
  if (!won)
    return (
      <Shout
        size="loud"
        title={tr('Streak over')}
        sub={tr('{0} was nice while it lasted.', before.streak)}
      />
    )
  return (
    <>
      <p className="rw-m-count" ref={number} aria-hidden="true">
        {count}
      </p>
      <Shout
        size="loud"
        title={tr('In a row')}
        spoken={tr('{0} wins in a row', streak)}
        sub={tr('Your longest yet. Unbearable by Thursday.')}
      />
    </>
  )
}

function Rivalry() {
  const { evening } = usePhone()
  const { rival } = evening.done!
  const [mine, theirs] = evening.numbers.against[rival]
  useScene('rivalry', (world, { after }) => {
    world.stand({ maya: [0, 8.2, 0, LIME, 1.15], [rival]: [0, -8.2, 0, ORANGE, 1.15] })
    world.paint(mine, theirs, LIME, CHALK, -1.3, 0.8)
    world.tally(mine, theirs)
    for (let k = 0; k < Math.min(12, mine + theirs); k++) after(380 + k * 55, () => pock(0.8 + k * 0.05))
  })
  useLook('night', { flood: 0.75, light: 0.35 })
  useShot({ el: 0.95, w: 25.5, lit: true })
  const score = [`${mine}–${theirs}`, label(rival)]
  return (
    <Shout
      size="loud"
      title={
        mine === theirs
          ? tr('Dead level')
          : mine > theirs
            ? tr('You lead')
            : tr('{0} leads', label(rival))
      }
      sub={
        mine === theirs
          ? tr('{0} against {1}, one ball per match. Rematch?', ...score)
          : tr('{0} against {1}, one ball per match', ...score)
      }
    />
  )
}

function Rank() {
  const { evening } = usePhone()
  const { rank, rankBefore } = evening.done!
  const { record } = evening.numbers
  const [leader, second] = standings(record)
  const first = rank === 1
  useScene('rank', (world, { after }) => {
    podium(world, record)
    if (!first) return pock()
    cheer()
    world.rain(50)
    world.shake(1)
    after(700, () => {
      world.jump('maya', 18)
      world.spin('maya', 3)
    })
  })
  useLook(first ? 'dawn' : 'day')
  useShot({ el: 0.34, w: 13.5, tall: 9.5, y: 2.4 })
  return (
    <Shout
      size="loud"
      title={
        first
          ? tr('New number one')
          : rank < rankBefore
            ? tr('Up to {0}', nth(rank))
            : rank > rankBefore
              ? tr('Down to {0}', nth(rank))
              : tr('Still {0}', nth(rank))
      }
      sub={
        first
          ? tr(
              '{0} to {1}’s {2}. Screenshot it.',
              percentOf(record.maya),
              label(second),
              percentOf(record[second]),
            )
          : tr('{0} points behind {1}', points(rate(record[leader]) - rate(record.maya)), label(leader))
      }
    />
  )
}
