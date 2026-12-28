import { quantity } from './quantities'
import { useEffect, useRef, useState } from 'react'
import {
  CalendarPlus,
  Target,
  Trophy,
  CalendarSearch,
  Plus,
  Play,
  UserPlus,
  History,
  Settings2,
  ChevronLeft,
  Share2,
  X,
} from 'lucide-react'
import cup from '../design/assets/cup.webp'
import { catalogue } from '../shared/badges'
import { targets, leaderboard } from '../shared/stats'
import { name, player, active, type Player, type Game, counts } from './display'
import { useClub } from './context'
import { tr, phrase } from './language'
import { Avatar } from './ui'
import { firstNight, practiceRace } from './first-night'
import { useQuestionCard } from './HomeQuestion'
import { Scene, Row, Road, fourFor, PencilCourt, InviteAction, Chores } from './FirstHome'
import { AdminMark, PlayerLink } from './PlayerLink'
import { ClubMedal, FirstMedal, useHonours } from './ClubMedal'
import { BallRain } from './PlayAlong'
import { slotTitle } from './FindGame'
import { NightCourt } from './NightCourt'
import './first-tabs.css'

function Before() {
  const { g, admin, go } = useClub()
  if (!(admin || g.settings.history) || active(g).length < 4) return null
  return (
    <section className="night-panel flush">
      <Row
        icon={History}
        title={tr('Already been playing?')}
        detail={tr('Bring the old scores and skip the empty table')}
        tap={() => go('history')}
      />
    </section>
  )
}

export function FirstMatches({ results = false }: { results?: boolean }) {
  const { board, me, go } = useClub()
  const n = firstNight(board)
  const people = fourFor(n, me, results)
  const poll = n.times?.p
  const asking = !!poll
  const tab = (
    <div className="first-switch">
      <button aria-pressed={!results} onClick={() => go('matches')}>
        {tr('Coming up')}
      </button>
      <button aria-pressed={results} onClick={() => go('matches/results')}>
        {tr('Results')}
      </button>
    </div>
  )
  const get = asking ? 'find/' + poll.id : 'find'
  const question = useQuestionCard(n.vote && !n.m && !results ? n.question : undefined)
  if (question)
    return (
      <Scene header={tab} {...question}>
        <Road night={n} />
        <Before />
      </Scene>
    )
  return (
    <Scene
      header={tab}
      title={
        results
          ? tr('The evidence goes here.')
          : asking
            ? tr('Nearly a match.')
            : tr('Your first one goes here.')
      }
      detail={
        results
          ? tr('Every agreed score, for good.')
          : n.day
            ? slotTitle(n.day) + ' · ' + tr('{0} available', n.day.players.length)
            : tr('It needs a night, a court and four people. You can start with any of them.')
      }
      picture={
        <div className="pencilled first-ticket">
          <div className="first-between">
            <b className="night-ticket">
              {results ? tr('Match') : n.day ? slotTitle(n.day) : tr('Some evening soon')}
            </b>
            {results ? (
              <b className="pretend-label">{tr('Pretend')}</b>
            ) : (
              <b className="night-number">?</b>
            )}
          </div>
          {results ? (
            <>
              <div className="first-between">
                <b>{tr('You & {0}', people[1]!.courtName ?? people[1]!.name)}</b>
                <b className="night-number">6 4 6</b>
              </div>
              <div className="first-between">
                <b>
                  {[
                    people[2]!.courtName ?? people[2]!.name,
                    people[3]!.courtName ?? people[3]!.name,
                  ].join(' & ')}
                </b>
                <b className="night-number">3 6 4</b>
              </div>
            </>
          ) : (
            <>
              <div className="pencil-people">
                {people.map((p, i) =>
                  p && !p.id.startsWith('chalk-') ? (
                    <PlayerLink key={p.id} id={p.id} size={46} faceOnly />
                  ) : (
                    <span key={i} className="pencil-coin">
                      {p?.name[0] || '?'}
                    </span>
                  ),
                )}
              </div>
              <small>
                {asking ? tr('Court still to book') : tr('Court still to book. People still to ask.')}
              </small>
            </>
          )}
        </div>
      }
      actions={
        <>
          <button className="btn primary" onClick={() => go(get)}>
            <CalendarSearch />
            {results
              ? tr('Find a night')
              : asking
                ? poll.votes[me]
                  ? tr('See everyone’s answers')
                  : tr('Pick your nights')
                : tr('Start with a night')}
          </button>
          {!results && (
            <button className="btn soft" onClick={() => go('book')}>
              <Plus />
              {tr('Start with a court')}
            </button>
          )}
        </>
      }
    >
      <Road night={n} />
      <Before />
    </Scene>
  )
}
export function FirstSquad() {
  const { board, g, me, admin, go, demo } = useClub()
  const n = firstNight(board),
    size = n.players.length,
    full = g.settings.capacity > 0 && g.settings.capacity <= size
  const title =
    size === 1
      ? tr('It’s mostly chalk.')
      : size === 2
        ? n.pencilled.length >= 2
          ? tr('Two real, two chalk.')
          : tr('Two of you. Halfway.')
        : size === 3
          ? tr('Three in. One more.')
          : size === 4
            ? tr('Four of you. No excuses.')
            : tr('{0} players', size)
  return (
    <Scene
      title={title}
      detail={
        size === 1
          ? tr('You’re the only one here. They turn solid when they join.')
          : size < 4
            ? admin
              ? tr('Give the group chat a prod.')
              : tr('{0} has the link', name(g, g.owner))
            : tr(
                'That’s a match. More can join any time, and a fifth saves you when somebody drops out.',
              )
      }
      picture={<PencilCourt night={n} />}
      actions={
        <>
          {size < 4 && admin ? (
            <InviteAction night={n} />
          ) : (
            <button className="btn primary" onClick={() => go('find')}>
              <CalendarSearch />
              {tr('Find a night')}
            </button>
          )}
          {size >= 4 && admin && !full && (
            <button className="btn soft" onClick={() => go('first/send')}>
              <UserPlus />
              {size === 4 ? tr('Invite a fifth') : tr('Invite players')}
            </button>
          )}
          <button className="btn soft" onClick={() => go(admin ? 'admin' : 'account')}>
            <Settings2 />
            {admin ? tr('Organiser panel') : tr('My account')}
          </button>
        </>
      }
    >
      <section className="first-group">
        <h2>{tr('In')}</h2>
        <div className="night-panel flush">
          {n.players.map((p) => (
            <Row
              key={p.id}
              title={
                <>
                  {name(g, p.id)}
                  <AdminMark id={p.id} />
                  {p.id === me ? ' · ' + tr('You') : ''}
                </>
              }
              art={<Avatar size={40} p={p} decorative />}
              detail={p.id === g.owner ? tr('Organiser') : p.alias || tr('Spotless record')}
              to={'player/' + p.id}
            />
          ))}
        </div>
      </section>
      {admin && n.players.length < 4 && (
        <section className="first-group">
          <div className="first-between">
            <h2>{tr('In chalk')}</h2>
            <button className="plain" onClick={() => go('first/mates')}>
              {tr('Change names')}
            </button>
          </div>
          {n.pencilled.length > 0 && (
            <div className="night-panel flush">
              {n.pencilled.map((x, i) => (
                <Row
                  key={i}
                  title={x}
                  detail={tr('Not here yet')}
                  art={<span className="pencil-coin">{x[0]}</span>}
                />
              ))}
            </div>
          )}
          <p className="first-note">
            {tr('Chalk names are only on this phone. Nobody else sees them.')}
          </p>
        </section>
      )}
      <section className="night-panel flush">
        <Row title={tr('Badges')} detail={tr('Track your personal goals')} to="achievements" />
        {admin && <Row title={tr('Invite players')} to="invite" />}
        {admin && !demo && active(g).length < 4 && (
          <Row title={tr('Your squad, filling up')} to="kickoff" />
        )}
      </section>
    </Scene>
  )
}
export function FirstCup() {
  const { me, board, go, admin } = useClub()
  const n = firstNight(board)
  const missing = 4 - n.players.length
  const rows = fourFor(n, me, true) as Player[]
  return (
    <Scene
      title={
        missing === 2 ? tr('Two more and there’s a Cup.') : tr('{0} more and there’s a Cup.', missing)
      }
      detail={
        admin
          ? tr(
              'You swap partners every match and keep your own points. Four people and it’s yours to start.',
            )
          : phrase(
              'You swap partners every match and keep your own points. {0} starts it once there are four of you.',
              <PlayerLink id={board.group.owner} />,
            )
      }
      picture={<img src={cup} className="first-cup" alt="" />}
      actions={
        <>
          <button className="btn primary" onClick={() => go('cups/preview')}>
            <Play />
            {tr('Play a pretend Cup')}
          </button>
          {admin && (
            <button className="btn soft" onClick={() => go('first/send')}>
              <UserPlus />
              {missing === 1
                ? tr('Invite one more')
                : missing === 2
                  ? tr('Get two more in')
                  : tr('Invite {0} more', missing)}
            </button>
          )}
        </>
      }
    >
      <section className="pencilled">
        <div className="first-between">
          <h2 className="night-ticket">{tr('How it might end')}</h2>
          <b className="pretend-label">{tr('Pretend')}</b>
        </div>
        {rows.map((p, i) => (
          <div key={p.id} className="night-row">
            <span className="night-number">{i + 1}</span>
            {n.players.some((w) => w.id === p.id) ? (
              <PlayerLink id={p.id} size={32} className="grow">
                <b>{p.id === me ? tr('You') : p.courtName || p.name}</b>
              </PlayerLink>
            ) : (
              <>
                <Avatar p={p} size={32} decorative />
                <b className="grow">{p.name}</b>
              </>
            )}
            <span className="night-number">{[10, 7, 4, 1][i]}</span>
          </div>
        ))}
      </section>
      <div className="first-group">
        {[
          [4, tr('Players to start one. More is fine.')],
          [3, tr('Points for a win. A draw is one.')],
          [1, tr('Champion. Your partner gets nothing.')],
        ].map(([points, rule]) => (
          <div className="night-row" key={points}>
            <span className="night-number">{points}</span>
            <b className="grow">{rule}</b>
          </div>
        ))}
      </div>
    </Scene>
  )
}

export function FirstStats() {
  const { board, g, me, quiet, go, games } = useClub()
  const n = firstNight(board),
    people = fourFor(n, me, true) as Player[]
  const [k, set] = useState(0),
    running = k > 0 && k < practiceRace.length
  useEffect(() => {
    if (!running) return
    const next = window.setTimeout(() => set(k + 1), 850)
    return () => clearTimeout(next)
  }, [running, k])
  const run = () =>
    set(quiet || matchMedia('(prefers-reduced-motion: reduce)').matches ? practiceRace.length : 1)
  const values = practiceRace[k - 1] ?? [50, 50, 50, 50]
  const leader = people[values.indexOf(Math.max(...values))]
  const order = people.map((p, i) => ({ p, i })).sort((a, b) => values[b.i] - values[a.i])
  if (games.length)
    return (
      <Scene
        title={tr('You’re not on it. Yet.')}
        detail={tr('One agreed match puts you on the table.')}
        picture={
          <div className="night-panel flush">
            {leaderboard(g.players, games)
              .filter((p) => p.total > 0)
              .slice(0, 4)
              .map((p) => (
                <Row
                  key={p.id}
                  art={<Avatar p={player(g, p.id)} decorative />}
                  title={name(g, p.id)}
                  detail={quantity('{0} matches', p.total)}
                  to={'player/' + p.id}
                />
              ))}
            <div className="night-row">
              <Avatar p={player(g, me)} />
              <b className="grow">{tr('You')}</b>
              {tr('Yet to play')}
            </div>
          </div>
        }
        actions={
          <>
            <button className="btn primary" onClick={() => go(n.m ? 'match/' + n.m.id : 'find')}>
              {n.m ? tr('See the match') : tr('Find a night')}
            </button>
            <button className="btn soft" onClick={() => go('stats/players')}>
              {tr('Leaderboard')}
            </button>
          </>
        }
      >
        <Chores />
      </Scene>
    )
  return (
    <Scene
      title={
        !k
          ? tr('All square. Enjoy it.')
          : !running
            ? tr('None of that counts.')
            : leader.id === me
              ? tr('You’re top.')
              : tr('{0}’s top.', leader.courtName || leader.name)
      }
      detail={
        !k
          ? tr('Nobody’s played, so nobody’s losing. One match and this starts moving.')
          : !running
            ? tr('Yours starts level, on your first night.')
            : tr('Match {0} of 7, all made up.', k)
      }
      picture={
        <div className="night-panel">
          <div className="first-between">
            <b>{tr('Win rate')}</b>
            {k > 0 && <b className="pretend-label">{tr('Pretend')}</b>}
          </div>
          <div className="first-race">
            {order.map(({ p, i }, row) => (
              <div
                key={p.id}
                className={'race-row' + (k ? ' running' : '')}
                style={{ gridRow: 1, transform: 'translateY(' + 100 * row + '%)' }}
              >
                <button
                  type="button"
                  disabled={p.id.startsWith('chalk-') || k !== 0}
                  onClick={() => go('player/' + p.id)}
                  className="race-lane"
                  style={{ width: 'calc(45% + ' + values[i] * 0.55 + '%)' }}
                >
                  {!k && p.id.startsWith('chalk-') ? (
                    <>
                      <b>{tr('Open spot')}</b>
                      <span className="pencil-coin" aria-hidden>
                        ?
                      </span>
                    </>
                  ) : (
                    <>
                      <b>{p.id === me ? tr('You') : p.courtName || p.name}</b>
                      <Avatar p={p} size={32} decorative />
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      }
      actions={
        <>
          <button className="btn primary" disabled={running} onClick={run}>
            <Play />
            {k ? tr('Run it again') : tr('Run a pretend season')}
          </button>
          {k > 0 ? (
            <button className="btn soft" onClick={() => set(0)}>
              {tr('Close')}
            </button>
          ) : (
            <button className="btn soft" onClick={() => go('find')}>
              <CalendarSearch />
              {tr('Find a night')}
            </button>
          )}
        </>
      }
    >
      <section className="first-group">
        <h2>{tr('What you’ll be arguing about')}</h2>
        <div className="night-panel flush">
          <Row
            title={tr('Who owns who')}
            detail={tr('After one match')}
            art={<span className="pencil-coin" />}
          />
          <Row
            title={tr('Who’s better together')}
            detail={tr('After two or three')}
            art={<span className="pencil-coin" />}
          />
          <Row
            title={tr('Who’s carrying who')}
            detail={tr('Give it a month. Bring tissues')}
            art={<span className="pencil-coin" />}
          />
        </div>
      </section>
      <Before />
      <div className="night-panel flush">
        <Row title={tr('Badges')} detail={tr('Track your personal goals')} to="achievements" />
      </div>
    </Scene>
  )
}
export function FirstBadges() {
  const { me, go, back } = useClub()
  const items = [
    ['First serve', tr('Play your first match')],
    ['Off the mark', tr('Win one')],
    ['Never say die', tr('Win from a set down')],
    ['Daylight robbery', tr('Win with fewer games than they got')],
  ]
  return (
    <Scene
      header={
        <button className="plain align-start" onClick={back}>
          <ChevronLeft />
          {tr('Badges')}
        </button>
      }
      title={catalogue.length === 70 ? tr('Nought out of 70.') : tr('0 / {0} badges', catalogue.length)}
      detail={tr(
        'One’s guaranteed the first time you play. The other three are there if you’re good, or lucky.',
      )}
      picture={
        <div className="first-badges">
          {items.map(([title, caption], i) => {
            const index = catalogue.findIndex((x) => x[4] === title)
            return (
              <button
                key={title}
                className={i ? 'pencilled' : 'night-panel'}
                onClick={() => go('achievements/' + me + '/' + index)}
              >
                <FirstMedal pick={i} />
                <b>{tr(title)}</b>
                <small>{caption}</small>
              </button>
            )
          })}
        </div>
      }
      actions={
        <button className="btn primary" onClick={() => go('find')}>
          <CalendarSearch aria-hidden />
          {tr('Get that first one')}
        </button>
      }
    >
      <section className="night-panel flush">
        <Row
          title={tr('See all {0}', catalogue.length)}
          detail={tr('Some of them are insults')}
          to={'achievements/' + me}
        />
      </section>
    </Scene>
  )
}

export function FirstResult({ m, exit }: { m: Game; exit: () => void }) {
  const { g, me, games, go, now, quiet } = useClub()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  const mine = Math.floor(m.slots.indexOf(me) / 2)
  const { sets, winner } = counts(m.score!)
  const won = winner === mine
  const mood = won ? 'agree' : winner === -1 ? 'replies' : 'loss'
  const lineUp = mine === 1 ? [...m.slots.slice(2), ...m.slots.slice(0, 2)] : m.slots
  const partner = m.slots[m.slots.indexOf(me) ^ 1]
  const rivals = m.slots.filter((_, i) => Math.floor(i / 2) !== mine)
  const story = [name(g, partner), name(g, rivals[0]), name(g, rivals[1])] as const
  const rows = leaderboard(active(g), games).filter((x) => x.total)
  const { owners } = useHonours(me)
  const earned = targets(g, me, now)
    .filter((x) => x.game === m.id)
    .sort((a, b) => owners[a.art].length - owners[b.art].length)
  const next = (path: string) => {
    exit()
    go(path)
  }
  return (
    <dialog ref={ref} className="first-result" aria-label={tr('It’s official.')} onCancel={exit}>
      <div className="app door" data-moment={mood}>
        {won && !quiet && <BallRain />}
        <div className="door-page">
          <header className="door-top">
            <button className="door-round" aria-label={tr('Close')} onClick={exit}>
              <X />
            </button>
          </header>
          <div className="door-flow">
            <div className="door-story">
              <h1 className="night-title night-shout">{tr('It’s official.')}</h1>
              <p className="night-lead">
                {games.length > 1
                  ? tr('First serve')
                  : winner < 0
                    ? tr('All square')
                    : won
                      ? tr(
                          'You and {0} beat {1} and {2}. That’s one match, so it’s a league now.',
                          ...story,
                        )
                      : tr(
                          '{1} and {2} beat you and {0}. That’s one match, so it’s a league now. Sorry.',
                          ...story,
                        )}
              </p>
            </div>
            <div className="first-replay">
              <NightCourt
                camera="corner"
                layout="wall"
                moment={mood}
                players={lineUp.map((id) => player(g, id))}
                select={(p) => next('player/' + p.id)}
                scale={2}
                motion={!quiet && won}
                paint={[sets[mine], sets[1 - mine]]}
              />
            </div>
            <div className="first-official">
              <div className="night-panel">
                <div className="first-between">
                  <b>{tr('The league')}</b>
                  <small>
                    {games.length === 1 ? tr('1 match') : quantity('{0} matches', games.length)}
                  </small>
                </div>
                <div>
                  {rows.map((s) => (
                    <div className="night-row" key={s.id}>
                      <b className="night-number">
                        {rows.findIndex(
                          (q) =>
                            q.wins * s.total === s.wins * q.total &&
                            s.wins === q.wins &&
                            s.setDiff === q.setDiff &&
                            s.gameDiff === q.gameDiff,
                        ) + 1}
                      </b>
                      <span className="grow">
                        <PlayerLink id={s.id} size={36} onOpen={exit} />
                      </span>
                      <b className="night-number">{s.rate}%</b>
                    </div>
                  ))}
                </div>
              </div>
              {earned.length > 0 && (
                <button className="first-earnt" onClick={() => next('achievements/' + me)}>
                  <ClubMedal size={60} holders={owners[earned[0].art].length} index={earned[0].art} />
                  <span>
                    <b>{earned.map((b) => tr(b.title)).join(' · ')}</b>
                    {earned.length === 2 && (
                      <small>{tr('Two badges on your first night. Unbearable.')}</small>
                    )}
                    {earned.length === 1 && (
                      <small>{tr('A badge for turning up. You’ve earned it.')}</small>
                    )}
                  </span>
                </button>
              )}
              <section className="first-group">
                <h2>{tr('Now switched on')}</h2>
                <div className="night-panel flush">
                  <Row
                    icon={Target}
                    title={tr('Who owns who')}
                    detail={
                      winner < 0
                        ? tr('All square')
                        : won
                          ? tr('You 1, {0} 0', story[1])
                          : tr('{0} 1, you 0', story[1])
                    }
                    tap={() => next('stats/rivals/' + me + '/' + rivals[0])}
                  />
                  <Row icon={Trophy} title={tr('The Cup')} tap={() => next('cups')} />
                </div>
              </section>
            </div>
            <div className="door-dock">
              <button className="btn primary" onClick={() => next('first/next/' + m.id)}>
                <CalendarPlus />
                {tr('Same time next week?')}
              </button>
              <button className="btn soft" onClick={() => next('match/' + m.id + '/share')}>
                <Share2 />
                {tr('Send the proof')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
