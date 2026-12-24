// The whole season as a race: 96 matches in about 12 seconds.
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { locale, phrase, tr } from '../../language'
import { CHALK, LIME, type FeatureProps } from '../kit'
import { label, NAMES, rate, SEASON, standings, STEPS, type Name } from '../league'
import { cheer, pock } from '../sfx'
import type { Places } from '../world/types'
import { Say, useCourt } from './parts'
import { percent, sentence } from './words'

const LAST = SEASON.length
const TICK = 125

const monthName = (match: number) =>
  sentence(
    new Intl.DateTimeFormat(locale(), { month: 'long', timeZone: 'UTC' }).format(
      new Date(SEASON[match - 1].day + 'T12:00:00Z'),
    ),
  )
const longestMonth = () =>
  SEASON.map((_, i) => monthName(i + 1)).reduce((a, b) => (b.length > a.length ? b : a))

/** Everyone in their own lane. Further along is a better win rate. */
function lanes(match: number, leader: Name): Places {
  return Object.fromEntries(
    NAMES.map((n, i) => {
      const along = Math.max(0, Math.min(1, (rate(STEPS[match][n]) - 15) / 62))
      const z = match ? 8.6 - along * 15.4 : 8.6
      return [n, [4 - i * 1.14, z, 0, n === leader ? LIME : CHALK, 0.56]]
    }),
  )
}

export function Race({ live }: FeatureProps) {
  const [at, setAt] = useState(0)
  const [on, setOn] = useState(false)
  // Read inside timers, where state would be a step behind.
  const now = useRef(0)
  const lead = useRef<Name | null>(null)
  const seen = useRef(false)
  const { court, run, still } = useCourt(
    live,
    () => {
      court.lanes(true)
      go(now.current)
      if (seen.current) return
      seen.current = true
      if (still) go(LAST)
      else run.later(play, 700)
    },
    () => setOn(false),
  )

  function go(match: number) {
    const [first] = standings(STEPS[match])
    if (match > 4 && lead.current !== first) {
      court.spin(first, 1, 600)
      pock(1.4)
    }
    lead.current = first
    now.current = match
    setAt(match)
    court.stand(lanes(match, first))
  }
  function pause() {
    run.stop()
    setOn(false)
  }
  function play() {
    run.stop()
    if (now.current >= LAST) go(0)
    if (still) return go(LAST)
    setOn(true)
    const from = now.current
    const start = performance.now()
    const tick = () => {
      go(Math.min(LAST, from + 1 + Math.floor((performance.now() - start) / TICK)))
      if (now.current < LAST) {
        run.later(tick, TICK - ((performance.now() - start) % TICK))
        return
      }
      setOn(false)
      cheer()
      court.rain(40)
      if (lead.current) {
        court.jump(lead.current, 16)
        court.spin(lead.current, 3)
      }
    }
    run.later(tick, TICK)
  }

  const order = standings(STEPS[at])
  const leads = percent(rate(STEPS[at][order[0]]))
  return (
    <div className="rw-feat">
      <div className="rw-d-race">
        <button
          type="button"
          className="rw-d-round"
          aria-label={on ? tr('Pause') : tr('Play the season')}
          onClick={() => {
            pock()
            if (on) pause()
            else play()
          }}
        >
          {on ? (
            <Pause size={24} fill="currentColor" aria-hidden="true" />
          ) : at === LAST ? (
            <RotateCcw size={24} strokeWidth={2.6} aria-hidden="true" />
          ) : (
            <Play size={24} fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <div className="rw-d-slider" style={{ '--v': at / LAST } as CSSProperties}>
          <i aria-hidden="true">
            <b />
          </i>
          <input
            type="range"
            min={0}
            max={LAST}
            value={at}
            aria-label={tr('Match')}
            aria-valuetext={
              at
                ? tr('Match {0} of {1}. {2} leads.', at, LAST, label(order[0]))
                : tr('Eight mates. All of them confident.')
            }
            onChange={(e) => {
              pause()
              go(Number(e.currentTarget.value))
            }}
          />
        </div>
      </div>
      <Say
        quiet
        room={[
          tr(
            '{0}: {1} leads on {2}. {3} has bought a new racket.',
            longestMonth(),
            'Maya',
            percent(100),
            'Maya',
          ),
          tr('Eight mates. All of them confident.'),
        ]}
      >
        {at
          ? phrase(
              '{0}: {1} leads on {2}. {3} has bought a new racket.',
              <b>{monthName(at)}</b>,
              label(order[0]),
              leads,
              label(order[7]),
            )
          : tr('Eight mates. All of them confident.')}
      </Say>
      {/* Not a running commentary: only the final standings are announced. */}
      <span className="sr" aria-live="polite">
        {at === LAST && !on ? tr('Match {0} of {1}. {2} leads.', LAST, LAST, label(order[0])) : ''}
      </span>
    </div>
  )
}
