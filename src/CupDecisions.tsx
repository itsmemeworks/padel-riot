import { Gavel, History } from 'lucide-react'
import { type Cup, type CupDecision, type Game, pretty } from './display.js'
import { useClub } from './context'
import { locale, phrase, tr } from './language'
import { PlayerLink } from './PlayerLink'

export function CupDecisions({ cup, game }: { cup: Cup; game?: string }) {
  const rows = cup.decisions?.filter((r) => !game || r.game === game).reverse()
  return rows?.length ? <Rulings rows={rows} title={tr('Cup decisions')} /> : null
}

function Rulings({ rows, title }: { rows: CupDecision[]; title: string }) {
  const { g } = useClub()
  return (
    <section className="card stack cup-decisions">
      <h2>
        <History />
        {title}
      </h2>
      {rows.map((r, i) => (
        <div key={r.game + '-' + r.at + '-' + i} className="cup-decision">
          <small>{pretty(r.day, true)}</small>
          <small>
            <time dateTime={new Date(r.at).toISOString()}>
              {new Date(r.at).toLocaleString(locale(), {
                timeZone: g.settings.timeZone,
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </time>
          </small>
          <div>
            {r.after
              ? phrase('{0} set the score to {1}.', <PlayerLink id={r.by} />, <b>{r.after}</b>)
              : phrase(
                  '{0} voided {1} on {2}.',
                  <PlayerLink id={r.by} />,
                  <b>{r.before}</b>,
                  pretty(r.day),
                )}
          </div>
          {r.after && <small>{phrase('Previously {0}', r.before)}</small>}
          {r.challenge && <small>{phrase('Suggested score · {0}', r.challenge)}</small>}
        </div>
      ))}
    </section>
  )
}

export function CupResult({ m }: { m: Game }) {
  const { admin, go, g } = useClub()
  const cup = g.cups.find((c) => c.id === m.cup)
  if (!m.score || (m.cup && !cup)) return null
  if (!cup && m.review?.ruling)
    return <Rulings rows={[m.review.ruling]} title={tr('Organiser decision')} />
  return (
    <>
      {cup && <CupDecisions cup={cup} game={m.id} />}
      {admin && (cup || m.review?.change) && (
        <button type="button" className="btn soft" onClick={() => go('match/' + m.id + '/ruling')}>
          <Gavel />
          {cup ? tr('Settle Cup score') : tr('Settle friendly score')}
        </button>
      )}
    </>
  )
}
