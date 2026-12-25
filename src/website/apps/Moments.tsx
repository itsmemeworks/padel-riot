// The good bit: the score, the streak, the rivalry and the table, one at a
// time, like they matter. Tap for the next one.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { tr } from '../../language'
import { foursome } from '../court'
import { BLUE, CHALK, LIME } from '../kit'
import { NAMES, label, rate, standings, type Name, type Tally } from '../league'
import { buzz, cheer, groan, pock, thud } from '../sfx'
import type { World } from '../world/types'
import { useLook, usePhone, useScene, useShot, useTimers } from './context'
import { scoreList, setsWon } from './evening'
import { GRASS, RING, ringed } from './looks'
import { Board, Coin, Sheet, Shout } from './pieces'
import { nth, pairTitle, percentOf, points } from './words'

export function podium(world: World, record: Record<Name, Tally>) {
  const heights = [3, 2.1, 1.4]
  const top = standings(record).slice(0, 3)
  world.podium(heights)
  world.stand(
    ringed(Object.fromEntries(top.map((n, i) => [n, [-0.6, [0, 3.5, -3.5][i], heights[i], '', 1.2]]))),
  )
}

const BEATS = [Score, Streak, Rivalry, Rank]
/** The score and the table have more to read, and the streak takes longer to count. */
const lengthOf = (beat: number, won: boolean) =>
  beat === 1 ? (won ? 4100 : 3400) : beat === 2 ? 3400 : 4600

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
    world.stand(ringed(foursome(us, them)))
    world.paint(...setsWon(sets), CHALK, CHALK)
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
  useLook(won ? 'dawn' : 'sunset', { turf: won ? BLUE : GRASS })
  useShot({ az: won ? 1.75 : 1.4, el: 0.7, w: 24.5 })
  const title = won ? tr('You won.') : tr('You lost.')
  return (
    <>
      <Shout
        size="loud"
        title={title}
        spoken={title + ' ' + scoreList(sets)}
        sub={tr('{0} take it', pairTitle(winners)) + '.'}
      />
      <Sheet>
        <Board teams={[us, them]} sets={sets} />
      </Sheet>
    </>
  )
}

function Streak() {
  const { evening, world } = usePhone()
  const { won, before } = evening.done!
  const { streak } = evening.numbers
  const [count, setCount] = useState(world.still ? streak : 1)
  const number = useRef<HTMLParagraphElement>(null)
  useScene('streak', (court, { after }) => {
    court.stand({ maya: [1.5, 3.5, 0, LIME, 1.5] }, false)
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
        court.jump('maya', last ? 9 : 6)
        pock(0.7 + k * 0.13)
        if (!last) return
        court.spin('maya', 3, 1100)
        court.shake(1)
        buzz(60)
        thud()
      })
    }
  })
  useLook('dusk', { light: won ? 0.85 : 0.55 })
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
    world.stand({ maya: [0, 8.2, 0, LIME, 1.15], [rival]: [0, -8.2, 0, RING[rival], 1.15] })
    world.paint(mine, theirs, LIME, CHALK, -1.3, 0.8)
    world.tally(mine, theirs, LIME, RING[rival])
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
  const { before, rank, rankBefore } = evening.done!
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
    <>
      <Shout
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
            : tr(
                '{0} points behind {1}',
                points(rate(record[leader]) - rate(record.maya)),
                label(leader),
              )
        }
      />
      <Sheet>
        <Ladder before={before.record} now={record} />
      </Sheet>
    </>
  )
}

/** The top of the table as it was, then as it is. */
function Ladder({ before, now }: { before: Record<Name, Tally>; now: Record<Name, Tally> }) {
  const { live, world } = usePhone()
  const timers = useTimers()
  const [moved, setMoved] = useState(world.still)
  useEffect(() => {
    if (live) timers.after(1100, () => setMoved(true))
  }, [live, timers])
  const was = standings(before)
  const is = standings(now)
  const seen = NAMES.filter((n) => n === 'maya' || was.indexOf(n) < 3 || is.indexOf(n) < 3)
  const order = moved ? is : was
  const rows = order.filter((n) => seen.includes(n))
  return (
    <div className="rw-m-card rw-m-ladder">
      <h4>{tr('Win rate')}</h4>
      <ol style={{ '--rows': rows.length } as CSSProperties}>
        {seen.map((n) => (
          <li
            key={n}
            className={n === 'maya' ? 'you' : ''}
            style={{ '--place': rows.indexOf(n) } as CSSProperties}
          >
            <em>{order.indexOf(n) + 1}</em>
            <Coin name={n} />
            <span>{n === 'maya' ? tr('You') : label(n)}</span>
            <b>{percentOf((moved ? now : before)[n])}</b>
          </li>
        ))}
      </ol>
    </div>
  )
}
