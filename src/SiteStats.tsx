import { tr, phrase } from './language'
import { ChevronRight, Gauge, ChartNoAxesColumn, Flame, Users, Zap } from 'lucide-react'
import { player, name } from './display.js'
import { type Stats } from '../shared/stats.js'
import { scoreSplits } from '../shared/season.js'
import { ThursdayChat } from './ThursdayChat'
import { Replay, type EarlyReplay } from './Replay'
import { RivalryGrid, type Versus } from './Rivalries'
import { club } from './siteSamples'

export function Rivals({
  duel,
  set,
  paused,
}: {
  duel: Versus
  set: (value: Versus) => void
  paused: boolean
}) {
  return (
    <section className="rival-section" id="numbers">
      <div className="frame arrive">
        <div className="label">
          <Zap />
          {tr('Head-to-head')}
        </div>
        <div className="number-head">
          <h2>
            {tr('Who owns')} <em>{tr('who?')}</em>
          </h2>
          <p>
            {tr(
              'Pick a square to see how close “about even” is. Switch to Partners to find out who’s carrying who.',
            )}
          </p>
        </div>
        <RivalryGrid
          g={club}
          games={club.games}
          members={club.players}
          value={duel}
          select={set}
          afterComparison={({ a, b, partners }) => (
            <ThursdayChat a={player(club, a)!} b={player(club, b)!} partners={partners} />
          )}
          paused={paused}
        />
      </div>
    </section>
  )
}
function ReplayProfile({ row }: { row: Stats }) {
  const tie = scoreSplits(row).find((stat) => stat.label === 'Tie-breaks won')!
  return (
    <div className="replay-profile">
      <div>
        <span>{tr('Tie-breaks won')}</span>
        <b>{tie.total ? tie.won + ' / ' + tie.total : '–'}</b>
        <strong>{tie.rate === null ? '–' : tie.rate + '%'}</strong>
      </div>
      <div className="replay-meter" aria-hidden="true">
        <span style={{ width: (tie.rate ?? 0) + '%' }} />
      </div>
      <a className="btn compact" href={'#demo/player/' + row.id}>
        {phrase('Explore {0}’s stats', name(club, row.id))}
        <ChevronRight aria-hidden />
      </a>
    </div>
  )
}

export function Numbers({ paused, early }: { paused: boolean; early?: EarlyReplay }) {
  return (
    <section className="numbers" id="replay">
      <div className="frame">
        <div className="label">
          <ChartNoAxesColumn />
          {tr('Ranking replay')}
        </div>
        <div className="number-head">
          <h2>
            {tr('Race to')} <em>{tr('the top.')}</em>
          </h2>
          <p>
            {tr(
              'Follow a mate through 96 matches. You can almost pinpoint the week they stopped sending screenshots of the table.',
            )}
          </p>
        </div>
        <Replay
          g={club}
          games={club.games}
          members={club.players}
          auto
          paused={paused}
          focus="p0"
          early={early}
          profile={(row) => <ReplayProfile row={row} />}
        />
        <div className="stats-trail">
          {(
            [
              [ChartNoAxesColumn, tr('By month'), '#demo/stats'],
              [Users, tr('Team matchups'), '#demo/stats/teams'],
              [Gauge, tr('Who’s carrying who?'), '#demo/stats/carry'],
              [Flame, tr('Squad records'), '#demo/stats/records'],
            ] as const
          ).map(([Icon, title, href]) => (
            <a href={href} key={href}>
              <Icon aria-hidden size={19} />
              <b>{title}</b>
              <ChevronRight aria-hidden size={16} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
