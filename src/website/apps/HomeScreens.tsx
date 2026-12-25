// Home, up to the score: replying, the four and how it went.
import { Shuffle } from 'lucide-react'
import { useState } from 'react'
import { tr } from '../../language'
import { SPOT, foursome, rally } from '../court'
import { CHALK, LIME } from '../kit'
import { label, pairLabel, type SetScore } from '../league'
import { buzz, pock, thud } from '../sfx'
import type { Places, World } from '../world/types'
import { useLook, usePhone, useScene, useShot, type Shot } from './context'
import { MATES, pairRecord, scoreOf, settled } from './evening'
import { CLAY, ends, ringed } from './looks'
import { Board, Card, Sheet, Shout, Versus } from './pieces'

const waiting: Places = ringed({ finn: [...SPOT.b], jay: [...SPOT.d], zoe: [...SPOT.c] })
const all: Places = ringed({ ...waiting, maya: [...SPOT.a] })
/** Who's on the court tonight, wherever the app shows it. */
export const lineUp = (isIn: boolean) => (isIn ? all : waiting)

/** Down the court from your own baseline, the way the pairs are drawn. */
export const TALL: Shot = { az: 0, el: 0.8, w: 13, tall: 20 }

/** The winner's half in lime. */
export function paintScore(court: World, [us, them]: SetScore) {
  court.paint(us, them, us > them ? LIME : CHALK, them > us ? LIME : CHALK)
}

export function Home() {
  const { evening, send } = usePhone()
  const [said, setSaid] = useState<'in' | 'shy' | null>(evening.in ? 'in' : null)
  const { court, timers } = useScene('home', (world) => world.stand(lineUp(evening.in)))
  useLook('day')
  useShot({ w: 25, el: 0.66 })

  function reply() {
    send({ type: 'in' })
    setSaid('in')
    pock(1.2)
    court.stand(all)
    timers.after(560, () => {
      thud()
      buzz(30)
      court.shake(0.8)
      MATES.forEach((n, i) => timers.after(i * 70, () => court.jump(n, 9)))
    })
  }
  function shy() {
    send({ type: 'shy' })
    setSaid('shy')
    court.jump('finn', 15)
    court.spin('finn')
    pock(0.7)
  }
  function draw() {
    send({ type: 'draw', mate: MATES[Math.floor(Math.random() * MATES.length)] })
  }
  return (
    <>
      <Shout
        title={said === 'in' ? tr('Four in.') : said === 'shy' ? tr('Sure?') : tr('Three in. One more.')}
        sub={
          said === 'in'
            ? tr('Last one in brings the balls. That’s you.')
            : said === 'shy'
              ? tr('Finn says they’ll cover. Finn is thrilled.')
              : tr('Saturday, 7pm') + '. ' + tr('Riverside Padel, Court 2') + '.'
        }
      />
      <Sheet>
        <div className="rw-acts rw-m-reply">
          <button type="button" className="rw-btn" onClick={evening.in ? draw : reply}>
            {evening.in && <Shuffle size={21} strokeWidth={2.4} aria-hidden="true" />}
            {evening.in ? tr('Draw the teams') : tr('I’m in')}
          </button>
          {!evening.in && (
            <button type="button" className="rw-btn soft" onClick={shy}>
              {tr('Can’t play')}
            </button>
          )}
        </div>
        <p className="rw-m-aside">{tr('Ruby can’t. Liv, Nico and Max haven’t said.')}</p>
        <Card title={tr('You against this lot')}>
          <ul>
            {MATES.map((n) => (
              <Versus key={n} name={n} score={evening.numbers.against[n]} />
            ))}
          </ul>
        </Card>
      </Sheet>
    </>
  )
}

export function Ready() {
  const { evening, send } = usePhone()
  const [us, them] = evening.teams!
  useScene('ready', (world) => {
    world.stand(ends(us, them))
    thud()
  })
  useLook('dusk', { light: 0.85, turf: CLAY })
  useShot(TALL)
  return (
    <>
      <Shout
        size="middle"
        title={tr('You’re with {0}.', label(us[1]))}
        sub={tr('{0} wins from {1} together.', ...pairRecord(evening, us))}
      />
      <Sheet>
        <p className="rw-m-aside middle">{tr('Maya drew this at 18:44. It can’t be drawn again.')}</p>
        <div className="rw-acts">
          <button type="button" className="rw-btn" onClick={() => send({ type: 'play' })}>
            {tr('We’ve played. Add the score')}
          </button>
        </div>
      </Sheet>
    </>
  )
}

export function Score() {
  const { evening, send } = usePhone()
  const { sets } = evening
  const [us, them] = evening.teams!
  const { court } = useScene('score', (world) => {
    world.stand(ringed(foursome(us, them)))
    rally(world, us, them, () => pock(0.6 + Math.random() * 0.2))
  })
  useLook('night', { flood: 1, light: 0.35 })
  useShot({ w: 26, el: 0.8, lit: true })
  const short = settled(sets)

  function give(k: number, side: 0 | 1) {
    const s = sets[k]
    const next = { side, i: s.side === side ? (s.i + 1) % 7 : s.i }
    send({ type: 'set', set: k, side })
    paintScore(court, scoreOf(next))
    pock(1 + k * 0.15)
    for (const n of side ? them : us) court.jump(n, 9)
  }
  return (
    <>
      <Shout
        title={tr('How did it go?')}
        sub={tr('Tap a side to give it the set. Tap again to change the score.')}
      />
      <Sheet>
        <Board
          teams={[us, them]}
          sets={sets.map(scoreOf)}
          cell={(pair, side, k) => {
            const off = k === 2 && short
            const games = scoreOf(sets[k])[side]
            return (
              <button
                type="button"
                key={k}
                className={!off && sets[k].side === side ? 'won' : ''}
                disabled={off}
                aria-label={
                  off
                    ? tr('Set {0}, {1}: not played', k + 1, pairLabel(pair))
                    : tr('Set {0}, {1}: {2}', k + 1, pairLabel(pair), games)
                }
                onClick={() => give(k, side)}
              >
                {off ? '' : games}
              </button>
            )
          }}
        />
        <div className="rw-acts">
          <button type="button" className="rw-btn" onClick={() => send({ type: 'done' })}>
            {tr('That’s the score')}
          </button>
        </div>
      </Sheet>
    </>
  )
}
