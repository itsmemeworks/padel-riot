import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { tr } from '../../language'
import { Choice, Face, useWorld } from '../kit'
import { label, type Name } from '../league'
import { ORDER, heat, recordOf, step, type Spot, type StatsPair } from './data'
import { colourOf, pairLabel } from './words'

const HEATS = [0, 1, 2, 3, 4] as const
const key = ([row, column]: Spot) => row + ',' + column

/** Everyone against everyone. Rows are the player, columns are the other one. */
export function Grid({
  pair,
  wave,
  pick,
  pickRow,
  pickColumn,
  setTogether,
}: {
  pair: StatsPair
  /** Goes up when every cell should land again. */
  wave: number
  pick: (a: Name, b: Name) => void
  pickRow: (n: Name) => void
  pickColumn: (n: Name) => void
  setTogether: (together: boolean) => void
}) {
  const { still } = useWorld()
  const table = useRef<HTMLTableElement>(null)
  const { a, b, together } = pair
  const row = ORDER.indexOf(a)
  const column = ORDER.indexOf(b)

  // The whole grid lands in a wave from the top corner.
  useEffect(() => {
    if (!wave || still || !table.current) return
    const falling = [...table.current.querySelectorAll<HTMLElement>('.rw-stats-cell')].map((cell) =>
      cell.animate(
        [
          { transform: 'scale(0.55)', opacity: 0 },
          { transform: 'scale(1.06)', opacity: 1, offset: 0.7 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 300, delay: Number(cell.dataset.wait) * 16, fill: 'backwards', easing: 'ease-out' },
      ),
    )
    return () => falling.forEach((f) => f.cancel())
  }, [wave, still])

  // Both sides of the same argument nod when a pair is picked.
  const first = useRef(true)
  useEffect(() => {
    if (first.current || still) {
      first.current = false
      return
    }
    const nods = [
      [row, column],
      [column, row],
    ].map((spot, i) =>
      table.current
        ?.querySelector(`[data-spot="${key(spot as Spot)}"]`)
        ?.animate([{ transform: 'none' }, { transform: 'scale(1.16)' }, { transform: 'none' }], {
          duration: 320,
          delay: i * 60,
          easing: 'ease-out',
        }),
    )
    return () => nods.forEach((n) => n?.cancel())
  }, [row, column, still])

  const move = (e: KeyboardEvent) => {
    const from = (e.target as HTMLElement).closest<HTMLElement>('[data-spot]')?.dataset.spot
    if (!from || e.altKey || e.ctrlKey || e.metaKey) return
    const next = step(from.split(',').map(Number) as Spot, e.key)
    if (!next) return
    e.preventDefault()
    // Moving to a cell opens it. Names wait for Enter.
    if (next[0] >= 0 && next[1] >= 0) pick(ORDER[next[0]], ORDER[next[1]])
    table.current?.querySelector<HTMLElement>(`[data-spot="${key(next)}"]`)?.focus()
  }

  return (
    <section className="rw-stats-panel rw-stats-grid-panel" aria-labelledby="rw-stats-grid-title">
      <header>
        <h3 id="rw-stats-grid-title">{together ? tr('Who works together') : tr('Who’s beaten who')}</h3>
        <Choice
          name={tr('Show')}
          value={together ? 'together' : 'against'}
          set={(next) => setTogether(next === 'together')}
          items={[
            ['against', tr('Against')],
            ['together', tr('Together')],
          ]}
        />
      </header>
      <div className="rw-stats-grid" style={{ '--row': row, '--column': column } as CSSProperties}>
        {/* The layout is a CSS grid, so the table's roles are spelled out. */}
        <table
          role="grid"
          ref={table}
          onKeyDown={move}
          aria-label={tr('Every pair. Rows are the player, columns are the other one.')}
        >
          <thead role="rowgroup">
            <tr role="row">
              <td role="gridcell" />
              {ORDER.map((n, i) => (
                <th role="columnheader" scope="col" key={n}>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-spot={key([-1, i])}
                    data-on={n === b || undefined}
                    style={{ '--colour': colourOf(n) } as CSSProperties}
                    onClick={() => pickColumn(n)}
                  >
                    <Face name={n} />
                    <span>{label(n)}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {ORDER.map((r, i) => (
              <tr role="row" key={r}>
                <th role="rowheader" scope="row">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-spot={key([i, -1])}
                    data-on={r === a || undefined}
                    style={{ '--colour': colourOf(r) } as CSSProperties}
                    onClick={() => pickRow(r)}
                  >
                    <Face name={r} />
                    <span className="sr">{label(r)}</span>
                  </button>
                </th>
                {ORDER.map((c, j) => {
                  if (r === c) return <td role="gridcell" key={c} />
                  const cell = { a: r, b: c, together }
                  const [won, lost] = recordOf(cell)
                  const on = r === a && c === b
                  return (
                    <td role="gridcell" aria-selected={on} key={c}>
                      <button
                        type="button"
                        className="rw-stats-cell"
                        data-heat={heat([won, lost])}
                        data-spot={key([i, j])}
                        data-wait={i + j}
                        tabIndex={on ? 0 : -1}
                        aria-label={pairLabel(cell)}
                        onClick={() => pick(r, c)}
                      >
                        {`${won}–${lost}`}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <i className="rw-stats-ring" aria-hidden="true" />
      </div>
      <p className="rw-stats-key" aria-hidden="true">
        <span>{tr('Losing')}</span>
        {HEATS.map((h) => (
          <i key={h} data-heat={h} />
        ))}
        <span>{tr('Winning')}</span>
      </p>
    </section>
  )
}
