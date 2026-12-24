// Home, up to the score: replying, the four and how it went.
import { useState } from 'react'
import { tr } from '../../language'
import { SPOT, foursome, rally } from '../court'
import { CHALK, LIME, ORANGE } from '../kit'
import { label, pairLabel, rate, standings, type Pair, type SetScore } from '../league'
import { buzz, pock, thud } from '../sfx'
import type { Places, World } from '../world/types'
import { useLook, usePhone, useScene, useShot } from './context'
import { MATES, bestYet, pairRecord, rankOf, scoreOf, settled } from './evening'
import { Card, Sheet, Shout, Versus } from './pieces'
import { nth, pairTitle, points } from './words'

const waiting: Places = { finn: [...SPOT.b, 0], jay: [...SPOT.d, 0], zoe: [...SPOT.c, 0] }
const all: Places = { ...waiting, maya: [...SPOT.a, 0, LIME] }

/** The winner's half in their colour. */
export function paintScore(court: World, [us, them]: SetScore) {
  court.paint(us, them, us > them ? LIME : CHALK, them > us ? ORANGE : CHALK)
}

export function Home() {
  const { evening, send } = usePhone()
  const { numbers } = evening
  const [said, setSaid] = useState<'in' | 'shy' | null>(null)
  const { court, timers } = useScene('home', (world) => world.stand(evening.in ? all : waiting))
  useLook('day')
  useShot({ w: 26 })
  const order = standings(numbers.record)
  const rank = rankOf(numbers)
  const rival = order[rank === 1 ? 1 : rank - 2]
  const gap = points(Math.abs(rate(numbers.record[rival]) - rate(numbers.record.maya)))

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
        title={said === 'in' ? tr('That’s four') : said === 'shy' ? tr('Sure?') : tr('Saturday, 7pm')}
        sub={
          said === 'in'
            ? tr('Last one in brings the balls. That’s you.')
            : said === 'shy'
              ? tr('Finn says they’ll cover. Finn is thrilled.')
              : tr('Riverside Padel, Court 2')
        }
      />
      <Sheet>
        <div className="rw-m-two">
          <Card title={tr('Your streak')}>
            <p className="rw-m-figure">
              <b>{numbers.streak}</b> {numbers.streak === 1 ? tr('win') : tr('wins')}
            </p>
            {bestYet(numbers.streak) && <p className="rw-m-quiet">{tr('Your best yet')}</p>}
          </Card>
          <Card title={tr('Your rank')}>
            <p className="rw-m-figure lilac">
              <b>{nth(rank)}</b> {tr('of 8')}
            </p>
            <p className="rw-m-quiet">
              {rank === 1
                ? tr('{0} points ahead of {1}', gap, label(rival))
                : tr('{0} points behind {1}', gap, label(rival))}
            </p>
          </Card>
        </div>
        <Card title={tr('You against this lot')}>
          <ul>
            {MATES.map((n) => (
              <Versus key={n} name={n} score={numbers.against[n]} />
            ))}
          </ul>
        </Card>
        <div className="rw-acts">
          <button type="button" className="rw-btn" onClick={evening.in ? draw : reply}>
            {evening.in ? tr('Draw the teams') : tr('I’m in')}
          </button>
          {!evening.in && (
            <button type="button" className="rw-btn soft" onClick={shy}>
              {tr('Can’t play')}
            </button>
          )}
        </div>
      </Sheet>
    </>
  )
}

export function Ready() {
  const { evening, send } = usePhone()
  const [us, them] = evening.teams!
  const records = [pairRecord(evening, us), pairRecord(evening, them)] as const
  useScene('ready', (world) => {
    world.stand(foursome(us, them))
    world.paint(Math.round(rate(records[0])), Math.round(rate(records[1])), LIME, CHALK)
    thud()
  })
  useLook('dusk', { light: 0.75 })
  useShot({ w: 26, el: 0.8 })
  return (
    <>
      <Shout title={pairTitle(us)} sub={tr('against {0}', pairLabel(them))} />
      <Sheet>
        <Card title={tr('Win % as a pair')}>
          <div className="rw-m-pairs">
            {[us, them].map((pair, i) => (
              <p key={i}>
                <b>{pairLabel(pair)}</b>
                <span className="rw-m-quiet">{tr('{0} of {1} together', ...records[i])}</span>
              </p>
            ))}
          </div>
        </Card>
        <Card title={tr('You against them')}>
          <ul>
            {them.map((n) => (
              <Versus key={n} name={n} score={evening.numbers.against[n]} />
            ))}
          </ul>
        </Card>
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
    world.stand(foursome(us, them))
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
        <Card>
          <div className="rw-m-sets">
            {([us, them] as Pair[]).map((pair, side) => (
              <div key={side} role="group" aria-label={pairLabel(pair)}>
                <span>{pairLabel(pair)}</span>
                {sets.map((s, k) => {
                  const off = k === 2 && short
                  const games = scoreOf(s)[side]
                  return (
                    <button
                      type="button"
                      key={k}
                      className={!off && s.side === side ? 'won' : ''}
                      disabled={off}
                      aria-label={
                        off
                          ? tr('Set {0}, {1}: not played', k + 1, pairLabel(pair))
                          : tr('Set {0}, {1}: {2}', k + 1, pairLabel(pair), games)
                      }
                      onClick={() => give(k, side as 0 | 1)}
                    >
                      {off ? '' : games}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </Card>
        <div className="rw-acts">
          <button type="button" className="rw-btn" onClick={() => send({ type: 'done' })}>
            {tr('That’s the score')}
          </button>
        </div>
      </Sheet>
    </>
  )
}
