import {
  Activity,
  Award,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Shuffle,
  Trophy,
  Users,
  Zap,
  X,
  MessageCircle,
} from 'lucide-react'
import {
  type Game,
  type ID,
  type Group,
  active,
  available,
  confirmed,
  counts,
  hasFour,
  name,
  names,
  player,
  pretty,
  responded,
  scoreLine,
  timeLabel,
  upcoming,
} from '../shared/model.js'
import { currentCup, cupGames, cupLength, rotation } from '../shared/rotation.js'
import { type Stats, leaderboard, targets } from '../shared/stats.js'
import { useClub } from './context'
import { Avatar, Stack, FormDots, Meter, Tabs, Select } from './ui.js'
import { Page } from './Club'

export function statusOf(g: Group, m: Game, me: ID, now: number) {
  if (confirmed(m, now)) return 'Confirmed'
  if (m.score) return m.review?.change ? 'Correction' : 'In review'
  if (m.slots.length && !hasFour(m)) return 'Needs a reserve'
  if (m.paired && m.starts <= now) return 'Needs a score'
  if (m.paired) return m.predictions[me] ? 'Prediction saved' : 'Predict the score'
  if (hasFour(m)) return 'Choose teams'
  if (available(g, m).length >= 4) return 'Draw ready'
  return responded(g, m) + ' / ' + active(g).length + ' replies'
}
export function RSVP({ m }: { m: Game }) {
  const { me, move, now, busy } = useClub()
  const ans = m.answers[me]
  if (m.score || (m.starts <= now && (m.paired || m.starts + m.minutes * 60000 <= now))) return null
  async function vote(yes: boolean) {
    if (ans === yes) return
    if (
      !yes &&
      m.slots.includes(me) &&
      !confirm(
        'Give up your place? The next reserve will step in. Rejoining puts you at the back of the queue.',
      )
    )
      return
    await move({ type: 'answer', game: m.id, yes }, yes ? 'You’re in!' : 'Marked unavailable')
  }
  return (
    <div className="rsvp">
      <button
        className={'btn ' + (ans ? 'primary' : 'ghost')}
        aria-pressed={ans === true}
        disabled={busy}
        onClick={() => vote(true)}
      >
        <Check />
        {ans ? 'You’re in' : 'I’m in'}
      </button>
      <button
        className={'btn ' + (ans === false ? 'negative' : 'ghost')}
        aria-pressed={ans === false}
        disabled={busy}
        onClick={() => vote(false)}
      >
        <X />
        Can’t play
      </button>
    </div>
  )
}
export function Result({ m }: { m: Game }) {
  const { g, go, me, now } = useClub()
  if (!m.score) return null
  const summary = counts(m.score)
  const ok = confirmed(m, now)
  return (
    <button className="result touch" onClick={() => go('match/' + m.id)}>
      <div className="side-by">
        <small>
          {pretty(m.day)} · {m.day.slice(0, 4)}
        </small>
        {!ok ? (
          <span className="flag warn">{statusOf(g, m, me, now)}</span>
        ) : m.cup ? (
          <span className="flag">Cup</span>
        ) : m.imported ? (
          <small>Imported</small>
        ) : (
          <CheckCircle2 size={16} className="good" />
        )}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className={'score-row ' + (summary.winner === i ? 'win' : '')}>
          <Stack g={g} list={m.slots.slice(i * 2, i * 2 + 2)} size={25} />
          <b>{names(g, m.slots.slice(i * 2, i * 2 + 2))}</b>
          {m.score!.sets.map((s, j) => (
            <span key={j} className={s[i] > s[1 - i] ? 'better' : ''}>
              {s[i]}
            </span>
          ))}
        </div>
      ))}
    </button>
  )
}
export function Table({
  rows,
  points = false,
  compact = false,
  click,
}: {
  rows: Stats[]
  points?: boolean
  compact?: boolean
  click?: (id: ID) => void
}) {
  const { me, g, go } = useClub()
  return (
    <div className={'leader' + (compact ? ' smaller' : '')}>
      <div className="rank-row legend">
        <span>#</span>
        <span>Player</span>
        <span>P</span>
        <span>W</span>
        <span className="extra">{points ? '±' : 'L'}</span>
        <span>{points ? 'Pts' : 'Win %'}</span>
        <span className="form-head">Form</span>
      </div>
      {rows.map((s, i) => (
        <button
          key={s.id}
          className={'rank-row touch ' + (s.id === me ? 'mine' : '')}
          onClick={() => (click ? click(s.id) : go('player/' + s.id))}
        >
          <span>{i + 1}</span>
          <span className="person">
            <Avatar p={player(g, s.id)} size={32} form={s.form} />
            <b>{name(g, s.id)}</b>
            {i === 0 && !!s.wins && <Trophy size={15} />}
          </span>
          <span>{s.total}</span>
          <span>{s.wins}</span>
          <span className="extra">{points ? s.setDiff : s.losses}</span>
          <b>{points ? s.points : s.total ? s.rate + '%' : '—'}</b>
          <FormDots values={s.form} />
        </button>
      ))}
    </div>
  )
}
export function Next({ m }: { m: Game }) {
  const { me, g, go, now } = useClub()
  const yes = available(g, m),
    locked = !!m.slots.length,
    list = locked ? m.slots : yes
  return (
    <section className="hero-card">
      <div className="match-lines" />
      <img className="hero-ball" src="/ball.webp" alt="" />
      <button onClick={() => go('match/' + m.id)} className="hero-open">
        <span className="label">
          <Zap fill="currentColor" />
          {m.starts < now ? 'On court' : m.cup ? 'Cup match' : 'Next match'}
        </span>
        <strong>{pretty(m.day, true)}</strong>
        <span>
          <Clock />
          {timeLabel(m)}
        </span>
        <span>
          <MapPin />
          {[m.venue, m.court].filter(Boolean).join(' · ')}
        </span>
        <span className="hero-who">
          {!!list.length && <Stack g={g} list={list} size={32} limit={5} />}
          <b>{locked ? statusOf(g, m, me, now) : yes.length + ' of ' + active(g).length + ' in'}</b>
        </span>
      </button>
      <div className="button-row">
        {m.answers[me] === undefined && m.starts > now ? <RSVP m={m} /> : null}
        <button
          className={'btn ' + (m.answers[me] !== undefined ? 'primary' : 'ghost')}
          onClick={() => go('match/' + m.id)}
        >
          {!locked && yes.length >= 4 && (m.answers[me] || m.by === me || me === g.owner) ? (
            <>
              <Shuffle />
              Draw the four
            </>
          ) : locked && m.paired && m.starts > now && !m.predictions[me] ? (
            'Make a prediction'
          ) : (
            'View match'
          )}
        </button>
        {g.settings.chat && m.answers[me] !== undefined && (
          <button className="btn ghost" onClick={() => go('chat/' + m.id)}>
            <MessageCircle />
            Chat
            {m.messages?.length || m.messageCount ? ' · ' + (m.messages?.length || m.messageCount) : ''}
          </button>
        )}
      </div>
    </section>
  )
}
export function RotationBox({ m, full = false }: { m?: Game; full?: boolean }) {
  const { g, go } = useClub()
  const order = rotation(g, m?.starts)
  const scale = Math.max(1, ...order.map((r) => r.run))
  return (
    <section className="card">
      <div className="card-head">
        <h2>
          <RefreshCw />
          Rotation
        </h2>
        {!full && (
          <button className="plain" onClick={() => go('squad')}>
            All players
          </button>
        )}
      </div>
      <p className="explain">Matches played since the last turn out{m ? ' before this booking' : ''}.</p>
      {order.slice(0, full ? undefined : 5).map((r) => (
        <div className="rot-row" key={r.id}>
          <Avatar p={player(g, r.id)} size={30} />
          <b>{name(g, r.id)}</b>
          <Meter value={r.run / scale} />
          <strong>{r.run}</strong>
        </div>
      ))}
      {full && (
        <p className="explain">
          The longest run rests first. A “can’t play” reply doesn’t count as a rest. Earlier locked
          bookings count towards the next rotation.
        </p>
      )}
    </section>
  )
}
function OnForm({ rows }: { rows: Stats[] }) {
  const { g, go } = useClub()
  const top = [...rows].sort((a, b) => b.streak - a.streak || b.peak - a.peak)[0]
  const cold = [...rows].sort((a, b) => a.streak - b.streak)[0]
  if (!top) return null
  return (
    <section className="card form-card">
      <div className="card-head">
        <h2>
          <Flame />
          Form watch
        </h2>
        <button className="plain" onClick={() => go('stats/records')}>
          Records
        </button>
      </div>
      {[top, cold]
        .filter((s, i) => (i === 0 ? s.streak > 0 : s.streak < 0))
        .map((s) => (
          <button className="form-line touch" key={s.id} onClick={() => go('player/' + s.id)}>
            <Avatar p={player(g, s.id)} size={38} />
            <div>
              <b>
                {name(g, s.id)} · {Math.abs(s.streak)} {s.streak > 0 ? 'won' : 'lost'}
              </b>
              <small>
                {s.streak > 0
                  ? s.streak === s.peak
                    ? 'One more for a new best'
                    : 'Best run · ' + s.peak
                  : s.streak === -s.worst
                    ? 'Time to break the streak'
                    : 'Longest skid · ' + s.worst}
              </small>
            </div>
            <FormDots values={s.form} />
          </button>
        ))}
      {!top.streak && !cold.streak && <p>All even after the last matches.</p>}
    </section>
  )
}
export function Home() {
  const { g, games, now, me, go, admin } = useClub()
  const list = upcoming(g),
    next = list.find((m) => m.starts >= now) || list.at(-1)
  const pending = g.games.filter(
    (m) =>
      !m.cancelled &&
      m.slots.includes(me) &&
      ((m.score && !confirmed(m, now) && !m.review?.approved.includes(me)) ||
        (!m.score && m.starts < now && m.paired)),
  )
  const rows = leaderboard(active(g), games)
  const badges = targets(g, me, now)
  const target = badges.filter((t) => !t.earned).sort((a, b) => b.fraction - a.fraction)[0]
  const c = currentCup(g, now)
  const count = active(g).length
  return (
    <>
      <Page
        title={'Ready, ' + name(g, me) + '?'}
        subtitle={g.name + ' · ' + count + ' of ' + g.settings.capacity + ' players'}
        action={
          <button className="btn primary" onClick={() => go('book')}>
            <Plus />
            Add match
          </button>
        }
        back={false}
      >
        {admin && count < 4 && (
          <button className="hint pending" onClick={() => go('invite')}>
            <Users />
            Invite {4 - count} more {count === 3 ? 'player' : 'players'} to get a match going.
          </button>
        )}
        <div className="dashboard">
          {next ? (
            <Next m={next} />
          ) : (
            <section className="hero-card empty-hero">
              <div className="match-lines" />
              <img src="/ball.webp" alt="" className="hero-ball" />
              <span className="label">
                <CalendarDays />
                Next match
              </span>
              <h2>Get a date in.</h2>
              <p>Paste a booking or add the details yourself.</p>
              <button className="btn primary" onClick={() => go('book')}>
                Add a match
              </button>
            </section>
          )}
          <RotationBox m={next} />
          {!!pending.length && (
            <section className="span-all inline-tasks">
              {pending.slice(0, 3).map((m) => (
                <button key={m.id} className="hint pending" onClick={() => go('match/' + m.id)}>
                  {m.score ? <ShieldCheck /> : <CalendarCheck />}
                  <span>
                    <b>{m.score ? 'Review ' + scoreLine(m.score) : 'Add the score'}</b> · {pretty(m.day)}
                  </span>
                </button>
              ))}
            </section>
          )}
          {target && (
            <button
              className="card target-strip span-all touch"
              onClick={() => go('achievements/' + me)}
            >
              <div className="mini-medal">
                <Award />
              </div>
              <div>
                <b>{target.title}</b>
                <small>{target.desc}</small>
              </div>
              <div className="goal-progress">
                <div className="side-by">
                  <small>Next badge</small>
                  <b>
                    {target.count} / {target.target}
                  </b>
                </div>
                <Meter value={target.fraction} />
              </div>
              <b className="pop">Achievements</b>
            </button>
          )}
          <section className="card">
            <div className="card-head">
              <h2>
                <Trophy />
                Leaderboard
              </h2>
              <button className="plain" onClick={() => go('stats')}>
                All stats
              </button>
            </div>
            {games.length ? (
              <Table rows={rows.slice(0, 8)} compact />
            ) : (
              <p>
                Confirmed matches will build the leaderboard.{' '}
                {admin ? 'Add past results to bring your history with you.' : ''}
              </p>
            )}
          </section>
          <section className="card">
            <div className="card-head">
              <h2>
                <Activity />
                Recent results
              </h2>
              <button className="plain" onClick={() => go('matches/results')}>
                View all
              </button>
            </div>
            {games.length ? (
              games.slice(0, 3).map((m) => <Result m={m} key={m.id} />)
            ) : (
              <p>Your results will appear here after the first score is confirmed.</p>
            )}
          </section>
          {!!games.length && <OnForm rows={rows} />}
          <button className="card poster-link touch" onClick={() => go('cups')}>
            <Trophy />
            <div>
              <b>{c ? c.title : 'Play for the Cup'}</b>
              <p>
                {c
                  ? cupGames(g, c).filter((m) => confirmed(m, now)).length +
                    ' / ' +
                    cupLength(c) +
                    ' matches confirmed'
                  : 'Equal appearances. One champion.'}
              </p>
            </div>
          </button>
        </div>
      </Page>
    </>
  )
}
const perPage = 24
function ResultArchive() {
  const { g, games, go, path } = useClub()
  const [, , yearChoice, personChoice, direction, pageChoice, batchChoice] = path.split('/')
  const batch = /^[a-f0-9-]{36}$/.test(batchChoice) ? batchChoice : undefined
  const source = batch ? games.filter((m) => m.importBatch === batch) : games
  const years = Array.from(new Set(source.map((m) => m.day.slice(0, 4))))
  const year = years.includes(yearChoice) ? yearChoice : 'all'
  const who = g.players.some((p) => p.id === personChoice) ? personChoice : 'all'
  const order = direction === 'oldest' ? 'oldest' : 'newest'
  const list = source.filter(
    (m) => (year === 'all' || m.day.startsWith(year + '-')) && (who === 'all' || m.slots.includes(who)),
  )
  if (order === 'oldest') list.reverse()
  const pages = Math.ceil(list.length / perPage)
  const page = Math.max(1, Math.min(pages, Number.parseInt(pageChoice) || 1))
  const skip = (page - 1) * perPage
  const range = (n: number) =>
    (n * perPage + 1).toLocaleString() + '–' + Math.min((n + 1) * perPage, list.length).toLocaleString()
  const show = (y: string, p: string, d: string, n = 1) =>
    go(['matches/results', y, p, d, n].join('/') + (batch ? '/' + batch : ''))
  if (!games.length)
    return (
      <section className="card">
        <p>No confirmed results yet.</p>
      </section>
    )
  return (
    <>
      {batch && (
        <div className="import-result">
          <b>
            <CheckCircle2 className="good" size={18} />
            This import · {source.length} {source.length === 1 ? 'result' : 'results'}
          </b>
          <button className="plain" onClick={() => go('matches/results')}>
            Show all results
          </button>
        </div>
      )}
      <div className="archive-bar">
        <div className="archive-filters">
          <Select
            label="Results year"
            value={year}
            options={[['all', 'All years'], ...years.map((y) => [y, y] as const)]}
            onChange={(y) => show(y, who, order)}
          />
          <Select
            label="Results player"
            value={who}
            options={[['all', 'All players'], ...g.players.map((p) => [p.id, p.name] as const)]}
            onChange={(p) => show(year, p, order)}
          />
          <Select
            label="Result order"
            value={order}
            options={[
              ['newest', 'Newest first'],
              ['oldest', 'Oldest first'],
            ]}
            onChange={(d) => show(year, who, d)}
          />
        </div>
        <div className="archive-jump">
          <small role="status">
            {list.length ? range(page - 1) + ' of ' : ''}
            {list.length.toLocaleString()} {list.length === 1 ? 'result' : 'results'}
          </small>
          {pages > 1 && (
            <Select
              label="Jump to results"
              value={String(page)}
              options={Array.from(
                { length: pages },
                (_, i) => [String(i + 1), range(i) + ' of ' + list.length.toLocaleString()] as const,
              )}
              onChange={(n) => show(year, who, order, Number(n))}
            />
          )}
        </div>
      </div>
      <section className="list-grid">
        {list.slice(skip, skip + perPage).map((m) => (
          <div className="card" key={m.id}>
            <Result m={m} />
          </div>
        ))}
      </section>
      {!list.length && (
        <div className="card stack">
          <p>Nothing in the book for this selection.</p>
          <button
            className="plain"
            onClick={() =>
              batch && source.length ? show('all', 'all', 'newest') : go('matches/results')
            }
          >
            Clear filters
          </button>
        </div>
      )}
      {pages > 1 && (
        <nav className="result-pager" aria-label="Result pages">
          <button
            className="btn soft compact"
            disabled={page === 1}
            onClick={() => show(year, who, order, page - 1)}
          >
            Previous
          </button>
          <Select
            label="Results page"
            value={String(page)}
            options={Array.from(
              { length: pages },
              (_, i) => [String(i + 1), i + 1 + ' / ' + pages] as const,
            )}
            onChange={(n) => show(year, who, order, Number(n))}
          />
          <button
            className="btn soft compact"
            disabled={page === pages}
            onClick={() => show(year, who, order, page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </>
  )
}
export function Matches() {
  const { path, go, g, me, now, admin } = useClub()
  const tab = path.split('/')[1] || 'next'
  const next = upcoming(g)
  const review = g.games.filter((m) => !m.cancelled && m.score && !confirmed(m, now))
  return (
    <Page
      title="Matches"
      back={false}
      action={
        <button className="btn primary" onClick={() => go('book')}>
          <Plus />
          Add match
        </button>
      }
    >
      <div className="toolbar">
        <Tabs
          label="Match list"
          options={[
            ['next', 'Open · ' + next.length],
            ['review', 'Review · ' + review.length],
            ['results', 'Results'],
          ]}
          value={tab}
          onChange={(t) => go('matches/' + t)}
        />
        {(admin || g.settings.history) && (
          <button className="plain" onClick={() => go('history')}>
            Add past results
          </button>
        )}
      </div>
      {tab === 'results' ? (
        <ResultArchive />
      ) : (
        <section className="list-grid">
          {(tab === 'review' ? review : next).map((m) =>
            m.score ? (
              <div key={m.id} className="card">
                <Result m={m} />
              </div>
            ) : (
              <section className="card stack" key={m.id}>
                <button className="stack touch fixture" onClick={() => go('match/' + m.id)}>
                  <div className="side-by">
                    <b>
                      {pretty(m.day)} · {m.time}
                    </b>
                    <span className="flag">{statusOf(g, m, me, now)}</span>
                  </div>
                  <p>{[m.venue, m.court].filter(Boolean).join(' · ')}</p>
                  <div className="flex">
                    <Stack g={g} list={m.slots.length ? m.slots : available(g, m)} />
                    {m.paired
                      ? names(g, m.slots.slice(0, 2)) + ' vs ' + names(g, m.slots.slice(2))
                      : available(g, m).length + ' available'}
                  </div>
                </button>
                <div className="button-row">
                  <button className="btn soft" onClick={() => go('match/' + m.id)}>
                    View match
                  </button>
                  {g.settings.chat && (
                    <button className="btn soft" onClick={() => go('chat/' + m.id)}>
                      <MessageCircle />
                      Chat
                    </button>
                  )}
                </div>
              </section>
            ),
          )}
          {!(tab === 'review' ? review : next).length && (
            <div className="card">
              <p>
                {tab === 'review' ? 'You’re all caught up.' : 'No open matches. Add your next booking.'}
              </p>
            </div>
          )}
        </section>
      )}
    </Page>
  )
}
