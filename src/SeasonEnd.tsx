import { active, names } from './display'
import { tr, phrase } from './language'
import { useClub } from './context'
import { seasons } from '../shared/cup-race'
import { CupArt } from './SeasonBoard'
import { PlayerLink } from './PlayerLink'
import { Row } from './FirstHome'
import { Stack } from './ui'

export function CupTitles() {
  const { g, now } = useClub()
  const { items, champions } = seasons(g, now)
  const waiting = active(g)
    .filter((p) => !champions.some((t) => t.id === p.id))
    .map((p) => p.id)
  const top = champions[0]
  return (
    <div className="season-flow">
      <h1 className="night-title">
        {top && champions[1]?.titles !== top.titles
          ? phrase('{0} leads on {1}.', <PlayerLink id={top.id} />, top.titles)
          : tr('Past winners')}
      </h1>
      <p className="night-lead">{tr('A shared title counts for every winner.')}</p>
      {champions.map((p) => (
        <div className="night-panel season-honours" key={p.id}>
          <PlayerLink
            size={48}
            id={p.id}
            caption={items
              .filter((s) => s.winners.includes(p.id))
              .map((s) => s.title + (s.winners.length > 1 ? ' ' + tr('(shared)') : ''))
              .join(', ')}
          />
          <span>
            {Array.from({ length: Math.min(3, p.titles) }, (_, i) => (
              <CupArt key={i} />
            ))}
            <b className="night-number">{p.titles}</b>
          </span>
        </div>
      ))}
      {!!waiting.length && (
        <div className="night-panel season-flow">
          <strong>{tr('Still waiting')}</strong>
          <Stack profiles g={g} list={waiting} limit={waiting.length} size={36} />
        </div>
      )}
      <b>{tr('Every Cup')}</b>
      <div className="night-panel">
        {items.map((s) => (
          <Row
            key={s.id}
            title={s.title}
            art={<CupArt dim={!s.winners.length} />}
            detail={
              s.winners.length
                ? names(g, s.winners)
                : s.endedEarly
                  ? tr('Nobody won this one.')
                  : tr('In play')
            }
            to={'cups/' + s.id}
          />
        ))}
      </div>
    </div>
  )
}
