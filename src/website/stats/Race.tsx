import { useMemo, type CSSProperties } from 'react'
import { sitePrefix } from '../../edition'
import { tr } from '../../language'
import { Face } from '../kit'
import { SEASON, STEPS, label, type Name } from '../league'
import { useScrub } from './chart'
import { FROM, LAST, ORDER, RANGE, leaders, orderAfter, rateAfter, type StatsPair } from './data'
import { colourOf, dayAndMonth, figure, headline, percent } from './words'

/** What the headline says before anyone touches the ball. */
const today = () => {
  const [top, second] = ORDER
  return headline(top, rateAfter(top, LAST) - rateAfter(second, LAST), false)
}

/** A win rate with its sign in small type, on whichever side the language puts it. */
function Rate({ value }: { value: number }) {
  return (
    <b>
      {figure(value).map(({ type, value: text }, i) =>
        type === 'percentSign' || type === 'literal' ? <small key={i}>{text}</small> : text,
      )}
    </b>
  )
}

/**
 * Who's top. The strip underneath is the whole season in the leader's colour:
 * drag the ball back and everyone runs to where they were that night.
 */
export function Race({
  pair: { a, b },
  pick,
  arrived,
}: {
  pair: StatsPair
  /** Tap anyone to see them with whoever gives them the most trouble. */
  pick: (n: Name) => void
  /** The bars run out from nothing when this turns true. */
  arrived: boolean
}) {
  const strip = useMemo(leaders, [])
  const scrub = useScrub({
    first: FROM,
    last: LAST,
    nearest: (x) => FROM + Math.round((x / (scrub.box.current?.clientWidth || 1)) * (LAST - FROM)),
    reset: '',
  })
  const now = scrub.at ?? LAST
  const order = orderAfter(now)
  const [top, second] = order
  const { day } = SEASON[now - 1]
  const rewound = now < LAST
  const gap = rateAfter(top, now) - rateAfter(second, now)
  const says = headline(top, gap, rewound)
  const match = tr('Match {0} of {1}', now, LAST)
  const reading = [a, b].map((n) => `${label(n)} ${percent(rateAfter(n, now))}`).join(', ')

  return (
    <>
      <div className="rw-stats-top">
        <h3>
          <span>{says}</span>
          {/* Keeps today's room, so the ball stays under your finger. */}
          {rewound && <span aria-hidden="true">{today()}</span>}
        </h3>
        <p>
          {rewound
            ? `${dayAndMonth(day)}. ${match}.`
            : tr(
                '{0} points ahead of {1}',
                figure(gap)
                  .filter(({ type }) => type !== 'percentSign' && type !== 'literal')
                  .map(({ value }) => value)
                  .join(''),
                label(second),
              ) + '.'}
        </p>
      </div>
      <section className="rw-stats-panel rw-stats-race-panel" aria-labelledby="rw-stats-race-title">
        <h3 className="sr" id="rw-stats-race-title">
          {tr('The table')}
        </h3>
        <ol>
          {ORDER.map((n, i) => {
            const place = order.indexOf(n)
            const [won, played] = STEPS[now][n]
            return (
              <li key={n} data-first={!place || undefined} style={{ '--place': place } as CSSProperties}>
                <button type="button" aria-pressed={n === a || n === b} onClick={() => pick(n)}>
                  <em>{place + 1}</em>
                  <span className="rw-stats-track">
                    <span
                      key={String(arrived)}
                      className="rw-stats-bar"
                      style={
                        {
                          '--colour': colourOf(n),
                          '--i': i,
                          width: `max(var(--coin), ${(100 * rateAfter(n, now)) / RANGE[1]}%)`,
                        } as CSSProperties
                      }
                    >
                      <span>{label(n)}</span>
                      <Face name={n} />
                    </span>
                  </span>
                  <span className="rw-stats-rate">
                    <Rate value={rateAfter(n, now)} />
                    <span>{tr('{0} of {1}', won, played)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="rw-stats-season">
          <div
            {...scrub.slider}
            className="rw-stats-chart rw-stats-strip"
            aria-label={tr('Win % this season')}
            aria-valuetext={`${dayAndMonth(day)}. ${says} ${reading}`}
          >
            <span>
              {strip.map(({ name, from, length }) => (
                <i key={from} style={{ flexGrow: length, background: colourOf(name) }} />
              ))}
            </span>
            <img
              src={sitePrefix + '/ball.webp'}
              alt=""
              width="34"
              height="34"
              draggable={false}
              style={{ left: `${(100 * (now - FROM)) / (LAST - FROM)}%` }}
            />
          </div>
          <p aria-hidden="true">
            <b>{dayAndMonth(day)}</b>
            <span>{match}</span>
          </p>
        </div>
      </section>
    </>
  )
}
