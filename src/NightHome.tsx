import { Check, ChevronRight, MessageCircle, Plus, X, ShieldCheck } from 'lucide-react'
import { nextTarget } from '../shared/badges'
import { pc, rate } from './leagueNumbers'
import { leaderboard, leaguePlaces, record, targets, type Stats } from '../shared/stats'
import { currentCup, cupGames, cupLength } from '../shared/rotation'
import { useClub } from './context'
import { active, confirmed, player, name, pretty, scoreLine, startLabel, type Game } from './display'
import { tr } from './language'
import { word } from './DrawWords'
import { YourTime } from './TimeZone'
import { useWidth } from './useWidth'
import { HomeCard, MatchHook } from './NightHero'
import { readSlate } from './pencil'
import { homeOpponents } from './home-game'
import { nightJobs, homeGame, type NightJob } from './stage'
import { Avatar } from './ui'
import { Thread } from './MatchThread'
import { FirstHome } from './FirstHome'
import { useQuestionCard } from './HomeQuestion'
import { homeAvailability } from './first-night'
import { ChampionStage } from './CupStory'
import { PlayerLink } from './PlayerLink'
import { Medal } from './ClubMedal'
import { Greeting } from './StylePreview'
import { RotationLink } from './Nights'
import { NightRecap } from './Home'
import './night-home.css'

function Job({ job: j }: { job: NightJob }) {
  const { g, busy, move, go, status } = useClub()
  if (j.kind === 'poll') {
    const m = j.poll
    return (
      <div className="night-row">
        <PlayerLink faceOnly size={36} id={m.by} />
        <button className="grow" onClick={() => go('ask/detail/' + m.id)}>
          <b>
            {pretty(m.day)} · {startLabel(m)}
          </b>
          <small>
            {name(g, m.by)} · {tr('Who’s free?')}
          </small>
          <YourTime b={m} />
        </button>
        <div className="turn-votes">
          {[true, false].map((yes) => (
            <button
              key={String(yes)}
              type="button"
              aria-label={yes ? tr('I’m free') : tr('Can’t play')}
              disabled={busy || status === 'offline'}
              onClick={() =>
                move({ type: 'vote', poll: m.id, yes }, yes ? tr('I’m free') : tr('Marked unavailable'))
              }
            >
              {yes ? <Check /> : <X />}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (j.kind === 'times') {
    const p = j.times
    return (
      <button className="night-row" onClick={() => go('find/' + p.id)}>
        <Avatar p={player(g, p.by)} size={36} decorative />
        <span className="grow">
          <b>{tr('{0} wants a game', name(g, p.by))}</b>
          <small>
            {pretty(p.from)} – {pretty(p.to)}
          </small>
        </span>
        <strong className="night-pick">{tr('Pick times')}</strong>
      </button>
    )
  }
  if (j.kind === 'join')
    return (
      <button className="night-row" onClick={() => go('requests')}>
        <ShieldCheck />
        <span className="grow">
          <b>{j.request.name}</b>
          <small>{tr('Review requests')}</small>
        </span>
        <ChevronRight />
      </button>
    )
  const m = j.game
  if (!m)
    return (
      <button className="night-row" onClick={() => go(j.kind === 'backup' ? 'save-link' : 'devices')}>
        <ShieldCheck />
        <b className="grow">
          {j.kind === 'backup' ? tr('Save your private link') : tr('Keep access if you lose your phone')}
        </b>
        <ChevronRight />
      </button>
    )
  const title =
    j.kind === 'check' && m.score
      ? m.review?.change
        ? tr('Pick the right score')
        : tr('Review {0}', scoreLine(m.score))
      : j.kind === 'swap'
        ? tr('Confirm substitution')
        : j.kind === 'reserve'
          ? tr('Open spot')
          : j.kind === 'play'
            ? m.paired
              ? tr('Add the score')
              : tr('Who played?')
            : tr('Can you play?')
  return (
    <button
      className="night-row"
      onClick={() => go('match/' + m.id + (j.kind === 'swap' || j.kind === 'reserve' ? '/reserve' : ''))}
    >
      <Avatar size={36} p={player(g, m.by)} decorative />
      <span className="grow">
        <b>{title}</b>
        <small>
          {pretty(m.day)} · {startLabel(m)}
        </small>
      </span>
      <ChevronRight />
    </button>
  )
}
export function YourTurn({ hero, question }: { hero?: Game; question?: string }) {
  const { board, now, arriving, demo } = useClub()
  const snoozed = !demo && Number(readSlate(board).remind) > now
  const jobs = nightJobs(board, hero, now).filter(
    (j) =>
      j.key !== question &&
      !(snoozed && (j.kind === 'access' || j.kind === 'backup')) &&
      !((demo || arriving) && j.kind === 'access'),
  )
  if (!jobs.length) return null
  return (
    <section className="turns">
      <h2>
        {!hero
          ? tr('Your turn')
          : jobs.length === 1
            ? tr('One more waiting on you')
            : tr('{0} more waiting on you', jobs.length <= 8 ? word(jobs.length) : jobs.length)}
      </h2>
      <div className="night-panel flush">
        {jobs.map((j) => (
          <Job job={j} key={j.key} />
        ))}
      </div>
    </section>
  )
}

type League = { rows: Stats[]; places: Map<string, number> }
function HomeLeague({ rows, places }: League) {
  const { me, go, g } = useClub()
  return (
    <section className="home-league">
      <div className="home-section-top">
        <h2>{tr('The league')}</h2>
        <button className="plain" onClick={() => go('stats')}>
          {tr('Whole table')}
        </button>
      </div>
      <div className="night-panel flush">
        {rows.slice(0, 8).map((r) => (
          <button
            key={r.id}
            className="night-row"
            aria-current={me === r.id ? 'true' : undefined}
            onClick={() => go('player/' + r.id)}
          >
            <span className="night-number">{places.get(r.id)}</span>
            <Avatar size={34} p={player(g, r.id)} decorative />
            <b className="grow">{name(g, r.id)}</b>
            <small>{tr('{0} of {1}', r.wins, r.total)}</small>
            <span className="night-number" aria-label={pc(rate(r.wins, r.total)) + '%'}>
              {pc(rate(r.wins, r.total))}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

function HomeForm({ rows, places, mine, game }: League & { mine: Stats; game?: Game }) {
  const { me, g, go, games, now } = useClub()
  const place = places.get(me)
  const opponents = game && homeOpponents(game, me, now)
  const rivals = active(g)
    .filter((p) => p.id !== me && (!opponents || opponents.has(p.id)))
    .map((p) => ({ p, vs: record(games, me, p.id, 'against') }))
    .filter((a) => a.vs.total)
    .sort((a, b) => b.vs.total - a.vs.total)
  const start = rivals.length > 3 ? Math.floor(now / 86400000) % rivals.length : 0
  return (
    <>
      {!!rivals.length && (
        <section className="night-panel home-rivals">
          <h2>{tr('You against this lot')}</h2>
          {rivals
            .slice(start)
            .concat(rivals.slice(0, start))
            .slice(0, 3)
            .map(({ p, vs }) => (
              <button className="versus-line" onClick={() => go('player/' + p.id)} key={p.id}>
                <Avatar p={p} size={35} decorative />
                <b>{name(g, p.id)}</b>
                <i>
                  <i style={{ width: vs.rate + '%' }} className={vs.wins < vs.losses ? 'behind' : ''} />
                </i>
                <span className="night-number">
                  {vs.wins}–{vs.losses}
                </span>
              </button>
            ))}
        </section>
      )}
      <div className="home-marks">
        {mine.streak !== 0 && (
          <button
            className={mine.streak > 0 ? 'streak-mark' : 'streak-mark down'}
            onClick={() => go('player/' + me)}
          >
            <b>{tr('Your streak')}</b>
            <span className="night-number">
              {Math.abs(mine.streak)}{' '}
              <small>
                {mine.streak === 1
                  ? tr('win')
                  : mine.streak === -1
                    ? tr('loss')
                    : mine.streak > 0
                      ? tr('wins')
                      : tr('losses')}
              </small>
            </span>
            {mine.streak === mine.peak && <small>{tr('Your best yet')}</small>}
          </button>
        )}
        {place && (
          <button className="league-mark" onClick={() => go('stats')}>
            <b>{tr('In the league')}</b>
            <span className="night-number">
              #{place} <small>/ {rows.length}</small>
            </span>
            <small>
              {tr('{0} of {1}', mine.wins, mine.total)} · {mine.rate}%
            </small>
          </button>
        )}
      </div>
    </>
  )
}
function HomeTarget() {
  const { me, g, go, now } = useClub()
  const target = nextTarget(targets(g, me, now), player(g, me)?.pin)
  return (
    target && (
      <button
        className="night-panel flush home-target"
        data-key={target.key}
        onClick={() => go('achievements/' + me + '/' + target.art)}
      >
        <span className="night-row">
          <Medal goal={target} holders={0} size={48} />
          <span className="grow">
            <b>{tr(target.title)}</b>
            {player(g, me)?.pin === target.key && <small>{tr('Pinned')}</small>}
            <small>{tr(target.desc, target.target)}</small>
          </span>
          <span className="night-number">
            {target.count}/{target.target}
          </span>
          <ChevronRight />
        </span>
      </button>
    )
  )
}

export function NightHome() {
  const { g, me, now, games, go, admin, champion } = useClub()
  const roomy = useWidth(600)
  const wide = useWidth(1100)
  const rail = useWidth(1180)
  const m = champion ? undefined : homeGame(g, me, now)
  const room = m && rail && g.settings.chat
  const question = useQuestionCard(!m && !champion ? homeAvailability(g, me, now) : undefined)
  if (!champion && !games.some((s) => s.slots.includes(me))) return <FirstHome />
  const records = leaderboard(active(g), games)
  const mine = records.find((r) => r.id === me)
  const ready = !!mine?.total
  const places = leaguePlaces(g.players, records)
  const rows = records.filter((r) => places.has(r.id))
  const c = currentCup(g, now)
  const numbers = ready && <HomeForm rows={rows} places={places} mine={mine} game={m} />
  const tools = (
    <>
      <div className="night-choices">
        <button className="btn primary" onClick={() => go('book')}>
          <Plus />
          {tr('Add match')}
        </button>
        <button className="btn soft" onClick={() => go('find')}>
          {tr('Find a night')}
        </button>
      </div>
      <button className="plain" onClick={() => go('ask')}>
        {tr('Ask who’s free')}
      </button>
    </>
  )
  return (
    <div className={'home-stage' + (room ? ' with-room' : '')}>
      <div className="night-home">
        {champion ? (
          <div className="night-hook">
            <h1 className="night-shout" tabIndex={-1}>
              {champion.winners.length === 1
                ? tr('{0} takes it.', name(g, champion.winners[0]))
                : tr('Joint champions')}
            </h1>
            <p className="night-lead">
              {champion.title}
              {champion.winners.length > 1 &&
                ' · ' + champion.winners.map((id) => name(g, id)).join(', ')}
            </p>
          </div>
        ) : m ? (
          <MatchHook m={m} home />
        ) : question ? (
          <div className="night-hook">
            <h1 className="night-shout">{question.title}</h1>
            <div className="night-lead">{question.detail}</div>
          </div>
        ) : (
          <div className="night-hook">
            <h1 className="night-shout">{tr('Nobody’s booked a court.')}</h1>
            <p className="night-lead">{tr('Ask everyone which nights work. It takes two presses.')}</p>
          </div>
        )}
        <div className="home-lanes">
          <div className="home-lane home-game">
            {champion ? (
              <>
                <ChampionStage top={champion.winners} />
                <button
                  type="button"
                  className="btn tall primary"
                  onClick={() => go('cups/' + champion.cup + '/champions')}
                >
                  {tr('Watch the ceremony')}
                </button>
                <button type="button" className="btn soft" onClick={champion.dismiss}>
                  {tr('Got it')}
                </button>
              </>
            ) : question ? (
              <>
                {question.picture}
                {question.actions}
              </>
            ) : (
              <HomeCard m={m} corner={roomy} />
            )}
          </div>
          {!wide && <YourTurn hero={m} question={question?.id} />}
          <div className="home-lane home-record">
            {!wide && numbers}
            {ready && !!rows.length && <HomeLeague rows={rows} places={places} />}
            {wide && tools}
          </div>
          <div className="home-lane home-turn">
            {wide && <YourTurn hero={m} question={question?.id} />}
            {wide && numbers}
            {ready && <HomeTarget />}
            <div className="night-panel flush turn-link-panel">
              <RotationLink m={m} />
            </div>
            {ready && <NightRecap />}
            {m && !room && (
              <button className="night-panel flush" onClick={() => go('chat/' + m.id)}>
                <span className="night-row">
                  <MessageCircle />
                  <b className="grow">{tr('Match chat')}</b>
                  <span>{m.messages?.length || m.messageCount || ''}</span>
                  <ChevronRight />
                </span>
              </button>
            )}
            {admin && active(g).length < 4 && (
              <button className="btn primary" onClick={() => go('invite')}>
                {tr('Invite players')}
              </button>
            )}
            <button className="night-panel flush" onClick={() => go('cups')}>
              <span className="night-row">
                <span className="grow">
                  <b>{c ? c.title : tr('Play for the Cup')}</b>
                  <small>
                    {c
                      ? tr(
                          '{0} / {1} matches confirmed',
                          cupGames(g, c).filter((x) => confirmed(x, now)).length,
                          cupLength(c),
                        )
                      : tr('Equal appearances. One champion.')}
                  </small>
                </span>
                <ChevronRight />
              </span>
            </button>
            {!wide && tools}
            <Greeting />
          </div>
        </div>
      </div>
      {room && (
        <aside className="chat-room">
          <Thread key={m.id} m={m} inline />
        </aside>
      )}
    </div>
  )
}
