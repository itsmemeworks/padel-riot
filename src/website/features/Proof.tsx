// The score card: all four agree it, eventually, and off it goes.
import { useState } from 'react'
import { tr } from '../../language'
import { foursome } from '../court'
import { CHALK, Face, LIME, ORANGE, type FeatureProps } from '../kit'
import { label, pairLabel, type SetScore, type Teams } from '../league'
import { theEvening, useEvening } from '../match'
import { cheer, pock } from '../sfx'
import { Act, Foot, Say, shared, useCourt, useShared } from './parts'

const COLOURS = ['lime', 'orange', 'pink', 'blue'] as const
type Colour = (typeof COLOURS)[number]
const look = shared<{ colour: Colour; hide: boolean }>({ colour: 'lime', hide: false })
const colourName = (colour: Colour) =>
  colour === 'lime'
    ? tr('Lime')
    : colour === 'orange'
      ? tr('Orange')
      : colour === 'pink'
        ? tr('Pink')
        : tr('Blue')

const winnerOf = (sets: readonly SetScore[]) =>
  sets.filter(([a, b]) => a > b).length * 2 > sets.length ? 0 : 1

export function Proof({ live }: FeatureProps) {
  const { teams, sets } = useEvening()
  const { colour, hide } = useShared(look)
  const [phase, setPhase] = useState<'ready' | 'asking' | 'objecting' | 'agreed' | 'sent'>('ready')
  /** How many have said yes so far. */
  const [agreed, setAgreed] = useState(0)
  const won = winnerOf(sets)
  const lost = teams[1 - won]
  const { court, run } = useCourt(
    live,
    () => {
      setPhase('ready')
      setAgreed(0)
      const evening = theEvening()
      const last = evening.sets.at(-1)!
      const ours = last[0] > last[1]
      court.stand(foursome(...evening.teams))
      court.paint(...last, ours ? LIME : CHALK, ours ? CHALK : ORANGE)
    },
    () => {
      setPhase((now) => (now === 'asking' || now === 'objecting' ? 'ready' : now))
      setAgreed(0)
    },
  )

  function agree() {
    run.stop()
    setPhase('asking')
    setAgreed(0)
    pock(0.8)
    teams
      .flat()
      .filter((n) => n !== lost[1])
      .forEach((n, i) =>
        run.later(
          () => {
            court.says(n, tr('Agreed'), 5000)
            court.jump(n, 9)
            pock(1 + i * 0.15)
            setAgreed(i + 1)
          },
          300 + i * 420,
        ),
      )
    run.later(() => {
      court.says(lost[1], tr('It hit the cage first.'), 1700)
      pock(0.6)
      setPhase('objecting')
    }, 1900)
    run.later(() => {
      court.says(lost[1], tr('Fine.'), 4000)
      setPhase('agreed')
      cheer()
      court.rain(60)
      court.shake(0.8)
      teams[won].forEach((n, i) =>
        run.later(() => {
          court.jump(n, 16)
          court.spin(n)
        }, i * 90),
      )
      run.later(() => court.says(teams[won][0], tr('Vamos!'), 3200), 500)
      run.later(() => court.says(lost[0], tr('It was a double fault.'), 3200), 1500)
    }, 3700)
  }
  function send() {
    setPhase('sent')
    pock(1.6)
    court.shake(0.4)
  }
  function again() {
    setPhase('ready')
    setAgreed(0)
    pock()
  }
  /** A new look deserves to be seen, even if the last one has gone. */
  function restyle(next: Partial<{ colour: Colour; hide: boolean }>) {
    look.set(next)
    pock(1.2)
    if (phase === 'sent') setPhase('agreed')
  }

  const silent = tr('Sent. {0} has seen it. {0} is not replying.', label(lost[0]))
  const said =
    phase === 'sent'
      ? silent
      : phase === 'agreed'
        ? tr('All four agree. It’s in the book.')
        : phase === 'objecting'
          ? tr('{0} would like a word.', label(lost[1]))
          : agreed === 3
            ? tr('Three of four.')
            : agreed === 2
              ? tr('Two of four.')
              : agreed === 1
                ? tr('One of four.')
                : tr('One of you adds it. The others check it.')
  return (
    <div className="rw-feat">
      <ScoreCard teams={teams} sets={sets} colour={colour} hide={hide} gone={phase === 'sent'} />
      <div className="rw-d-tools">
        <div className="rw-d-swatches" role="group" aria-label={tr('Card colour')}>
          {COLOURS.map((c) => (
            <button
              type="button"
              key={c}
              data-colour={c}
              aria-label={colourName(c)}
              aria-pressed={colour === c}
              onClick={() => restyle({ colour: c })}
            />
          ))}
        </div>
        <button
          type="button"
          className="rw-d-toggle"
          aria-pressed={hide}
          onClick={() => restyle({ hide: !hide })}
        >
          {tr('Hide names')}
        </button>
      </div>
      <Foot
        acts={
          <Act
            off={phase === 'asking' || phase === 'objecting'}
            onClick={phase === 'sent' ? again : phase === 'agreed' ? send : agree}
          >
            {phase === 'sent'
              ? tr('Play it again')
              : phase === 'agreed'
                ? tr('Send to WhatsApp')
                : tr('Get all four to agree')}
          </Act>
        }
      >
        <Say room={[silent, tr('One of you adds it. The others check it.')]}>{said}</Say>
      </Foot>
    </div>
  )
}

function ScoreCard({
  teams,
  sets,
  colour,
  hide,
  gone,
}: {
  teams: Teams
  sets: readonly SetScore[]
  colour: Colour
  hide: boolean
  gone: boolean
}) {
  const won = winnerOf(sets)
  return (
    <div
      className={'rw-d-scorecard' + (gone ? ' gone' : '')}
      data-colour={colour}
      aria-hidden={gone || undefined}
    >
      {([0, 1] as const).map((side) => (
        <div key={side}>
          {!hide && (
            <span className="rw-d-duo-faces">
              {teams[side].map((n) => (
                <Face name={n} key={n} />
              ))}
            </span>
          )}
          <strong>
            {!hide ? pairLabel(teams[side]) : side === won ? tr('Winners') : tr('The other lot')}
          </strong>
          {sets.map((set, i) => (
            <b key={i} className={set[side] > set[1 - side] ? 'won' : ''}>
              {set[side]}
            </b>
          ))}
        </div>
      ))}
    </div>
  )
}
