import { frequencies } from '../shared/season.js'
import { AdminMark } from './PlayerLink'
import { tr, phrase } from './language'
import { Activity, ChartNoAxesColumn, Medal } from 'lucide-react'
import { name, player, type Game } from './display.js'
import { type Stats as Line } from '../shared/stats.js'
import { MatchRecords } from './Season'
import { useClub } from './context'
import { Avatar, Stack, Meter, counted } from './ui.js'

export function Records({ rows, games }: { rows: Line[]; games: Game[] }) {
  const { g, go } = useClub()
  const keys = [
    'peak',
    'streak',
    'worst',
    'comebacks',
    'deciders',
    'clean',
    'tiebreaks',
    'bagels',
    'minutes',
  ] as const
  const titles = [
    tr('Longest winning run'),
    tr('Current winning run'),
    tr('Longest losing run'),
    tr('Comeback wins'),
    tr('Deciding sets won'),
    tr('Straight-set wins'),
    tr('Tie-breaks won'),
    tr('6–0 sets won'),
    tr('Minutes booked'),
  ]
  const all = frequencies(games),
    total = all.reduce((s, r) => s + r[1], 0)
  return (
    <div className="dashboard">
      <section className="card">
        <h2>
          <Medal />
          {tr('Squad records')}
        </h2>
        {keys.map((key, i) => {
          const best = Math.max(0, ...rows.map((r) => r[key]))
          const who = rows.filter((r) => r[key] === best).map((r) => r.id)
          return (
            <div key={key} className="record-line">
              <b>{titles[i]}</b>
              {best > 0 && <Stack profiles g={g} list={who} size={27} limit={4} />}
              <strong>{best}</strong>
            </div>
          )
        })}
      </section>
      <section className="card">
        <h2>
          <Activity />
          {tr('Streaks')}
        </h2>
        {rows
          .slice()
          .sort((a, b) => Math.abs(b.streak) - Math.abs(a.streak))
          .map((s) => (
            <button key={s.id} className="person-row touch" onClick={() => go('player/' + s.id)}>
              <Avatar p={player(g, s.id)} />
              <b>
                {name(g, s.id)}
                <AdminMark id={s.id} />
                <small>
                  {phrase('Best {0}W · Worst {1}L', s.peak, s.worst)} ·{' '}
                  {counted(s.total, 'match', 'matches')}
                </small>
              </b>
              <span className={'flag ' + (s.streak < 0 ? 'warn' : s.streak > 0 ? 'winning' : 'sub')}>
                {s.streak === 0
                  ? tr('Even')
                  : s.streak > 0
                    ? counted(s.streak, 'win')
                    : counted(-s.streak, 'loss', 'losses')}
              </span>
            </button>
          ))}
      </section>
      <section className="card span-all">
        <h2>
          <ChartNoAxesColumn />
          {tr('Set scores')}
        </h2>
        <small className="help">
          {phrase('{0}, excluding match tie-breaks.', counted(total, 'set'))}
        </small>
        {all.map(([label, n]) => (
          <div className="record-line" key={label}>
            <b>{label}</b>
            <Meter value={n / all[0][1]} />
            <strong>{n}</strong>
            <small>{Math.round((n / total) * 100)}%</small>
          </div>
        ))}
      </section>
      <MatchRecords games={games} />
    </div>
  )
}
