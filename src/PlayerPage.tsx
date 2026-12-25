import { StatCard } from './StatCard'
import { MemberSafety } from './Safety'
import { comparison } from '../shared/match-story.js'
import { AdminMark } from './PlayerLink'
import { locale, tr, phrase } from './language'
import { useState } from 'react'
import { Award } from 'lucide-react'
import { upcoming, startLabel, name, player, pretty, type Game } from './display.js'
import { type Stats as Line, targets } from '../shared/stats.js'
import { PlayerBreakdown } from './Season'
import { Result } from './Home'
import { IntroPhoto } from './Photo'
import { useClub } from './context'
import { Avatar, FormDots, Meter, counted } from './ui.js'
import { Trend } from './StatsCharts'
function PersonalResults({ matches }: { matches: Game[] }) {
  const [count, more] = useState(12)
  return (
    <>
      {matches
        .slice(-count)
        .reverse()
        .map((m) => (
          <Result m={m} key={m.id} />
        ))}
      {count < matches.length && (
        <button className="btn soft older-results" onClick={() => more((n) => n + 12)}>
          {phrase('Show older results · {0} left', matches.length - count)}
        </button>
      )}
    </>
  )
}
export function PlayerPage({
  id,
  entry: r,
  games,
  period,
}: {
  id: string
  entry: Line
  games: Game[]
  period: string
}) {
  const { g, now, go, admin, me, demo } = useClub()
  const person = player(g, id)
  const sample = comparison(r)
  const next = upcoming(g)
    .filter((m) => m.starts > now && m.answers[id] === true)
    .slice(0, 3)
  const goals = targets(g, id, now)
  return (
    <div className="split">
      <section className="card stack">
        <div className="player-title">
          <Avatar p={player(g, id)} size={76} />
          <div>
            <h2>
              {person?.name ?? name(g, id)}
              {person?.courtName && person.courtName !== person.name && (
                <small> · {person.courtName}</small>
              )}
              <AdminMark id={id} />
            </h2>
            <p>
              {id === g.owner
                ? tr('Organiser') + (person?.alias ? ' · ' + person.alias : '')
                : person?.alias || tr('Squad member')}
            </p>
          </div>
        </div>
        {person && <MemberSafety person={person} />}
        {person &&
          admin &&
          me !== id &&
          !demo &&
          !person.retired &&
          !person.chosePhoto &&
          !person.photo &&
          g.settings.photos && (
            <details className="starter">
              <summary>{tr('Starter photo')}</summary>
              <IntroPhoto p={person} />
            </details>
          )}
        {me === id && (
          <button className="plain" onClick={() => go('settings')}>
            {tr('Edit profile')}
          </button>
        )}
        <div className="metrics">
          {[
            [r.total, tr('Played')],
            [r.wins, tr('Won')],
            [r.losses, tr('Lost')],
            [r.rate + '%', tr('Win rate')],
          ].map(([v, k]) => (
            <div key={k}>
              <strong>{v}</strong>
              <small>{k}</small>
            </div>
          ))}
        </div>
        {sample.provisional && <small>{tr('Provisional · Fewer than 5 matches')}</small>}
        {r.total > 10 && (
          <div className="rate-duel">
            <div>
              <span>{tr('Last 10')}</span>
              <Meter value={sample.recent / 100} />
              <b>{sample.recent}%</b>
            </div>
            <div>
              <span>{counted(r.total, 'match', 'matches')}</span>
              <Meter value={r.rate / 100} />
              <b>{r.rate}%</b>
            </div>
          </div>
        )}
        <div className="side-by">
          <b>{tr('Recent form')}</b>
          <FormDots values={r.form} />
        </div>
        <div className="side-by">
          <b>{tr('Sets')}</b>
          <span>
            {r.setsFor}–{r.setsAgainst}
          </span>
        </div>
        <div className="side-by">
          <b>{tr('Games')}</b>
          <span>
            {r.gamesFor}–{r.gamesAgainst}
          </span>
        </div>
        <div className="side-by">
          <b>{tr('Best streak')}</b>
          <span>{counted(r.peak, 'win')}</span>
        </div>
        <div className="side-by">
          <b>{tr('Comebacks')}</b>
          <span>{r.comebacks}</span>
        </div>
        <div className="side-by">
          <b>{tr('Hours booked')}</b>
          <span>{(Math.round(r.minutes / 6) / 10).toLocaleString(locale())}</span>
        </div>
        <button className="btn soft" onClick={() => go('achievements/' + id)}>
          <Award />
          {phrase('{0} / {1} badges', goals.filter((t) => t.earned).length, goals.length)}
        </button>
        <StatCard
          ids={[id]}
          subject={tr('Player stats')}
          figure={tr('{0}% win rate', r.rate)}
          detail={
            counted(r.total, 'match', 'matches') + ' · ' + tr('Best {0}W · Worst {1}L', r.peak, r.worst)
          }
          text={tr(
            '{0}\n{1} · {2} from {3}\n{4}% win rate · Best streak of {5}',
            g.name,
            name(g, id),
            counted(r.wins, 'win'),
            counted(r.total, 'match', 'matches'),
            r.rate,
            counted(r.peak, 'win'),
          )}
        />
        {r.total > 1 && (
          <div className="profile-trend">
            <h2>{tr('Win rate')}</h2>
            <Trend key={id} entry={r} profile />
          </div>
        )}
      </section>
      <section className="card">
        {!!next.length && (
          <div className="profile-upcoming">
            <h2>{tr('Next match')}</h2>
            {next.map((m) => (
              <button className="touch" key={m.id} onClick={() => go('match/' + m.id)}>
                <div>
                  <b>
                    {pretty(m.day)} · {startLabel(m)}
                  </b>
                  <small>{m.venue}</small>
                </div>
                <span className="flag">
                  {m.slots.includes(id)
                    ? tr('Playing')
                    : m.waiting.includes(id)
                      ? tr('Reserve {0}', m.waiting.indexOf(id) + 1)
                      : tr('Available')}
                </span>
              </button>
            ))}
          </div>
        )}
        {games.length > 0 && <PlayerBreakdown games={games} who={id} period={period} />}
        <h2>{tr('Results')}</h2>
        {r.total ? (
          <PersonalResults key={id + '-' + r.total} matches={r.played} />
        ) : (
          <p>{tr('No matches in this period.')}</p>
        )}
      </section>
    </div>
  )
}
