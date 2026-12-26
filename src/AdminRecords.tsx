import { useState } from 'react'
import { ChevronDown, ChevronUp, Download, History } from 'lucide-react'
import { locale, tr } from './language'
import { useClub } from './context'
import { name, player, pretty } from './display'
import { PlayerLink } from './PlayerLink'
import { SettingsBlock, SettingsFoot, SettingTitle } from './SettingList'
import { exportCSV } from '../shared/csv'
import { movePlace, yearInMatches } from '../shared/run-club'
import { download } from './ui'
import { cloud } from './edition'
export function RestOrder() {
  const { g, busy, status, move } = useClub()
  const [order, arrange] = useState(g.order)
  const [message, say] = useState('')
  const dirty = order.join() !== g.order.join()
  const shift = (from: number, to: number) => {
    const next = movePlace(order, from, to)
    if (order !== next) {
      arrange(next)
      say(tr('{0} is now {1} of {2}.', name(g, order[from]), to + 1, order.length))
    }
  }
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Who rests first?')}>
        {tr(
          'Only for ties. Once people have played, real turns decide it and this list stays out of the way.',
        )}
      </SettingTitle>
      <div className="settings-box admin-queue">
        {order.map((id, i) => (
          <div key={id} className="rest-entry">
            <span>{i + 1}</span>
            <PlayerLink id={id} size={38} faceOnly />
            <div>
              <b>
                <PlayerLink id={id} />
              </b>
              {i === 0 && <small>{tr('Rests first if it’s level')}</small>}
            </div>
            <button
              type="button"
              disabled={busy || !i}
              aria-label={tr('Move {0} up', player(g, id)?.name ?? name(g, id))}
              className="icon-btn"
              onClick={() => shift(i, i - 1)}
            >
              <ChevronUp />
            </button>
            <button
              type="button"
              disabled={busy || i === order.length - 1}
              aria-label={tr('Move {0} down', player(g, id)?.name ?? name(g, id))}
              className="icon-btn"
              onClick={() => shift(i, i + 1)}
            >
              <ChevronDown />
            </button>
          </div>
        ))}
      </div>
      <div className="sr-only" role="status">
        {message}
      </div>
      <p>{tr('Changing this never changes a draw that’s been made, or a result.')}</p>
      <SettingsFoot>
        <button
          className="btn primary"
          disabled={busy || !dirty || status === 'offline'}
          onClick={() => move({ type: 'order', order }, tr('Starting order saved'))}
        >
          {tr('Save the order')}
        </button>
        {dirty && (
          <button
            className="btn soft"
            disabled={busy}
            onClick={() => {
              arrange(g.order)
              say('')
            }}
          >
            {tr('Put it back')}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}
export function MatchArchive() {
  const { games, g, go } = useClub()
  const years = [...new Set(games.map((m) => m.day.slice(0, 4)))].sort().reverse()
  const [chosen, show] = useState(years[0])
  const year = years.includes(chosen) ? chosen : years[0]
  const months = yearInMatches(games, year)
  const top = Math.max(1, ...months)
  const format = (i: number, style: 'long' | 'narrow') =>
    new Date(2020, i, 15).toLocaleString(locale(), { month: style })
  return (
    <section className="setting-series">
      <SettingTitle
        label={
          !games.length
            ? tr('Nothing on the board yet.')
            : games.length === 1
              ? tr('One match and counting.')
              : tr('{0} matches and counting.', games.length.toLocaleString(locale()))
        }
      >
        {games.length
          ? tr('Every agreed result since {0}.', pretty(games.at(-1)!.day))
          : tr('Played before you found us? Bring the old results in and the table starts full.')}
      </SettingTitle>
      {year && (
        <section className="archive-year settings-box">
          <header>
            <h2>{tr('Matches')}</h2>
            <select aria-label={tr('Year')} value={year} onChange={(e) => show(e.target.value)}>
              {years.map((id) => (
                <option key={id}>{id}</option>
              ))}
            </select>
          </header>
          <ol>
            {months.map((value, i) => (
              <li
                key={i}
                aria-label={format(i, 'long') + ' · ' + value}
                title={format(i, 'long') + ' · ' + value}
              >
                <div>
                  <i style={{ height: (value / top) * 100 + '%' }} />
                </div>
                <b>{format(i, 'narrow')}</b>
              </li>
            ))}
          </ol>
        </section>
      )}
      <SettingsBlock
        group={{
          items: [
            {
              key: 'import',
              Icon: History,
              label: tr('Add old results'),
              note: tr('One at a time, or a whole spreadsheet'),
              to: 'history',
            },
            {
              key: 'export',
              Icon: Download,
              label: tr('Save them as a spreadsheet'),
              note: !games.length
                ? tr('There’s nothing to save yet')
                : cloud
                  ? tr('Results only. It isn’t a backup.')
                  : tr('Results only. It isn’t a backup and doesn’t free up any space.'),
              tap: games.length
                ? () => download(exportCSV(g, games), 'confirmed-results.csv', 'text/csv')
                : undefined,
            },
          ],
        }}
      />
      <SettingsFoot>
        {games.length ? (
          <button className="btn primary" onClick={() => go('matches/results')}>
            {tr('See every result')}
          </button>
        ) : (
          <button className="btn primary" onClick={() => go('history')}>
            {tr('Add old results')}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}
