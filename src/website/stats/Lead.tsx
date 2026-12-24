import { useId } from 'react'
import { tr } from '../../language'
import { label } from '../league'
import { Tip, useScrub, useSize } from './chart'
import { lead, type Meeting, type StatsPair } from './data'
import { dayAndMonth, shortMonth, signed } from './words'

const LEFT = 2
const RIGHT = 36
const TOP = 9
const BOTTOM = 24

/** Up when the first player wins, down when the second does. */
export function Lead({ pair, met, wave }: { pair: StatsPair; met: Meeting[]; wave: number }) {
  const { a, b, together } = pair
  const id = useId()
  const steps = lead(met)
  const which = [a, b, together].join()
  const scrub = useScrub({
    first: 1,
    last: met.length,
    nearest: (x) => Math.ceil(((x - LEFT) / (width - LEFT - RIGHT)) * met.length),
    reset: which,
  })
  const [width, height] = useSize(scrub.box, [272, 190])

  // At least four steps tall, so one win doesn't look like a landslide.
  const spare = Math.max(0, 4 - (Math.max(1, ...steps) - Math.min(-1, ...steps))) / 2
  const high = Math.max(1, ...steps) + spare
  const low = Math.min(-1, ...steps) - spare
  const x = (i: number) => LEFT + (i * (width - LEFT - RIGHT)) / met.length
  const y = (k: number) => TOP + ((high - k) * (height - TOP - BOTTOM)) / (high - low)
  const zero = y(0)
  // Each meeting is one step wide and stands at the lead it left behind.
  const line =
    `M${LEFT} ${zero}` +
    steps
      .slice(1)
      .map((k, i) => `V${y(k)}H${x(i + 1)}`)
      .join('')
  const end = steps[met.length]

  const at = scrub.at
  const seen = met.slice(0, at ?? met.length)
  const { day, won: wonIt } = met[(at ?? met.length) - 1]
  const won = seen.filter((m) => m.won).length
  const [A, B] = [label(a), label(b)]
  const outcome = together
    ? wonIt
      ? tr('Won that one.')
      : tr('Lost that one.')
    : tr('{0} won that one.', wonIt ? A : B)
  const tally = together
    ? tr('Won {0} of {1}', won, seen.length)
    : `${A} ${won}–${seen.length - won} ${B}`
  const months = [met[0].day, met[met.length - 1].day].map(shortMonth)

  return (
    <div
      {...scrub.slider}
      className="rw-stats-chart rw-stats-lead"
      aria-label={together ? tr('Wins minus losses') : tr('How the lead’s moved')}
      aria-valuetext={`${dayAndMonth(day)}. ${outcome} ${tally}`}
    >
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <clipPath id={id + 'up'}>
          <rect width={width} height={zero + 1.25} />
        </clipPath>
        <clipPath id={id + 'down'}>
          <rect y={zero + 1.25} width={width} height={height} />
        </clipPath>
        <g key={which + wave}>
          {(['up', 'down'] as const).map((side) => (
            <g key={side} clipPath={`url(#${id + side})`} data-side={side}>
              <path className="rw-stats-area" d={`${line}V${zero}Z`} />
              <path className="rw-stats-line rw-stats-draw" pathLength="1" d={line} />
            </g>
          ))}
        </g>
        <path className="rw-stats-axis" d={`M${LEFT} ${zero}H${x(met.length)}`} />
        {at !== null && (
          <>
            <path className="rw-stats-hair" d={`M${x(at - 0.5)} ${TOP - 5}V${height - BOTTOM + 5}`} />
            <circle
              className="rw-stats-dot"
              cx={x(at - 0.5)}
              cy={y(steps[at])}
              r="5"
              data-side={steps[at] < 0 ? 'down' : 'up'}
            />
          </>
        )}
        <g className="rw-stats-end" style={{ transform: `translateY(${y(end)}px)` }}>
          <circle
            className="rw-stats-dot"
            cx={x(met.length)}
            r="5"
            data-side={end < 0 ? 'down' : 'up'}
          />
          <text className="rw-stats-strong" x={width} y="5" textAnchor="end">
            {signed(end)}
          </text>
        </g>
        <text x={LEFT} y={height - 4}>
          {months[0]}
        </text>
        {met.length > 1 && months[0] !== months[1] && (
          <text x={x(met.length)} y={height - 4} textAnchor="end">
            {months[1]}
          </text>
        )}
      </svg>
      {at !== null && (
        <Tip x={x(at - 0.5)}>
          <b>{dayAndMonth(day)}</b>
          <span>{outcome}</span>
          <strong>{tally}</strong>
        </Tip>
      )}
    </div>
  )
}
