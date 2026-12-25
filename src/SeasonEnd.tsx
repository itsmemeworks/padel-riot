import type { Cup } from './display'
import { active, name, names } from './display'
import { tr, phrase } from './language'
import { useClub } from './context'
import { seasons, type Honour } from '../shared/cup-race'
import type { SeasonDesk } from '../shared/cup-desk'
import { CupArt, SeasonCap, SeasonBoard } from './SeasonBoard'
import { PlayerLink } from './PlayerLink'
import { StatCard } from './StatCard'
import { Ceremony } from './CupStory'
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
export function CupShare({ c, desk }: { c: Cup; desk: SeasonDesk }) {
  const { g } = useClub()
  const { rows, played, total } = desk
  return (
    <div className="season-flow">
      <h1 className="night-title">{tr('Share Cup table')}</h1>
      <SeasonBoard desk={desk} title={tr('{0} of {1} played', played, total)} />
      <StatCard
        key={c.id}
        action={tr('Share Cup table')}
        text={tr(
          '{0} · {1}\n{2} / {3} matches\n{4}',
          g.name,
          c.title,
          played,
          total,
          rows.map((r) => tr('{0}. {1} · {2} pts', r.place ?? '–', name(g, r.id), r.points)).join('\n'),
        )}
        subject={(c.format === 'mini' ? tr('Mini Cup') : tr('Full Cup')) + ' · ' + tr('Standings')}
        ids={rows.map((r) => r.id)}
        scores={rows.map((r) => tr('{0} pts', r.points))}
        places={rows.map((r) => r.place ?? 0)}
        figure=""
        detail={tr('{0} of {1} matches', played, total)}
      />
    </div>
  )
}
export function CupFinish({ c, awards }: { c: Cup; desk: SeasonDesk; awards: Honour[]; panel: string }) {
  return (
    <div className="season-page">
      <SeasonCap title={c.title} home={'cups/' + c.id} />
      <Ceremony awards={awards} season={c.title} />
    </div>
  )
}
