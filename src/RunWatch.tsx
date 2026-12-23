import { Flame, Target, CheckCircle2, CircleMinus } from 'lucide-react'
import { runBook } from '../shared/runs'
import { useClub } from './context'
import { active, confirmed, type Game } from './display'
import { tr } from './language'
import { FormDots, Stack } from './ui'
import { PlayerNames } from './PlayerLink'

export function RunWatch({ match }: { match?: Game }) {
  const { g, go, games, now } = useClub()
  const book = runBook(
    games,
    match ? [match] : [],
    active(g).map((p) => p.id),
  )
  const rows = match ? book.byGame.get(match.id) : book.home
  const final = match && confirmed(match, now)
  if (!rows?.length) return null
  return (
    <section className="card run-watch">
      <div className="card-head">
        <h2>
          <Flame />
          {match ? (final ? tr('How it ended') : tr('What’s at stake')) : tr('Form watch')}
        </h2>
        <button type="button" className="plain" onClick={() => go('stats/records')}>
          {tr('Records')}
        </button>
      </div>
      {rows.map((row) => (
        <div key={row.ids.join('|')} className="run-rider">
          <div className="rider-title">
            <Stack profiles g={g} list={row.ids} size={31} />
            <b>
              <PlayerNames ids={row.ids} />
            </b>
            {!!row.run && (
              <span className={row.run > 0 ? 'rise' : 'drop'}>
                {Math.abs(row.run)}
                {tr(row.run > 0 ? 'W' : 'L')}
              </span>
            )}
          </div>
          <div className="run-caption">
            {row.label && (!row.goal || row.goal.hit !== undefined || Math.abs(row.run) >= 2) ? (
              <small>{tr(row.label, row.n)}</small>
            ) : null}
            {!!row.form.length && <FormDots values={row.form} />}
          </div>
          {row.goal && (
            <div
              className="pair-goal"
              data-status={row.goal.hit == null ? 'open' : row.goal.hit ? 'hit' : 'miss'}
            >
              {row.goal.hit == null ? (
                <Target size={16} />
              ) : row.goal.hit ? (
                <CheckCircle2 size={16} />
              ) : (
                <CircleMinus size={16} />
              )}
              <span>
                <b>
                  {row.goal.hit == null
                    ? tr('Target')
                    : row.goal.hit
                      ? tr('Target hit')
                      : tr('Target missed')}
                </b>{' '}
                · {tr(row.goal.label, row.goal.n, row.goal.other)}
              </span>
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
