// Benched? Call the winner and the score, then watch it play out.
import { useState } from 'react'
import { tr } from '../../language'
import { bench, foursome, rally } from '../court'
import { CHALK, Choice, Face, LIME, ORANGE, type FeatureProps } from '../kit'
import { BENCH, label, pairLabel, type Name, type SetScore } from '../league'
import { change, theEvening, useEvening } from '../match'
import { cheer, groan, pock } from '../sfx'
import { Act, Foot, Say, shared, useCourt, useShared } from './parts'
import { score } from './words'

type Side = 0 | 1
/** Who wins, and whether the losers take a set. */
const call = shared<{ winner: Side; dropped: Side }>({ winner: 0, dropped: 1 })

const SETS: SetScore[] = [
  [6, 3],
  [6, 4],
  [7, 5],
  [7, 6],
  [6, 2],
]
function aSet(winner: Side): SetScore {
  const [a, b] = SETS[Math.floor(Math.random() * SETS.length)]
  return winner ? [b, a] : [a, b]
}
/** The visitor's pick is a slight favourite. Everyone likes being right. */
function playOut(pick: Side, dropped: Side) {
  const winner: Side = Math.random() < 0.62 ? pick : pick ? 0 : 1
  const loser: Side = winner ? 0 : 1
  const straight = Math.random() < (dropped ? 0.3 : 0.6)
  const order = straight
    ? [winner, winner]
    : Math.random() < 0.5
      ? [winner, loser, winner]
      : [loser, winner, winner]
  return { winner, straight, sets: order.map(aSet) }
}
const setText = (sets: readonly SetScore[]) => sets.map(([a, b]) => score(a, b)).join('  ')

type Result = { winner: Side; score: string; points: number }

export function Predict({ live, next }: FeatureProps) {
  const { teams, bench: out, sets } = useEvening()
  const { winner, dropped } = useShared(call)
  const by: Name = out[0] ?? 'maya'
  const [phase, setPhase] = useState<'open' | 'locked' | 'done'>('open')
  const [played, setPlayed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const { court, run } = useCourt(live, reset, () => {
    setPhase('open')
    setPlayed(0)
  })
  const locked = phase !== 'open'

  function reset() {
    run.stop()
    setPhase('open')
    setPlayed(0)
    const [left, right] = theEvening().teams
    court.rain(0)
    court.paint(null, null)
    court.stand({ ...foursome(left, right), ...bench(out.length ? out : ['maya']) })
    if (!court.still) run.later(() => rally(court, left, right), 900)
  }
  function lock() {
    const game = playOut(winner, dropped)
    const [left, right] = teams
    run.stop()
    change({ sets: game.sets })
    setPlayed(0)
    setPhase('locked')
    pock(0.8)
    if (!court.still) rally(court, left, right, () => pock(0.6))
    court.says(by, tr('{0}, easy.', score(2, dropped)), 1800)
    game.sets.forEach((set, i) =>
      run.later(
        () => {
          const ours = set[0] > set[1]
          court.paint(...set, ours ? LIME : CHALK, ours ? CHALK : ORANGE)
          for (const n of ours ? left : right) court.jump(n, 11)
          pock(1 + i * 0.2)
          court.shake(0.4)
          setPlayed(i + 1)
        },
        1000 + i * 1100,
      ),
    )
    run.later(
      () => {
        const called = game.winner === winner
        const exact = called && (game.straight ? 0 : 1) === dropped
        court.play(null)
        if (called) {
          cheer()
          court.rain(exact ? 60 : 24)
          court.shake(1)
          court.jump(by, 18)
          court.spin(by, 3)
        } else groan()
        court.says(
          by,
          exact ? tr('Told you!') : called ? tr('Close enough.') : tr('I was robbed.'),
          3400,
        )
        setResult({
          winner: game.winner,
          score: score(2, game.straight ? 0 : 1),
          points: exact ? 5 : called ? 3 : 0,
        })
        setPhase('done')
      },
      1100 + game.sets.length * 1100,
    )
  }
  function choose(side: Side) {
    call.set({ winner: side })
    pock(1.1)
    for (const n of teams[side]) court.jump(n, 11)
  }

  const backing = (side: Side) =>
    by === 'maya'
      ? tr('You’re backing {0} to win {1}.', pairLabel(teams[side]), score(2, dropped))
      : tr('{0} is backing {1} to win {2}.', label(by), pairLabel(teams[side]), score(2, dropped))
  const done = phase === 'done' && result
  return (
    <div className="rw-feat">
      {/* The call and how it went share one space, so nothing moves when it lands. */}
      <div className="rw-d-call">
        <div className="rw-d-open" inert={!!done} data-hidden={!!done}>
          <div className="rw-d-picks" role="group" aria-label={tr('Who wins?')}>
            {([0, 1] as const).map((side) => (
              <button
                type="button"
                key={side}
                aria-pressed={winner === side}
                aria-disabled={locked || undefined}
                onClick={() => locked || choose(side)}
              >
                <span>
                  {teams[side].map((n) => (
                    <Face name={n} key={n} />
                  ))}
                </span>
                {pairLabel(teams[side])}
              </button>
            ))}
          </div>
          <div className={locked ? 'rw-d-locked' : ''}>
            <Choice<'0' | '1'>
              name={tr('Score in sets')}
              value={dropped ? '1' : '0'}
              set={(to) => {
                if (locked) return
                call.set({ dropped: to === '1' ? 1 : 0 })
                pock(1.2)
              }}
              items={[
                ['0', score(2, 0)],
                ['1', score(2, 1)],
              ]}
            />
          </div>
        </div>
        {done && <Points by={by} result={done} took={pairLabel(teams[done.winner])} />}
      </div>
      <Foot
        acts={
          <>
            <Act
              off={phase === 'locked'}
              again={!!done}
              onClick={() => {
                if (!done) return lock()
                pock()
                reset()
              }}
            >
              {done ? tr('Call another') : tr('Lock it in')}
            </Act>
            {done && (
              <Act soft onClick={() => next('match-day')}>
                {tr('Send proof')}
              </Act>
            )}
          </>
        }
      >
        <Say
          room={[
            backing(0),
            backing(1),
            tr('You can win something in your slippers.'),
            tr('Nothing for that. Except advice.'),
          ]}
        >
          {done
            ? done.points
              ? tr('You can win something in your slippers.')
              : tr('Nothing for that. Except advice.')
            : phase === 'locked'
              ? played
                ? setText(sets.slice(0, played))
                : tr('Locked. No take-backs.')
              : backing(winner)}
        </Say>
      </Foot>
    </div>
  )
}

/** The points, and where they leave you in the bench league. */
function Points({ by, result, took }: { by: Name; result: Result; took: string }) {
  const { points } = result
  const table = BENCH.map((row) => ({
    ...row,
    points: row.points + (row.name === by ? points : 0),
  })).sort((a, b) => b.points - a.points)
  const at = table.findIndex((row) => row.name === by)
  const rows = [0, 1, 2, Math.max(3, at)]
  return (
    <div className="rw-d-result">
      <div className="rw-d-points">
        <b>+{points}</b>
        <strong>{points === 5 ? tr('Bang on!') : points ? tr('Right winner!') : tr('Unlucky!')}</strong>
        <span>{tr('{0} took it {1}.', took, result.score)}</span>
      </div>
      <div className="rw-d-mini">
        <h3>{tr('Bench league')}</h3>
        <ol>
          {rows.map((i) => (
            <li key={i} value={i + 1} className={i === at ? 'me' : ''}>
              <em>{i + 1}</em>
              <Face name={table[i].name} />
              <span>{label(table[i].name)}</span>
              <b>{tr('{0} pts', table[i].points)}</b>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
