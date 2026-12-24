import { tr } from '../../language'
import { Face } from '../kit'
import { RECORD, label, rate, type Name } from '../league'
import { ORDER, type StatsPair } from './data'
import { percent } from './words'

/** Tap anyone to see them with whoever gives them the most trouble. */
export function Table({ pair: { a, b }, pick }: { pair: StatsPair; pick: (n: Name) => void }) {
  return (
    <section className="rw-stats-panel rw-stats-table-panel" aria-labelledby="rw-stats-table-title">
      <h3 id="rw-stats-table-title">{tr('The table')}</h3>
      <ol>
        {ORDER.map((n, i) => (
          <li key={n}>
            <button
              type="button"
              aria-pressed={n === a || n === b}
              data-role={n === a ? 'a' : n === b ? 'b' : undefined}
              onClick={() => pick(n)}
            >
              <em>{i + 1}</em>
              <Face name={n} />
              <span>
                {label(n)}
                <small>{tr('{0} of {1}', ...RECORD[n])}</small>
              </span>
              <b>{percent(rate(RECORD[n]))}</b>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
