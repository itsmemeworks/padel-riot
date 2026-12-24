import { Check, X } from 'lucide-react'
import { tr } from '../../language'
import { Face } from '../kit'
import { label, partners, type Name } from '../league'
import { Lead } from './Lead'
import { Roll, whole } from './chart'
import { LAST, currentRun, meetings, rateAfter, recordOf, type StatsPair } from './data'
import { dayAndMonth, pairLabel, percent, verdict } from './words'

function Who({ name, role }: { name: Name; role: 'a' | 'b' }) {
  return (
    <span className="rw-stats-who" data-role={role}>
      <Face name={name} />
      <b>{label(name)}</b>
    </span>
  )
}

/** Everything the group remembers about these two. */
export function Pair({ pair, wave }: { pair: StatsPair; wave: number }) {
  const { a, b, together } = pair
  const [A, B] = [label(a), label(b)]
  const [won, lost] = recordOf(pair)
  const met = meetings(pair)
  const run = currentRun(met)
  const [mates, outings] = partners(a, b)
  const across = recordOf({ a, b, together: false })

  let streak = tr('Not yet')
  if (run && together) streak = run.won ? tr('Won {0}', run.length) : tr('Lost {0}', run.length)
  else if (run) streak = tr('{0}, {1}', run.won ? A : B, run.length)

  return (
    <section className="rw-stats-panel rw-stats-pair-panel" aria-labelledby="rw-stats-pair-title">
      <h3 className="sr" id="rw-stats-pair-title">
        {pairLabel(pair)}
      </h3>
      <div className="rw-stats-score" aria-hidden="true">
        <Who name={a} role="a" />
        <strong>
          <Roll value={won} wave={wave} format={whole} />–
          <Roll value={lost} wave={wave} format={whole} />
        </strong>
        <Who name={b} role="b" />
      </div>
      <p className="rw-stats-verdict">{verdict(pair)}</p>
      <div className="rw-stats-moved">
        <h3>{together ? tr('Wins minus losses') : tr('How the lead’s moved')}</h3>
        {met.length ? (
          <Lead pair={pair} met={met} wave={wave} />
        ) : (
          <p className="rw-stats-none">{tr('Nothing to draw yet. Get them on court.')}</p>
        )}
      </div>
      {met.length > 0 && (
        <div className="rw-stats-last">
          <h3>{tr('Last five')}</h3>
          <ol key={a + b + together}>
            {met.slice(-5).map((m) => {
              const text = together
                ? m.won
                  ? tr('Won that one.')
                  : tr('Lost that one.')
                : tr('{0} won that one.', m.won ? A : B)
              return (
                <li key={m.match} data-role={together ? (m.won ? 'a' : undefined) : m.won ? 'a' : 'b'}>
                  <span className="sr">{`${dayAndMonth(m.day)}. ${text}`}</span>
                  {together ? (
                    m.won ? (
                      <Check size={18} strokeWidth={3} aria-hidden="true" />
                    ) : (
                      <X size={18} strokeWidth={3} aria-hidden="true" />
                    )
                  ) : (
                    <Face name={m.won ? a : b} />
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}
      <dl className="rw-stats-facts">
        <div>
          <dt>{together ? tr('Opposite sides') : tr('Same side')}</dt>
          <dd>
            {together
              ? across[0] + across[1]
                ? `${A} ${across[0]}–${across[1]}`
                : tr('Not yet')
              : outings
                ? tr('Won {0} of {1}', mates, outings)
                : tr('Not yet')}
          </dd>
        </div>
        <div>
          <dt>{tr('Current run')}</dt>
          <dd>{streak}</dd>
        </div>
        {[a, b].map((n, i) => (
          <div key={i}>
            <dt>{tr('{0} overall', label(n))}</dt>
            <dd>
              <Roll value={rateAfter(n, LAST)} wave={wave} format={percent} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
