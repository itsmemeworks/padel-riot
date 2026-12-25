// Any two of you, across the net or on the same side, and what they'd say about it.
import { useEffect, useEffectEvent, useMemo } from 'react'
import { language, tr, useLanguage } from '../../language'
import { exchange, sampleLink } from '../../ThursdayChat'
import { Share } from '../../ui'
import { website } from '../../../shared/source'
import { SPOT } from '../court'
import { CHALK, Choice, Face, LIME, ORANGE, type FeatureProps } from '../kit'
import { label, memberOf, nameOf, NAMES, partners, VERSUS, type Name } from '../league'
import { linkPair, useLinked, type LinkedPair } from '../linked'
import { pock } from '../sfx'
import { Say, shared, useCourt, useShared } from './parts'
import { score } from './words'

const chosen = shared<LinkedPair>({ a: 'maya', b: 'finn', together: false })

function verdict({ a, b, together }: LinkedPair) {
  if (together) {
    const [won, played] = partners(a, b)
    const lost = played - won
    const names = [label(a), label(b)]
    return won > lost * 2
      ? tr('{0} & {1}: won {2} of {3}. Keep them together.', ...names, won, played)
      : won >= lost
        ? tr('{0} & {1}: won {2} of {3}. It works. Mostly.', ...names, won, played)
        : tr('{0} & {1}: won {2} of {3}. They’ve had a word about the formation.', ...names, won, played)
  }
  const [us, them] = VERSUS[a][b]
  if (us === them) return tr('{0} each. Nobody’s letting it go.', us)
  const result = score(Math.max(us, them), Math.min(us, them))
  const leader = label(us > them ? a : b)
  const gap = Math.abs(us - them)
  return gap === 1
    ? tr('{0} leads {1}. By one. One!', leader, result)
    : gap > 7
      ? tr('{0} leads {1}. Best not to bring it up.', leader, result)
      : tr('{0} leads {1}. ‘About even’, apparently.', leader, result)
}
/** Two bubbles: whoever starts, and the answer. */
const chatter = ({ a, b, together }: LinkedPair) =>
  exchange(memberOf(a), memberOf(b), together).map(({ id, text }) => ({ name: nameOf(id), text }))

/** The longest either of them ever gets, so the panel never changes height. */
function longestChatter() {
  const longest = ['', '']
  for (const a of NAMES)
    for (const b of NAMES)
      if (a < b)
        for (const together of [false, true])
          chatter({ a, b, together }).forEach(({ text }, i) => {
            if (text.length > longest[i].length) longest[i] = text
          })
  return longest
}

export function Rivals({ live }: FeatureProps) {
  const pair = useShared(chosen)
  const { a, b, together } = pair
  const linked = useLinked().pair
  const lang = useLanguage()
  const room = useMemo(() => (lang ? longestChatter() : []), [lang])
  const { court, run } = useCourt(live, () => show(chosen.get()))

  // Someone's sent them here to see two people in particular.
  const arrive = useEffectEvent((to: LinkedPair) => {
    const now = chosen.get()
    if (to.a === now.a && to.b === now.b && to.together === now.together) return
    chosen.set(to)
    if (live) show(to)
  })
  useEffect(() => {
    if (linked) arrive(linked)
  }, [linked])

  function show(to: LinkedPair) {
    const [won, other] = to.together ? partners(to.a, to.b) : VERSUS[to.a][to.b]
    const lost = to.together ? other - won : other
    run.stop()
    court.says(a, null)
    court.says(b, null)
    court.stand(
      to.together
        ? { [to.a]: [...SPOT.a, 0, LIME], [to.b]: [...SPOT.b, 0, LIME] }
        : { [to.a]: [0, 8.2, 0, LIME, 1.15], [to.b]: [0, -8.2, 0, ORANGE, 1.15] },
    )
    court.paint(won, lost, LIME, CHALK, -1.3, 0.8)
    court.tally(won, lost, LIME, to.together ? CHALK : ORANGE)
    for (let i = 0; i < Math.min(10, won + lost); i++)
      run.later(() => pock(0.8 + i * 0.06), 380 + i * 55)
    chatter(to).forEach(({ name, text }, i) =>
      run.later(() => court.says(name, text, 3200 - i * 400), 1300 + i * 1500),
    )
  }
  function choose(to: LinkedPair) {
    chosen.set(to)
    linkPair(to)
    show(to)
  }
  function face(n: Name) {
    if (n === a || n === b) {
      court.jump(n, 11)
      pock(0.9)
      return
    }
    pock(1.2)
    choose({ a: b, b: n, together })
  }

  const lines = chatter(pair)
  return (
    <div className="rw-feat">
      <div className="rw-d-eight" role="group" aria-label={tr('Pick any two players')}>
        {NAMES.map((n) => (
          <button
            type="button"
            className="rw-face-button"
            key={n}
            aria-pressed={n === a || n === b}
            data-side={n === a ? 0 : n !== b ? undefined : together ? 0 : 1}
            onClick={() => face(n)}
          >
            <Face name={n} />
            <em>{label(n)}</em>
          </button>
        ))}
      </div>
      <div className="rw-d-versus">
        <Choice<'v' | 'w'>
          name={tr('Which side')}
          value={together ? 'w' : 'v'}
          set={(to) => {
            pock(0.9)
            choose({ a, b, together: to === 'w' })
          }}
          items={[
            ['v', tr('Against')],
            ['w', tr('Together')],
          ]}
        />
        <div className="rw-d-share">
          <Share
            key={a + b + together}
            text={
              website +
              (language() === 'es' ? 'es/' : '') +
              sampleLink(memberOf(a), memberOf(b), together)
            }
            label={tr('Share pair')}
          />
        </div>
      </div>
      <Say
        room={[
          tr('{0} leads {1}. Best not to bring it up.', label('maya'), score(14, 4)),
          tr(
            '{0} & {1}: won {2} of {3}. They’ve had a word about the formation.',
            label('maya'),
            label('ruby'),
            7,
            11,
          ),
        ]}
      >
        {verdict(pair)}
      </Say>
      <div className="rw-d-exchange" key={a + b + together}>
        {lines.map(({ name, text }, i) => (
          <p key={i} data-room={room[i]}>
            <Face name={name} />
            <span>
              <span className="sr">{label(name)}: </span>
              {text}
            </span>
          </p>
        ))}
      </div>
    </div>
  )
}
