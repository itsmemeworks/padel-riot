import { quantity } from './quantities'
import { rankPlot, rankColors, tapSize } from './design'
import { useId, useMemo, type CSSProperties } from 'react'
import { tr } from './language'
import type { RankRow } from '../shared/stats'
import type { Player } from '../shared/model'
import { Avatar } from './ui'

const colors = rankColors
type Props = {
  members: Player[]
  frames: RankRow[][]
  index: number
  selected: RankRow
  onSelect: (id: string) => void
  onSeek: (match: number) => void
}
const y = (rank: number) => (rank - 0.5) * tapSize

// One compact path per player. Long spells in the same position are one
// straight segment. A single clip reveals the lines as the replay advances.
function paths(members: Player[], frames: RankRow[][]) {
  const rows = new Map(members.map((p) => [p.id, [] as number[]]))
  // Joint places share a number, but every player needs their own lane and tap target.
  for (const frame of frames) {
    frame.forEach((p, lane) => rows.get(p.id)!.push(p.rank ? lane + 1 : 0))
  }
  const step = 400 / Math.max(1, frames.length - 1)
  return members.map((p, index) => {
    let d = '',
      last = 0
    const line = rows.get(p.id)!
    for (let k = 0; k < line.length; k++) {
      const place = line[k]
      if (!place || place === last) continue
      const x = +(k * step).toFixed(2)
      if (!last) d += 'M' + x + ' ' + y(place)
      else {
        const left = +((k - 1) * step).toFixed(2),
          middle = +((k - 0.5) * step).toFixed(2)
        d +=
          'H' +
          left +
          'C' +
          middle +
          ' ' +
          y(last) +
          ' ' +
          middle +
          ' ' +
          y(place) +
          ' ' +
          x +
          ' ' +
          y(place)
      }
      last = place
    }
    return { id: p.id, p, d: d ? d + 'H400' : '', color: colors[index % colors.length] }
  })
}

export function RankPlot({ members, frames, index, selected, onSelect, onSeek }: Props) {
  const tracks = useMemo(() => paths(members, frames), [members, frames])
  const clip = useId().replaceAll(':', '')
  const height = members.length * tapSize,
    x = (400 * (index - 1)) / Math.max(frames.length - 1, 1)
  const frame = frames[index - 1]
  const order = new Map(frame.map((p, lane) => [p.id, { rank: p.rank, lane }]))
  const status = tr('Match {0} of {1}', index, frames.length)
  return (
    <div className="rank-trails">
      <div className="rank-field" style={{ height }}>
        <div className="rank-scale" aria-hidden="true">
          {frame.map((p) => (
            <span key={p.id}>{p.rank || '–'}</span>
          ))}
        </div>
        <svg aria-hidden="true" viewBox={'0 0 400 ' + height} preserveAspectRatio="none">
          <defs>
            <clipPath id={clip}>
              <rect width={x + 0.5} height={height} />
            </clipPath>
          </defs>
          {members.map((p, j) => (
            <path
              d={'M0 ' + y(j + 1) + 'H400'}
              key={p.id}
              stroke={rankPlot.line}
              strokeDasharray="4 5"
            />
          ))}
          <g clipPath={'url(#' + clip + ')'} fill="none">
            {tracks
              .slice()
              .sort((a, b) => Number(a.id === selected.id) - Number(b.id === selected.id))
              .map(({ id, d, color }) => {
                const hot = id === selected.id
                return (
                  d && (
                    <path
                      key={id}
                      d={d}
                      stroke={hot ? 'var(--lime)' : color}
                      strokeWidth={hot ? 3.6 : 1.8}
                      opacity={hot ? 1 : 0.72}
                      vectorEffect="non-scaling-stroke"
                    />
                  )
                )
              })}
          </g>
          <path d={'M' + x + ' 0V' + height} stroke={rankPlot.marker} strokeDasharray="3 3" />
          {tracks.map(({ id, color }) => {
            const { rank, lane } = order.get(id)!
            return (
              rank > 0 && (
                <circle
                  key={id}
                  cx={x}
                  cy={y(lane + 1)}
                  r={id === selected.id ? 5.5 : 4}
                  fill={id === selected.id ? 'var(--lime)' : color}
                  stroke={rankPlot.ring}
                  strokeWidth="1.4"
                />
              )
            )
          })}
        </svg>
        <div className="rank-faces">
          {tracks.map(({ id, p, color }) => {
            const { rank, lane } = order.get(id)!
            return (
              rank > 0 && (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected.id === id}
                  onClick={() => onSelect(p.id)}
                  aria-label={(p.courtName ?? p.name) + ' · #' + rank}
                  style={{ '--pos': lane, '--player': color } as CSSProperties}
                >
                  <Avatar p={p} size={27} decorative />
                </button>
              )
            )
          })}
        </div>
      </div>
      <div className="rank-scrub">
        <input
          type="range"
          min={1}
          max={frames.length}
          value={index}
          aria-label={tr('Ranking history')}
          aria-valuetext={
            status +
            ' · ' +
            (selected.rank
              ? '#' + selected.rank
              : selected.total
                ? quantity('{0} played', selected.total)
                : tr('before first match'))
          }
          onPointerDown={() => onSeek(index)}
          onChange={(e) => onSeek(Number(e.target.value))}
        />
        <span>{status}</span>
      </div>
      {selected.rank ? (
        <div className="spot-numbers rank-readout">
          <div>
            <b>#{selected.best}</b>
            {tr('Best rank')}
          </div>
          <div>
            <b>{selected.leads}</b>
            {tr('Matches at #1')}
          </div>
          <div>
            <b>{selected.held}</b>
            {tr('In a row at #{0}', selected.rank)}
          </div>
        </div>
      ) : (
        <span className="rank-debut">
          {selected.total
            ? tr('A place means nothing until you’ve played five.')
            : tr('before first match')}
        </span>
      )}
      <small>{tr('Each squad match counts, even when you sit out.')}</small>
    </div>
  )
}
