import { Flame } from 'lucide-react'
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
            <small>{tr(row.label, row.n)}</small>
            {!!row.form.length && <FormDots values={row.form} />}
          </div>
        </div>
      ))}
    </section>
  )
}
