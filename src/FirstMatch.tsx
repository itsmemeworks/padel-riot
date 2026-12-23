import { CalendarDays, Grid3X3, Plus, Users } from 'lucide-react'
import { active, type Game } from '../shared/model.js'
import { heatColors } from './design'
import { tr, phrase } from './language'
import { useClub } from './context'
import { Stack } from './ui'
import { PlayerLink } from './PlayerLink'
import { pretty, startLabel } from './display'

// These are example percentages, never attributed to anyone on the squad.
const rates = [
  [null, 75, 40, 50],
  [25, null, 60, 80],
  [60, 40, null, 30],
  [50, 20, 70, null],
]
const letters = ['A', 'B', 'C', 'D']
export function RivalrySample() {
  return (
    <section className="card rivalry-sample">
      <div className="card-head">
        <h2>
          <Grid3X3 />
          {tr('Head-to-head')}
        </h2>
        <span className="flag">{tr('Sample')}</span>
      </div>
      <p>{tr('Yours starts after one match.')}</p>
      <div className="sample-grid" aria-hidden="true">
        <span>↗</span>
        {letters.map((l) => (
          <b key={l}>{l}</b>
        ))}
        {rates.map((row, index) => (
          <div key={index}>
            <b>{letters[index]}</b>
            {row.map((value, i) =>
              value === null ? (
                <span key={i}>·</span>
              ) : (
                <strong
                  key={i}
                  style={{
                    backgroundColor:
                      heatColors[
                        value < 25
                          ? 0
                          : value < 40
                            ? 1
                            : value < 50
                              ? 2
                              : value === 50
                                ? 3
                                : value < 60
                                  ? 4
                                  : value < 75
                                    ? 5
                                    : 6
                      ],
                  }}
                >
                  {value}%
                </strong>
              ),
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export function FirstMatch({ match, matches = false }: { match?: Game; matches?: boolean }) {
  const { g, go, admin } = useClub()
  const players = active(g)
  const need = 4 - players.length
  const looking = !match && need > 0
  return (
    <div className="dashboard first-match">
      <section className="hero-card first-court">
        <span className="label">
          <CalendarDays />
          {tr('Your first match')}
        </span>
        <h2>
          {match ? pretty(match.day, true) : looking ? tr('Get four on court.') : tr('Get a date in.')}
        </h2>
        <div className="first-faces">
          <Stack profiles g={g} list={players.map((p) => p.id)} size={42} limit={5} />
          {looking &&
            Array.from({ length: need }, (_, i) => (
              <span aria-hidden="true" key={i}>
                <Plus size={16} />
              </span>
            ))}
        </div>
        {match ? (
          <p>{[startLabel(match), match.venue].filter(Boolean).join(' · ')}</p>
        ) : looking ? (
          !admin && <p>{phrase('{0} can invite the rest.', <PlayerLink id={g.owner} />)}</p>
        ) : (
          <p>{tr('Paste a booking or add the details yourself.')}</p>
        )}
        <div className="button-row">
          {match ? (
            <button className="btn primary" onClick={() => go('match/' + match.id)}>
              {tr('View match')}
            </button>
          ) : (
            <>
              {looking ? (
                <button className="btn primary" onClick={() => go(admin ? 'invite' : 'squad')}>
                  <Users />
                  {admin
                    ? need === 1
                      ? tr('Invite one more')
                      : tr('Invite {0} more', need)
                    : tr('Go to squad')}
                </button>
              ) : (
                <button className="btn primary" onClick={() => go('book')}>
                  <Plus />
                  {tr('Add match')}
                </button>
              )}
              <button className="btn ghost" onClick={() => go(matches ? 'find' : 'ask')}>
                {matches ? tr('Find a game') : tr('Ask who’s free')}
              </button>
            </>
          )}
        </div>
      </section>
      <RivalrySample />
      {matches && (admin || g.settings.history) && (
        <button className="plain" onClick={() => go('history')}>
          {tr('Add past results')}
        </button>
      )}
    </div>
  )
}
