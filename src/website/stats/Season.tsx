import { useId } from 'react'
import { tr } from '../../language'
import { NAMES, SEASON, label, type Name } from '../league'
import { Tip, brief, useScrub, useSize } from './chart'
import { FROM, LAST, RANGE, apart, months, orderAfter, rateAfter, type StatsPair } from './data'
import { dayAndMonth, percent, shortMonth } from './words'

const TOP = 8
const BOTTOM = 26
const LINES = [0, 1, 2].map((i) => RANGE[0] + 10 + (i * (RANGE[1] - RANGE[0] - 20)) / 2)
const TICKS = months()

/** Everyone's win rate after every match, with the chosen two in front. */
export function Season({ pair: { a, b }, wave }: { pair: StatsPair; wave: number }) {
  const title = useId()
  const summary = useId()
  const ends = [a, b].map((n) => [brief(label(n)), percent(rateAfter(n, LAST))])
  // The labels get the room they need, in whichever language they're written.
  const right = 18 + Math.max(...ends.map((words) => words.join(' ').length)) * 8.2
  const left = 8 + Math.max(...LINES.map((v) => percent(v, 0).length)) * 8
  const scrub = useScrub({
    first: FROM,
    last: LAST,
    nearest: (px) => Math.round(FROM + ((px - left) / (width - left - right)) * (LAST - FROM)),
    reset: a + b,
  })
  const [width, height] = useSize(scrub.box, [600, 150])
  const x = (match: number) => left + ((match - FROM) * (width - left - right)) / (LAST - FROM)
  const y = (value: number) =>
    TOP + ((RANGE[1] - value) * (height - TOP - BOTTOM)) / (RANGE[1] - RANGE[0])
  const line = (n: Name) => {
    let d = ''
    for (let i = FROM; i <= LAST; i++)
      d += `${d ? 'L' : 'M'}${x(i).toFixed(1)} ${y(rateAfter(n, i)).toFixed(1)}`
    return d
  }
  const labels = apart(y(rateAfter(a, LAST)), y(rateAfter(b, LAST)), 19, TOP + 4, height - BOTTOM)
  let edge = -Infinity
  const ticks = TICKS.filter(({ match, day }) => {
    const room = shortMonth(day).length * 7.5
    if (x(match) < edge || x(match) + room > width) return false
    edge = x(match) + room + 12
    return true
  })

  const at = scrub.at
  const now = at ?? LAST
  const { day } = SEASON[now - 1]
  const reading = (n: Name) => `${label(n)} ${percent(rateAfter(n, now))}`
  const role = (n: Name) => (n === a ? 'a' : n === b ? 'b' : undefined)

  return (
    <section className="rw-stats-panel rw-stats-season-panel" aria-labelledby={title}>
      <header>
        <h3 id={title}>{tr('Win % this season')}</h3>
        <p className="rw-stats-legend" aria-hidden="true">
          <span data-role="a">{label(a)}</span>
          <span data-role="b">{label(b)}</span>
          <span>{tr('The rest')}</span>
        </p>
      </header>
      <p className="sr" id={summary}>
        {orderAfter(LAST)
          .map((n) => `${label(n)} ${percent(rateAfter(n, LAST))}`)
          .join(', ')}
      </p>
      <div
        {...scrub.slider}
        className="rw-stats-chart rw-stats-season"
        aria-labelledby={title}
        aria-describedby={summary}
        aria-valuetext={`${dayAndMonth(day)}. ${reading(a)}, ${reading(b)}`}
      >
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {LINES.map((v) => (
            <g key={v}>
              <path className="rw-stats-rule" d={`M${left} ${y(v)}H${x(LAST)}`} />
              <text x="0" y={y(v) + 4.5}>
                {percent(v, 0)}
              </text>
            </g>
          ))}
          {ticks.map(({ match, day: first }) => (
            <text key={match} x={x(match)} y={height - 4}>
              {shortMonth(first)}
            </text>
          ))}
          {NAMES.filter((n) => !role(n)).map((n) => (
            <path key={n} className="rw-stats-line" d={line(n)} />
          ))}
          {[b, a].map((n) => (
            <path
              key={n + role(n) + wave}
              className="rw-stats-line rw-stats-draw"
              data-role={role(n)}
              pathLength="1"
              d={line(n)}
            />
          ))}
          {at !== null && (
            <path className="rw-stats-hair" d={`M${x(at)} ${TOP - 6}V${height - BOTTOM + 6}`} />
          )}
          {[b, a].map((n) => {
            const i = n === a ? 0 : 1
            const height = y(rateAfter(n, LAST))
            return (
              <g key={role(n)} data-role={role(n)}>
                {at !== null && at < LAST && (
                  <circle className="rw-stats-dot" cx={x(at)} cy={y(rateAfter(n, at))} r="4.5" />
                )}
                {Math.abs(labels[i] - height) > 4 && (
                  <path
                    className="rw-stats-leader"
                    d={`M${x(LAST) + 6} ${height}L${x(LAST) + 13} ${labels[i]}`}
                  />
                )}
                <circle
                  className="rw-stats-dot rw-stats-end"
                  cx={x(LAST)}
                  r="4.5"
                  style={{ transform: `translateY(${height}px)` }}
                />
                <text
                  className="rw-stats-strong rw-stats-end"
                  x={x(LAST) + 16}
                  y="5"
                  style={{ transform: `translateY(${labels[i]}px)` }}
                >
                  {ends[i].join(' ')}
                </text>
              </g>
            )
          })}
        </svg>
        {at !== null && (
          <Tip x={x(at)}>
            <b>{dayAndMonth(day)}</b>
            <span>{tr('Match {0} of {1}', at, LAST)}</span>
            <ol>
              {orderAfter(at).map((n) => (
                <li key={n} data-role={role(n)}>
                  {label(n)} <strong>{percent(rateAfter(n, at), 0)}</strong>
                </li>
              ))}
            </ol>
          </Tip>
        )}
      </div>
    </section>
  )
}
