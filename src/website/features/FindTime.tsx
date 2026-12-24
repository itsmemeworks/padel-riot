// Tap when you're free and see who else is. Four is a match.
import { tr } from '../../language'
import { SPOT } from '../court'
import { CHALK, LIME, type FeatureProps } from '../kit'
import { NAMES, type Name, type Pair } from '../league'
import { change } from '../match'
import { buzz, cheer, pock } from '../sfx'
import type { Place, Places } from '../world/types'
import { Act, Foot, Say, shared, useCourt, useShared } from './parts'
import { capitals, dayName, list, partName, sentence, slotName } from './words'

type Slot = [day: number, part: number]
/** Who else has already said yes: Thursday to Sunday, morning to evening. */
const FREE: Name[][][] = [
  [[], ['liv'], ['jay']],
  [['ruby'], ['ruby', 'max'], ['jay', 'finn', 'zoe', 'liv']],
  [['finn', 'nico'], ['zoe'], ['max', 'finn']],
  [['jay', 'nico', 'ruby'], ['finn'], ['nico']],
]
const DAYS = [0, 1, 2, 3]
const PARTS = [0, 1, 2]
const FRIDAY = 1
const key = ([day, part]: Slot) => day + '-' + part

const poll = shared<{ mine: string[]; last: Slot; tapped: boolean }>({
  mine: [],
  last: [FRIDAY, 2],
  tapped: false,
})
const mates = ([day, part]: Slot) => FREE[day][part]
function free(slot: Slot, mine = poll.get().mine): Name[] {
  return mine.includes(key(slot)) ? ['maya', ...mates(slot)] : mates(slot)
}
const isOn = (slot: Slot, mine = poll.get().mine) =>
  mine.includes(key(slot)) && free(slot, mine).length >= 4

function outcome(slot: Slot, mine: string[], tapped: boolean) {
  if (!mine.length && !tapped) return tr('Four mates have replied. Try Friday evening.')
  const name = sentence(slotName(slot))
  const others = mates(slot)
  if (isOn(slot, mine))
    return others.length > 3
      ? tr('{0}. That’s five. Game on!', name)
      : tr('{0}. That’s four. Game on!', name)
  if (mine.includes(key(slot))) {
    if (!others.length) return tr('{0}: just you. Three short.', name)
    if (others.length === 1) return tr('{0}: you and {1}. Two short.', name, list(others))
    return tr('{0}: you, {1}. One short.', name, list(others))
  }
  if (!others.length) return tr('{0}. Tumbleweed.', name)
  return others.length === 1
    ? tr('{0}: just {1}.', name, list(others))
    : tr('{0}: {1}.', name, list(others))
}
function cellLabel(slot: Slot, mine: string[]) {
  const name = sentence(slotName(slot))
  const others = mates(slot)
  if (!mine.includes(key(slot)))
    return others.length ? tr('{0}. Free: {1}', name, list(others)) : tr('{0}. Nobody free yet', name)
  return others.length ? tr('{0}. Free: you, {1}', name, list(others)) : tr('{0}. Free: just you', name)
}

export function FindTime({ live, next }: FeatureProps) {
  const { mine, last, tapped } = useShared(poll)
  const { court, run } = useCourt(live, () => show(false))
  const on = isOn(last, mine)

  function show(tap: boolean) {
    const slot = poll.get().last
    const names = free(slot)
    const enough = names.length >= 4
    const spots = [SPOT.a, SPOT.c, SPOT.b, SPOT.d, [-7.5, 0]]
    const places: Places = {}
    names.forEach((n, i) => {
      const [x, z] = spots[i]
      places[n] = [x, z, 0, n === 'maya' ? LIME : CHALK] satisfies Place
    })
    court.stand(places)
    court.paint(
      names.length || '',
      names.length ? capitals(tr('In')) : '',
      enough ? LIME : CHALK,
      CHALK,
      -0.1,
      0.72,
    )
    if (!tap) return
    run.stop()
    if (isOn(slot)) {
      cheer()
      buzz([30, 30, 60])
      court.shake(0.7)
      court.rain(26)
      names.forEach((n, i) =>
        run.later(
          () => {
            court.jump(n, 14)
            court.spin(n)
          },
          350 + i * 80,
        ),
      )
    } else {
      court.rain(0)
      const mate = mates(slot)[0]
      if (mate)
        run.later(() => court.says(mate, names.length > 2 ? tr('Nearly!') : tr('Anyone else?')), 500)
    }
  }

  function tap(slots: Slot[], slot: Slot) {
    const now = poll.get().mine
    const keys = slots.map(key)
    const all = keys.every((k) => now.includes(k))
    const mineNow = now.filter((k) => !keys.includes(k)).concat(all ? [] : keys)
    poll.set({ mine: mineNow, last: slot, tapped: true })
    pock(1 + mates(slot).length * 0.12)
    if (isOn(slot)) {
      const yes = free(slot)
      const bench: Name[] = [yes.length > 4 ? 'maya' : NAMES.find((n) => !yes.includes(n))!]
      const four = yes.filter((n) => !bench.includes(n))
      change({ slot, yes, bench, four, teams: [four.slice(0, 2) as Pair, four.slice(2) as Pair] })
    }
    show(true)
  }

  const slots = PARTS.flatMap((part) => DAYS.map((day): Slot => [day, part]))
  return (
    <div className="rw-feat">
      <div className="rw-d-poll" role="group" aria-label={tr('When can you play?')}>
        <i />
        {DAYS.map((day) => (
          <span key={day}>{sentence(dayName(day, 'short'))}</span>
        ))}
        {PARTS.map((part) => {
          const row = DAYS.map((day): Slot => [day, part])
          return [
            <button
              type="button"
              className="rw-d-poll-row"
              key={part}
              aria-pressed={row.every((slot) => mine.includes(key(slot)))}
              onClick={() => tap(row, [FRIDAY, part])}
            >
              {partName(part)}
            </button>,
            ...row.map((slot) => {
              const count = free(slot, mine).length
              return (
                <button
                  type="button"
                  className={'rw-d-slot' + (isOn(slot, mine) ? ' four' : '')}
                  key={key(slot)}
                  aria-pressed={mine.includes(key(slot))}
                  aria-label={cellLabel(slot, mine)}
                  onClick={() => tap([slot], slot)}
                >
                  <b key={count}>{count || ''}</b>
                </button>
              )
            }),
          ]
        })}
      </div>
      <Foot
        acts={
          <Act off={!on} onClick={() => next('chat')}>
            {tr('Open the match')}
          </Act>
        }
      >
        <Say
          room={[
            outcome(last, [], false),
            ...slots.flatMap((slot) => [outcome(slot, [], true), outcome(slot, [key(slot)], true)]),
          ]}
        >
          {outcome(last, mine, tapped)}
        </Say>
      </Foot>
    </div>
  )
}
