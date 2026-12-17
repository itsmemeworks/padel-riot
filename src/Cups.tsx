import { GoldCup } from './Prizes'
import { useState } from 'react'
import { Medal, Play, Plus, Trophy } from 'lucide-react'
import { active, confirmed, name, names, pretty } from '../shared/model.js'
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
          { type: 'cup', format: mode, title: title.trim() || 'Season ' + (g.cups.length + 1) },
          'Season started',
        )
        if (r) go('cups')
      }}
    >
      <h2>
        <Trophy />
        Start a season
      </h2>
      <label>
        Cup name
        <input
          value={title}
          maxLength={42}
          placeholder={'Season ' + (g.cups.length + 1)}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <Tabs
        label="Cup format"
        value={mode}
        options={[
          ['mini', 'Mini Cup'],
          ['full', 'Full Cup'],
        ]}
        onChange={format}
      />
      <div className="metrics">
        <div>
          <strong>{n}</strong>
          <small>Players</small>
        </div>
        <div>
          <strong>{n * (mode === 'full' ? 3 : 1)}</strong>
          <small>Matches</small>
        </div>
        <div>
          <strong>{mode === 'mini' ? 4 : 12}</strong>
          <small>Games each</small>
        </div>
      </div>
      <div className="flex">
        <Stack g={g} list={active(g).map((p) => p.id)} />
      </div>
      <p>
        All current players enter. New members can play friendlies and join the next season. Only future
        line-ups can reserve Cup places.
      </p>
      {n < 4 && <div className="hint">Invite at least four players to start.</div>}
      <button className="btn primary" disabled={n < 4 || busy}>
        <Play />
        Start {mode === 'mini' ? 'Mini' : 'Full'} Cup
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
    confirm('End this season early? No champion will be crowned. Unplayed fixtures become friendlies.')
  return (
    <Page
      title="The Cup"
      back={false}
      action={
        g.cups.length > 1 ? (
          <Select
            label="Season"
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
                {c.format === 'mini' ? 'Mini Cup' : 'Full Cup'} ·{' '}
                {end ? 'Complete' : c.endedEarly ? 'Closed' : 'In play'}
              </div>
              <h2>{c.title}</h2>
              {end && (
                <>
                  <GoldCup />
                  <Burst />
                  <div className="champ">
                    <Stack g={g} list={top} size={44} />
                    <b>
                      {names(g, top, ', ')} {top.length === 1 ? 'wins' : 'share'} the Cup!
                    </b>
                  </div>
                </>
              )}
              <div className="side-by">
                <b>
                  {complete} of {total} matches
                </b>
                <span>{cupQuota(c)} each</span>
              </div>
              <Meter value={complete / total} />
            </section>
            <section className="card">
              <div className="card-head">
                <h2>
                  <Medal />
                  Standings
                </h2>
                <Share
                  text={
                    g.name +
                    ' · ' +
                    c.title +
                    '\n' +
                    complete +
                    ' / ' +
                    total +
                    ' matches\n' +
                    rows
                      .map((r, i) => i + 1 + '. ' + name(g, r.id) + ' · ' + r.points + ' pts')
                      .join('\n')
                  }
                />
              </div>
              <Table rows={rows} points compact />
              <small className="help">
                Win 3 pts · Draw 1 pt. Ties use set difference, then game difference. Still level? Share
                the title.
              </small>
            </section>
            {activeCup === c && admin && (
              <button
                className="plain danger"
                onClick={() => {
                  if (ask()) void move({ type: 'closeCup', cup: c.id }, 'Season closed')
                }}
              >
                End season early
              </button>
            )}
          </div>
          <aside className="stack">
            {demo && activeCup === c && (
              <section className="card stack">
                <div className="label">Demo controls</div>
                <h2>Race to the trophy</h2>
                <p>
                  Play a sample round or simulate every remaining match. Simulated results count in demo
                  stats.
                </p>
                <div className="button-row">
                  <button className="btn primary" onClick={() => demo('round')}>
                    <Play />
                    Play one round
                  </button>
                  <button className="btn soft" onClick={() => demo('cup')}>
                    Finish season
                  </button>
                </div>
              </section>
            )}
            {admin && !activeCup && <CupForm />}
            <section className="card">
              <div className="card-head">
                <h2>Fixtures</h2>
                {activeCup === c && (
                  <button className="plain" onClick={() => go('book')}>
                    <Plus />
                    Book
                  </button>
                )}
              </div>
              {!games.length && (
                <p>The first eligible four locked after launch will play the opening fixture.</p>
              )}
              {games.map((m) =>
                m.score ? (
                  <Result key={m.id} m={m} />
                ) : (
                  <button key={m.id} className="person-row touch" onClick={() => go('match/' + m.id)}>
                    <Stack g={g} list={m.slots} size={27} />
                    <b>
                      {pretty(m.day)} · {m.time}
                    </b>
                  </button>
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
                Season mode
              </div>
              <GoldCup />
              <h2>Who takes the crown?</h2>
              <p>
                Every player gets four or twelve appearances. Win three points, draw for one. The best
                individual record takes the title.
              </p>
            </section>
            <section className="card stack">
              <h2>How to compete</h2>
              <p>
                Start a Cup before locking your next four. Remaining appearances take priority on Cup
                nights, even in a random draw.
              </p>
              <p>
                If the line-up can’t keep the schedule fair, play a friendly instead. Only confirmed
                scores count.
              </p>
            </section>
          </div>
          {admin ? (
            <CupForm />
          ) : (
            <div className="card stack">
              <p>{name(g, g.owner)} can launch the next season.</p>
              {demo && (
                <button className="btn primary" onClick={() => demo('switch', g.owner)}>
                  Try as organiser
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Page>
  )
}
