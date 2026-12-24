// Who plays with who: out of the hat, evenly matched, or two people's choice.
import { useState } from 'react'
import { phrase, tr } from '../../language'
import { bench, foursome, SPOT, whirl } from '../court'
import { CHALK, Choice, Face, LIME, ORANGE, type FeatureProps } from '../kit'
import { label, pairLabel, partners, rate, RECORD, type Name, type Pair, type Teams } from '../league'
import { change, theEvening, useEvening } from '../match'
import { buzz, pock, thud } from '../sfx'
import type { Places } from '../world/types'
import { Act, Foot, Say, shared, shuffle, useCourt, useShared } from './parts'
import { percent } from './words'

/** What you find out once it's too late to change partners. */
const confessions = () => [
  [tr('I used to play tennis.'), tr('Oh no.')],
  [tr('New racket. Huge difference.'), tr('Same backhand.')],
]
let confessed = 0

type Mode = 'luck' | 'close' | 'pick'
const setup = shared<{ mode: Mode }>({ mode: 'luck' })

const splits = ([a, b, c, d]: readonly Name[]): Teams[] => [
  [
    [a, b],
    [c, d],
  ],
  [
    [a, c],
    [b, d],
  ],
  [
    [a, d],
    [b, c],
  ],
]
/** How far apart two pairs are on past results. */
const gap = ([[a, b], [c, d]]: Teams) =>
  Math.abs(rate(RECORD[a]) + rate(RECORD[b]) - rate(RECORD[c]) - rate(RECORD[d]))

export function Pairs({ live, next }: FeatureProps) {
  const evening = useEvening()
  const { mode } = useShared(setup)
  const [picked, setPicked] = useState<Name[]>([])
  const [phase, setPhase] = useState<'ready' | 'shuffling' | 'half' | 'done'>('ready')
  const busy = phase === 'shuffling' || phase === 'half'
  const done = phase === 'done'
  const { court, run } = useCourt(live, reset, () => {
    setPicked([])
    setPhase('ready')
  })

  function reset() {
    run.stop()
    setPicked([])
    setPhase('ready')
    const { four, bench: out } = theEvening()
    const spots = [SPOT.a, SPOT.c, SPOT.b, SPOT.d]
    const places: Places = Object.fromEntries(four.map((n, i) => [n, [...spots[i], 0, CHALK]]))
    court.play(null)
    court.paint(null, null)
    for (const n of four) court.hold(n, false)
    court.stand({ ...places, ...bench(out) })
  }
  function draw(chosen?: Teams) {
    const { four, bench: out } = evening
    const teams =
      chosen ??
      (mode === 'close' ? splits(four).sort((a, b) => gap(a) - gap(b))[0] : splits(shuffle(four))[0])
    const [left, right] = teams
    run.stop()
    court.play(null)
    court.paint(null, null)
    change({ teams })
    setPhase('shuffling')
    if (!court.still) {
      for (let i = 0; i < 6; i++)
        run.later(() => {
          whirl(court, four, i, 0.8)
          pock(0.8 + i * 0.1)
        }, i * 180)
      // One at a time, straight down onto their spot.
      const spots = [SPOT.a, SPOT.b, SPOT.c, SPOT.d]
      const places: Places = Object.fromEntries(four.map((n) => [n, [0, 0, 6, CHALK]]))
      ;[...left, ...right].forEach((n, i) =>
        run.later(
          () => {
            places[n] = [...spots[i], 0, i < 2 ? LIME : ORANGE] as [number, number, number, string]
            court.stand({ ...places }, false)
            run.later(() => court.drop(n, 20), 250)
            run.later(() => {
              thud()
              buzz(20)
              court.shake(0.6)
            }, 430)
            if (i === 1) setPhase('half')
          },
          1150 + i * 430,
        ),
      )
    }
    run.later(() => {
      const [ours, theirs] = teams.map((pair) => partners(...pair))
      for (const n of four) court.hold(n, false)
      court.stand({ ...foursome(left, right), ...bench(out) })
      court.paint(percent(rate(ours)), percent(rate(theirs)), LIME, CHALK)
      court.says(left[1], rate(ours) > 50 ? tr('Oh, we’ve got this.') : tr('Again?'), 2600)
      const said = confessions()[confessed++ % 2]
      said.forEach((text, i) => run.later(() => court.says(right[1 - i], text, 2800), 1500 + i * 1300))
      setPhase('done')
    }, 3250)
  }
  function pick(n: Name) {
    if (busy) return
    if (mode !== 'pick') {
      pock(1.2)
      court.jump(n, 9)
      return
    }
    const before = done ? [] : picked
    const now = before.includes(n) ? before.filter((x) => x !== n) : [...before, n]
    if (done) reset()
    pock(1.2)
    setPicked(now)
    court.jump(n, 9)
    if (now.length === 2) draw([now as Pair, evening.four.filter((x) => !now.includes(x)) as Pair])
  }

  /** Names, then won and played, for each pair. */
  const history = (teams: Teams) =>
    teams.flatMap((pair) => [pairLabel(pair), ...partners(...pair)] as const)
  const [ours, won, of, theirs, won2, of2] = history(evening.teams)
  return (
    <div className="rw-feat">
      <Choice<Mode>
        name={tr('How to pair up')}
        value={mode}
        set={(to) => {
          pock()
          setup.set({ mode: to })
          reset()
        }}
        items={[
          ['luck', tr('Pure luck')],
          ['close', tr('Close game')],
          ['pick', tr('We’ll pick')],
        ]}
      />
      <div className="rw-d-faces">
        {evening.four.map((n) => {
          const side = done ? evening.teams.findIndex((pair) => pair.includes(n)) : -1
          return (
            <button
              type="button"
              className="rw-face-button"
              key={n}
              data-side={side < 0 ? undefined : side}
              aria-pressed={mode === 'pick' ? picked.includes(n) : undefined}
              onClick={() => pick(n)}
            >
              <Face name={n} />
              <em>{label(n)}</em>
            </button>
          )
        })}
      </div>
      <Foot
        acts={
          mode === 'pick' ? (
            <Act off={!done} onClick={() => next('picks')}>
              {tr('Call it')}
            </Act>
          ) : (
            <>
              <Act off={busy} again={done} onClick={() => draw()}>
                {done ? tr('Draw again') : tr('Draw the pairs')}
              </Act>
              {done && (
                <Act soft onClick={() => next('picks')}>
                  {tr('Call it')}
                </Act>
              )}
            </>
          )
        }
      >
        <Say
          room={[
            tr(
              '{0} won {1} of {2} together. {3}, {4} of {5}.',
              ...history([
                ['maya', 'ruby'],
                ['finn', 'nico'],
              ]),
            ),
            tr('We’ll match the pairs on past results.'),
            tr('Tap two who fancy playing together.'),
          ]}
        >
          {done
            ? phrase(
                '{0} won {1} of {2} together. {3}, {4} of {5}.',
                <b>{ours}</b>,
                won,
                of,
                <b>{theirs}</b>,
                won2,
                of2,
              )
            : phase === 'half'
              ? pairLabel(evening.teams[0]) + '…'
              : busy
                ? tr('Shuffling. No bribes.')
                : mode === 'luck'
                  ? tr('Straight out of the hat.')
                  : mode === 'close'
                    ? tr('We’ll match the pairs on past results.')
                    : tr('Tap two who fancy playing together.')}
        </Say>
      </Foot>
    </div>
  )
}
