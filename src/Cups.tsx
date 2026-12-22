import { tr, phrase } from './language'
import { GoldCup } from './Prizes'
import { useState } from 'react'
import { Medal, Play, Plus, Trophy } from 'lucide-react'
import { active, confirmed, name, names, pretty, startLabel } from './display.js'
import { cupGames, cupLength, cupQuota, currentCup } from '../shared/rotation.js'
import { cupRows, podium } from '../shared/stats.js'
import { Page } from './Club'
import { Table, Result } from './Home'
import { useClub } from './context'
import { Burst, Meter, Select, Share, Stack, Tabs } from './ui.js'

export function CupForm() {
  const { g, move, busy, go } = useClub()
  const [mode, format] = useState<'mini' | 'full'>('mini'),
    [title, set] = useState('')
  const n = active(g).length
  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault()
        const r = await move(
          { type: 'cup', format: mode, title: title.trim() || tr('Season {0}', g.cups.length + 1) },
          tr('Season started'),
        )
        if (r) go('cups')
      }}
    >
      <h2>
        <Trophy />
        {tr('Start a season')}
      </h2>
      <label>
        {tr('Cup name')}
        <input
          value={title}
          maxLength={42}
          placeholder={tr('Season {0}', g.cups.length + 1)}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <Tabs
        label={tr('Cup format')}
        value={mode}
        options={[
          ['mini', tr('Mini Cup')],
          ['full', tr('Full Cup')],
        ]}
        onChange={format}
      />
      <div className="metrics">
        <div>
          <strong>{n}</strong>
          <small>{tr('Players')}</small>
        </div>
        <div>
          <strong>{n * (mode === 'full' ? 3 : 1)}</strong>
          <small>{tr('Matches')}</small>
        </div>
        <div>
          <strong>{mode === 'mini' ? 4 : 12}</strong>
          <small>{tr('Games each')}</small>
        </div>
      </div>
      <div className="flex">
        <Stack profiles g={g} list={active(g).map((p) => p.id)} />
      </div>
      <p>
        {tr(
          'All current players enter. New members can play friendlies and join the next season. Only future line-ups can reserve Cup places.',
        )}
      </p>
      {n < 4 && <div className="hint">{tr('Invite at least four players to start.')}</div>}
      <button className="btn primary" disabled={n < 4 || busy}>
        <Play />
        {phrase('Start {0} Cup', mode === 'mini' ? tr('Mini') : tr('Full'))}
      </button>
    </form>
  )
}
export function Cups({ id }: { id?: string }) {
  const { g, now, demo, admin, go, move } = useClub()
  const activeCup = currentCup(g, now)
  const c = g.cups.find((c) => c.id === id) || activeCup || g.cups[0]
  const games = c ? cupGames(g, c).sort((a, b) => a.starts - b.starts) : []
  const complete = games.filter((m) => confirmed(m, now)).length
  const total = c ? cupLength(c) : 0
  const rows = c ? cupRows(g, c, now) : []
  const top = podium(rows).map((r) => r.id)
  const end = c && complete === total
  const ask = () =>
    confirm(
      tr('End this season early? No champion will be crowned. Unplayed fixtures become friendlies.'),
    )
  return (
    <Page
      title={tr('The Cup')}
      back={false}
      action={
        g.cups.length > 1 ? (
          <Select
            label={tr('Season')}
            value={c.id}
            options={g.cups.map((s) => [s.id, s.title])}
            onChange={(n) => go('cups/' + n)}
          />
        ) : undefined
      }
    >
      {c ? (
        <div className="split cup-page">
          <div className="stack">
            <section className="cup-banner">
              <div className="label">
                <Trophy />
                {c.format === 'mini' ? tr('Mini Cup') : tr('Full Cup')} ·{' '}
                {end ? tr('Complete') : c.endedEarly ? tr('Closed') : tr('In play')}
              </div>
              <h2>{c.title}</h2>
              {end && (
                <>
                  <GoldCup />
                  <Burst />
                  <div className="champ">
                    <Stack profiles g={g} list={top} size={44} />
                    <b>
                      {phrase(
                        top.length === 1 ? '{0} wins the Cup!' : '{0} share the Cup!',
                        names(g, top, ', '),
                      )}
                    </b>
                  </div>
                </>
              )}
              <div className="side-by">
                <b>{phrase('{0} of {1} matches', complete, total)}</b>
                <span>{phrase('{0} each', cupQuota(c))}</span>
              </div>
              <Meter value={complete / total} />
            </section>
            <section className="card">
              <div className="card-head">
                <h2>
                  <Medal />
                  {tr('Standings')}
                </h2>
                <Share
                  credit
                  text={tr(
                    '{0} · {1}\n{2} / {3} matches\n{4}',
                    g.name,
                    c.title,
                    complete,
                    total,
                    rows
                      .map((r, i) => tr('{0}. {1} · {2} pts', i + 1, name(g, r.id), r.points))
                      .join('\n'),
                  )}
                />
              </div>
              <Table rows={rows} points compact />
              <small className="help">
                {tr(
                  'Win 3 pts · Draw 1 pt. Ties use set difference, then game difference. Still level? Share the title.',
                )}
              </small>
            </section>
            {activeCup === c && admin && (
              <button
                className="plain danger"
                onClick={() => {
                  if (ask()) void move({ type: 'closeCup', cup: c.id }, tr('Season closed'))
                }}
              >
                {tr('End season early')}
              </button>
            )}
          </div>
          <aside className="stack">
            {demo && activeCup === c && (
              <section className="card stack">
                <div className="label">{tr('Demo controls')}</div>
                <h2>{tr('Race to the trophy')}</h2>
                <p>
                  {tr(
                    'Play a sample round or simulate every remaining match. Simulated results count in demo stats.',
                  )}
                </p>
                <div className="button-row">
                  <button className="btn primary" onClick={() => demo('round')}>
                    <Play />
                    {tr('Play one round')}
                  </button>
                  <button className="btn soft" onClick={() => demo('cup')}>
                    {tr('Finish season')}
                  </button>
                </div>
              </section>
            )}
            {admin && !activeCup && <CupForm />}
            <section className="card">
              <div className="card-head">
                <h2>{tr('Fixtures')}</h2>
                {activeCup === c && (
                  <button className="plain" onClick={() => go('book')}>
                    <Plus />
                    {tr('Book')}
                  </button>
                )}
              </div>
              {!games.length && (
                <p>{tr('The first eligible four locked after launch will play the opening fixture.')}</p>
              )}
              {games.map((m) =>
                m.score ? (
                  <Result key={m.id} m={m} />
                ) : (
                  <div key={m.id} className="person-row touch linked-match">
                    <Stack profiles g={g} list={m.slots} size={27} />
                    <button type="button" className="match-target" onClick={() => go('match/' + m.id)}>
                      <b>
                        {pretty(m.day)} · {startLabel(m)}
                      </b>
                    </button>
                  </div>
                ),
              )}
            </section>
          </aside>
        </div>
      ) : (
        <div className="split">
          <div className="stack">
            <section className="cup-banner">
              <div className="label">
                <Trophy />
                {tr('Season mode')}
              </div>
              <GoldCup />
              <h2>{tr('Who takes the crown?')}</h2>
              <p>
                {tr(
                  'Every player gets four or twelve appearances. Win three points, draw for one. The best individual record takes the title.',
                )}
              </p>
            </section>
            <section className="card stack">
              <h2>{tr('How to compete')}</h2>
              <p>
                {tr(
                  'Start a Cup before locking your next four. Remaining appearances take priority on Cup nights, even in a random draw.',
                )}
              </p>
              <p>
                {tr(
                  'If the line-up can’t keep the schedule fair, play a friendly instead. Only confirmed scores count.',
                )}
              </p>
            </section>
          </div>
          {admin ? (
            <CupForm />
          ) : (
            <div className="card stack">
              <p>{phrase('{0} can launch the next season.', name(g, g.owner))}</p>
              {demo && (
                <button className="btn primary" onClick={() => demo('switch', g.owner)}>
                  {tr('Try as organiser')}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Page>
  )
}
