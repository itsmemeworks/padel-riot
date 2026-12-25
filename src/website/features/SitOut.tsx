// Five yeses, four places. Take turns or draw for it.
import { useState } from 'react'
import { tr } from '../../language'
import { bench, SPOT, whirl } from '../court'
import { CHALK, Choice, Face, LIME, type FeatureProps } from '../kit'
import { label, SINCE_REST, type Name, type Pair } from '../league'
import { change, useEvening } from '../match'
import { buzz, groan, pock, thud } from '../sfx'
import type { Places } from '../world/types'
import { Act, Foot, Say, shared, shuffle, useCourt, useShared } from './parts'
import { list } from './words'

const ORDER: Name[] = ['maya', 'jay', 'finn', 'zoe', 'liv', 'ruby', 'nico', 'max']
type Mode = 'turn' | 'luck'
const setup = shared<{ count: number; mode: Mode }>({ count: 5, mode: 'turn' })

/** Everyone who said yes, then whoever else is around. */
const people = (yes: readonly Name[], count: number) =>
  [...yes, ...ORDER.filter((n) => !yes.includes(n))].slice(0, count)
const four = (names: readonly Name[]): Places =>
  Object.fromEntries(names.map((n, i) => [n, [...[SPOT.a, SPOT.b, SPOT.c, SPOT.d][i], 0, CHALK]]))
const grumble = (i: number) =>
  [
    tr('I’d only just warmed up.'),
    tr('Fine. I’ll coach from here.'),
    tr('I’m keeping score then.'),
    tr('I brought the balls!'),
  ][i]

export function SitOut({ live, next }: FeatureProps) {
  const evening = useEvening()
  const { count: chosen, mode } = useShared(setup)
  const count = Math.max(chosen, Math.min(8, evening.yes.length))
  const names = people(evening.yes, count)
  const [phase, setPhase] = useState<'ready' | 'drawing' | 'done'>('ready')
  const { court, run } = useCourt(
    live,
    () => {
      setup.set({ count })
      setPhase('ready')
      gather(names)
    },
    () => setPhase((now) => (now === 'drawing' ? 'ready' : now)),
  )

  function gather(all: Name[]) {
    const places: Places = {}
    all.forEach((n, i) => {
      const angle = (i / all.length) * Math.PI * 2
      places[n] = [Math.cos(angle) * 3.3, Math.sin(angle) * 6.4, 0, n === 'maya' ? LIME : CHALK, 0.9]
    })
    court.stand(places)
  }
  function reset(to: { count?: number; mode?: Mode }) {
    run.stop()
    setPhase('ready')
    const places = to.count ?? count
    const all = people(evening.yes, places)
    // Fewer people than said yes: the last ones in drop out.
    if (places < evening.yes.length) change({ yes: all })
    setup.set({ count, ...to })
    for (const n of ORDER) court.hold(n, false)
    gather(all)
  }
  function draw() {
    const places = names.length - 4
    const out = (
      mode === 'turn' ? [...names].sort((a, b) => SINCE_REST[b] - SINCE_REST[a]) : shuffle(names)
    ).slice(0, places)
    const playing = names.filter((n) => !out.includes(n))
    run.stop()
    pock()
    setPhase('drawing')
    change({
      yes: names,
      bench: out,
      four: playing,
      teams: [playing.slice(0, 2) as Pair, playing.slice(2) as Pair],
    })
    if (!court.still)
      for (let i = 0; i < 7; i++)
        run.later(() => {
          whirl(court, names, i)
          pock(0.8 + i * 0.1)
        }, i * 190)
    run.later(() => {
      for (const n of names) court.hold(n, false)
      court.stand(four(playing))
      run.later(() => {
        thud()
        buzz(20)
        court.shake(0.6)
      }, 380)
    }, 1500)
    run.later(() => {
      court.stand({ ...four(playing), ...bench(out) })
      groan()
      setPhase('done')
      out.forEach((n, i) => run.later(() => court.says(n, grumble(i), 3200), 600 + i * 500))
    }, 2150)
  }

  const done = phase === 'done'
  const [first] = evening.bench
  const said =
    phase === 'drawing'
      ? tr('Nobody make eye contact.')
      : done
        ? evening.bench.length > 1
          ? tr('{0} sit this one out.', list(evening.bench))
          : mode === 'luck'
            ? tr('{0}, you’re benched. Bad luck.', label(first))
            : SINCE_REST[first] > 1
              ? tr('{0}, you’re benched. {1} in a row is plenty.', label(first), SINCE_REST[first])
              : tr('{0}, you’re benched.', label(first))
        : mode === 'turn'
          ? tr('Matches in a row since each last sat out.')
          : tr('Same odds for everyone. Even the organiser.')
  return (
    <div className="rw-feat">
      <div className="rw-d-step">
        <button
          type="button"
          aria-label={tr('One fewer')}
          aria-disabled={count === 5 || undefined}
          onClick={() => {
            if (count === 5) return
            pock(0.9 + count * 0.05)
            reset({ count: count - 1 })
          }}
        >
          −
        </button>
        <b aria-live="polite" key={count}>
          {count === 5
            ? tr('Five are in')
            : count === 6
              ? tr('Six are in')
              : count === 7
                ? tr('Seven are in')
                : tr('Eight are in')}
        </b>
        <button
          type="button"
          aria-label={tr('One more')}
          aria-disabled={count === 8 || undefined}
          onClick={() => {
            if (count === 8) return
            pock(1 + count * 0.05)
            reset({ count: count + 1 })
          }}
        >
          +
        </button>
      </div>
      <Choice<Mode>
        name={tr('How to choose')}
        value={mode}
        set={(to) => {
          pock()
          reset({ mode: to })
        }}
        items={[
          ['turn', tr('Take turns')],
          ['luck', tr('Leave it to luck')],
        ]}
      />
      <ul className="rw-d-people">
        {names.map((n) => (
          <li key={n} className={done && evening.bench.includes(n) ? 'out' : ''}>
            <Face name={n} />
            <span className="sr">{label(n)}</span>
            <em className={mode === 'turn' ? '' : 'off'}>{SINCE_REST[n]}</em>
          </li>
        ))}
      </ul>
      <Foot
        acts={
          <>
            <Act off={phase === 'drawing'} again={done} onClick={draw}>
              {phase === 'drawing'
                ? tr('Drawing…')
                : done
                  ? tr('Draw again')
                  : count === 5
                    ? tr('Bench one')
                    : count === 6
                      ? tr('Bench two')
                      : count === 7
                        ? tr('Bench three')
                        : tr('Bench four')}
            </Act>
            {done && (
              <Act soft onClick={() => next('teams')}>
                {tr('Pick pairs')}
              </Act>
            )}
          </>
        }
      >
        <Say
          room={[
            tr('Matches in a row since each last sat out.'),
            tr('Same odds for everyone. Even the organiser.'),
            tr('{0}, you’re benched. {1} in a row is plenty.', label('maya'), 10),
            tr('{0} sit this one out.', list(['maya', 'jay', 'finn', 'ruby'])),
          ]}
        >
          {said}
        </Say>
      </Foot>
    </div>
  )
}
