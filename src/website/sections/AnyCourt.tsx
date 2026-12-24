import { useEffect, useRef, useState } from 'react'
import { locale, tr } from '../../language'
import { courtAt, director, useLive } from '../director'
import { useRun, useWorld } from '../kit'
import { SEASON } from '../league'
import { pock, thud } from '../sfx'
import { stage } from '../world/current'
import { Scene, Title } from './Scene'

/** Where the season was played, and how each court got booked. */
const places = () => [
  { name: tr('That week in Marbella'), booked: tr('Booked on a hotel tablet'), matches: 2 },
  { name: tr('Zoe’s work courts'), booked: tr('Booked by email, somehow'), matches: 7 },
  { name: tr('The leisure centre'), booked: tr('Booked by phone'), matches: 27 },
  { name: tr('The new place'), booked: tr('Booked on the club’s app'), matches: 19 },
  { name: 'Riverside Padel', booked: tr('Booked on Playtomic'), matches: 41 },
]
const MATCHES = [2, 7, 27, 19, 41]
/** Four ways to bring a booking over, and the court each one lands on. */
const ways = () => [
  {
    court: 4,
    label: tr('Share from Playtomic'),
    done: tr('Pasted. Court, date and time filled themselves in.'),
  },
  {
    court: 3,
    label: tr('Screenshot'),
    done: tr('Read off the screenshot. It never leaves your phone.'),
  },
  { court: 1, label: tr('Calendar file'), done: tr('Imported. One event, one match.') },
  { court: 2, label: tr('Type it in'), done: tr('Old school. Works every time.') },
]

/** Captions for the five courts. The director keeps them over the right ones. */
export function Captions() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    director.captions([...box.current!.children] as HTMLElement[])
    return () => director.captions([])
  }, [])
  return (
    <div className="rw-captions" ref={box} aria-hidden="true">
      {places().map(({ name, booked }) => (
        <div key={name}>
          <p>
            <b>{name}</b>
            {booked}
          </p>
        </div>
      ))}
    </div>
  )
}

const caption = (i: number) =>
  document.querySelector<HTMLElement>(`.rw-captions > :nth-child(${i + 1}) > p`)

export function AnyCourt() {
  const live = useLive('any-court')
  const world = useWorld()
  const run = useRun()
  const total = useRef<HTMLElement>(null)
  const counting = useRef(0)
  /** Each tour outlives its last ball only if nothing newer has started. */
  const tour = useRef(0)
  const [way, setWay] = useState<number>()

  function count(from: number, to: number) {
    cancelAnimationFrame(counting.current)
    const start = performance.now()
    const step = (now: number) => {
      const t = world.still ? 1 : Math.min(1, (now - start) / 380)
      if (total.current)
        total.current.textContent = Math.round(from + (to - from) * t).toLocaleString(locale())
      if (t < 1) counting.current = requestAnimationFrame(step)
    }
    step(start)
  }
  function land(i: number, balls: number) {
    const [x, y, z] = courtAt(i)
    world.burst(x, z, y - 1, balls)
    director.spotlight(i)
    caption(i)?.animate([{ scale: '1' }, { scale: '1.18' }, { scale: '1' }], {
      duration: world.still ? 0 : 380,
      easing: 'ease-out',
    })
  }
  /** The ball calls at every court, adding up the season as it goes. */
  function visit(i: number, played: number, me: number) {
    if (me !== tour.current) return
    const ms = i ? (i < 5 ? 640 : 1050) : 400
    world.fly(courtAt((i + 4) % 5), courtAt(i % 5), ms, 12, () => {
      if (me !== tour.current) return
      land(i % 5, 26)
      const sum = i < 5 ? played + MATCHES[i] : played
      if (i < 5) count(played, sum)
      run.later(() => visit(i + 1, sum, me), i < 5 ? 120 : 500)
    })
  }
  useEffect(() => {
    if (!live) return
    world.big(4.2)
    const me = ++tour.current
    if (world.still || !stage().live) {
      count(SEASON.length, SEASON.length)
      director.spotlight(4)
    } else {
      count(0, 0)
      run.later(() => visit(0, 0, me), 300)
    }
    return () => {
      tour.current++
      cancelAnimationFrame(counting.current)
      run.stop()
    }
  }, [live, world, run])

  function book(i: number) {
    setWay(i)
    pock(1.3)
    run.stop()
    count(SEASON.length, SEASON.length)
    const me = ++tour.current
    const { court } = ways()[i]
    if (!live || !stage().live) return
    world.fly([30, 30, 30], courtAt(court), 700, 9, () => {
      if (me !== tour.current) return
      land(court, 40)
      world.shake(0.5)
      thud()
      // The tour never ends, so it's only for people who like things moving.
      if (!world.still) run.later(() => visit(court + 6, SEASON.length, me), 700)
    })
  }
  return (
    <Scene id="any-court">
      <div className="rw-copy">
        <Title id="any-court" text={tr('Any court. Any app. One table.')} em={5} />
        <p>
          {tr(
            'Playtomic is great for a court, or a game with three strangers who all say they’re intermediate. This is for the mates you play with every week, wherever you booked it.',
          )}
        </p>
        <div className="rw-box">
          <div className="rw-ways" role="group" aria-label={tr('Add your booking')}>
            {ways().map(({ label }, i) => (
              <button type="button" key={label} aria-pressed={way === i} onClick={() => book(i)}>
                {label}
              </button>
            ))}
          </div>
          <p className="rw-say" aria-live="polite">
            {way === undefined ? tr('Booked it? Bring it over.') : ways()[way].done}
          </p>
        </div>
        <p className="rw-total">
          <b ref={total}>{SEASON.length}</b>
          <span>{tr('matches, five courts, one very biased group chat')}</span>
        </p>
      </div>
    </Scene>
  )
}
