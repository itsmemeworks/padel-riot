import type { CSSProperties } from 'react'
import { tr } from '../../language'
import { Face } from '../kit'
import { label, type Name } from '../league'
import { Lead } from './Lead'
import { Roll, whole } from './chart'
import { meetings, recordOf, type StatsPair } from './data'
import { colourOf, pairLabel, verdict } from './words'

function Who({ name }: { name: Name }) {
  return (
    <span className="rw-stats-who" style={{ '--colour': colourOf(name) } as CSSProperties}>
      <Face name={name} />
      <b>{label(name)}</b>
    </span>
  )
}

/** These two: one score, one line about it and how it got there. */
export function Pair({ pair, wave }: { pair: StatsPair; wave: number }) {
  const [won, lost] = recordOf(pair)
  const met = meetings(pair)
  return (
    <section className="rw-stats-panel rw-stats-pair-panel" aria-labelledby="rw-stats-pair-title">
      <h3 className="sr" id="rw-stats-pair-title">
        {pairLabel(pair)}
      </h3>
      <div className="rw-stats-score" aria-hidden="true">
        <Who name={pair.a} />
        <strong>
          <Roll value={won} wave={wave} format={whole} />–
          <Roll value={lost} wave={wave} format={whole} />
        </strong>
        <Who name={pair.b} />
      </div>
      <p className="rw-stats-verdict">{verdict(pair)}</p>
      {met.length ? (
        <Lead pair={pair} met={met} wave={wave} />
      ) : (
        <p className="rw-stats-none">{tr('Nothing to draw yet. Get them on court.')}</p>
      )}
    </section>
  )
}
