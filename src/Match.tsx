import { useCancelBooking, mayChange } from './ChangeBooking'
import { useWidth } from './useWidth'
import { Thread } from './MatchThread'
import { useNight, MatchHook, CourtScene } from './NightHero'
import { turn } from './stage'
import { sealedDraw, markWatched } from './matchReveal'
import { CupFallback } from './CupNight'
import { currentCup, lineup, rotation } from '../shared/rotation'
import { messageText } from './ThreadTools'
import { NightCourt } from './NightCourt'
import './night-match.css'
import { MatchExcuse } from './Excuses'
import { CupResult } from './CupDecisions'
import { RunWatch } from './RunWatch'
import { MatchConversation } from './ChatEntry'
import { AdminMark, PlayerLink, PlayerNames } from './PlayerLink'
import { courtLabel } from './display.js'
import { tr, phrase } from './language'
import { cloud } from './edition'
import { useState, type ReactNode } from 'react'
import {
  CalendarDays,
  ChevronDown,
  Lock,
  Play,
  ShieldCheck,
  SmilePlus,
  Zap,
  ArrowLeft,
  Ellipsis,
  Check,
  X,
  Shuffle,
  ChevronRight,
  MessageCircle,
} from 'lucide-react'
import {
  active,
  available,
  confirmed,
  hasFour,
  names,
  pretty,
  responded,
  startLabel,
  type Game,
} from './display.js'
import { cupStory } from '../shared/cup-race'
import { WhatIf } from './CupStory'
import { callOptions } from '../shared/identity.js'
import { isEmoji, round } from '../shared/play.js'
import { seriesFor, recap } from '../shared/match-story.js'
import { record } from '../shared/stats.js'

import { RSVP, RotationBox } from './Home'
import { courtHours, YourTime } from './TimeZone'
import { useClub } from './context'
import { Share, Avatar, Stack, FormDots, counted } from './ui.js'
import { Reserves } from './Reserve'
import { DrawReason } from './MatchAudit'
import { Played } from './MatchLineup'
import { LockFour, PickChanged, Watching } from './Pick'
import { PairStudio } from './Pairs'
import { ScoreFlow } from './ScoreFlow'
import { Review, PassReady } from './MatchScore'
function MatchFold({
  heading,
  icon,
  detail,
  children,
}: {
  heading: string
  icon: ReactNode
  detail?: ReactNode
  children: ReactNode
}) {
  return (
    <details className="card match-fold">
      <summary>
        {icon}
        <b>{heading}</b>
        {detail}
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className="stack">{children}</div>
    </details>
  )
}
export function Nudge({ m }: { m: Game }) {
  const { g, me, admin, base, demo, now } = useClub()
  if (!admin || m.score || m.starts <= now || m.slots.length || m.cancelled) return null
  const missing = active(g).filter((p) => p.id !== me && m.answers[p.id] === undefined)
  if (!missing.length) return null
  const line = tr('{0}, are you in? 🎾', missing.map((p) => p.courtName ?? p.name).join(', '))
  const when = [g.name, pretty(m.day, true), courtHours(m), m.venue, courtLabel(g, m)]
    .filter(Boolean)
    .join(' · ')
  // A match route grants no access. Share neither an invite nor a device link.
  const url = demo ? '' : location.origin + (cloud ? '/open' : '/') + '#' + base + '/match/' + m.id
  return (
    <div className="nudge">
      {available(g, m).length < (m.secondCourt ? 8 : 4) && (
        <span>{tr('{0} yet to reply.', missing.length)}</span>
      )}
      <Share label={tr('Give them a nudge')} text={[line, when, url].filter(Boolean).join('\n')} />
    </div>
  )
}
function People({ m }: { m: Game }) {
  const { g, me, go, demo } = useClub()
  const yes = available(g, m)
  const order = rotation(g, m.starts)
  const rank = (id: string) =>
    m.slots.includes(id) ? 0 : m.answers[id] ? 1 : m.answers[id] === false ? 2 : 3
  const all = active(g).sort((a, b) => rank(a.id) - rank(b.id))
  const out = all.filter((p) => m.answers[p.id] === false).length
  return (
    <section className="match-roll">
      <div className="match-count">
        <b>{tr('{0} in, {1} out, {2} quiet', yes.length, out, all.length - responded(g, m))}</b>
        <Nudge m={m} />
      </div>
      <div className="night-panel flush">
        {all.map((p) => {
          const n = m.waiting.indexOf(p.id)
          const status = m.slots.includes(p.id)
            ? tr('Playing')
            : n >= 0
              ? tr('Reserve {0}', n + 1)
              : m.answers[p.id] === true
                ? tr('Available')
                : m.answers[p.id] === false
                  ? tr('Out')
                  : tr('Haven’t replied')
          const run = order.find((v) => v.id === p.id)?.run || 0
          return (
            <button
              key={p.id}
              className="night-row"
              data-form-player={p.id}
              onClick={() => go('player/' + p.id)}
            >
              <span className="reply-face">
                <Avatar p={p} decorative />
                {m.answers[p.id] !== undefined && (
                  <i aria-label={status} className={m.answers[p.id] ? 'yes' : 'no'}>
                    {m.answers[p.id] ? <Check /> : <X />}
                  </i>
                )}
              </span>
              <span className="grow">
                <b>
                  {p.id === me ? tr('You') : (p.courtName ?? p.name)}
                  <AdminMark id={p.id} />
                </b>
                {m.by === p.id && <small>{tr('Booked the court')}</small>}
              </span>
              <small>
                {run && m.answers[p.id] && n === -1 && !m.slots.length
                  ? tr('{0} in a row', run)
                  : status}
              </small>
            </button>
          )
        })}
      </div>
      {demo && !m.score && responded(g, m) < all.length && (
        <button className="plain" onClick={() => demo('rsvp', m.id)}>
          {tr('Demo · Fill remaining replies')}
        </button>
      )}
    </section>
  )
}
function Teams({ m, folded }: { m: Game; folded?: boolean }) {
  const { g, games, go, now } = useClub()
  const series = seriesFor(m, games, now)
  const season = m.cup && !m.score && m.paired && g.cups.find((c) => c.id === m.cup)
  const preview = season ? cupStory(g, season, now, undefined, m)?.preview : undefined
  const before = games.filter((x) => x.starts < m.starts)
  return (
    <section className={folded ? 'stack' : 'card stack'}>
      {(!folded || m.cup) && (
        <div className="card-head">
          {!folded && (
            <h2>
              <ShieldCheck />
              {tr('Teams')}
            </h2>
          )}
          {m.cup && (
            <button className="plain" onClick={() => go('cups/' + m.cup)}>
              {tr('Cup standings')}
            </button>
          )}
        </div>
      )}
      <DrawReason r={m.records.at(-1)} />
      {[0, 1].map((i) => {
        const ids = m.slots.slice(i * 2, i * 2 + 2),
          stats = record(before, ids[0], ids[1])
        return (
          <div className="pair-info" key={i}>
            <div className="flex">
              <Stack profiles g={g} list={ids} size={40} />
              <strong>
                <PlayerNames ids={ids} />
              </strong>
              <span className="flag">{i ? 'B' : 'A'}</span>
            </div>
            {!!stats.total && (
              <div className="side-by">
                <small>
                  {phrase('{0} from {1} · {2}%', counted(stats.wins, 'win'), stats.total, stats.rate)}
                </small>
                <FormDots values={stats.form} />
              </div>
            )}
          </div>
        )
      })}
      {preview && <WhatIf key={m.id + preview.teams.join()} preview={preview} inline />}
      {series && (
        <div className="series-call">
          <strong>
            {phrase('These teams · A {0}–{1} B', series.a, series.b)}
            {series.draws > 0 && phrase(' · {0} drawn', series.draws)}
          </strong>
          {series.chaser && (
            <span>{phrase('A win for team {0} levels the series.', series.chaser)}</span>
          )}
        </div>
      )}
      {m.waiting.length > 0 && (
        <div>
          <b>{tr('Reserve order')}</b>
          <p>
            {m.waiting.map((id, n) => (
              <span key={id}>
                {n ? ' · ' : ''}
                {n + 1}. <PlayerLink id={id} />
              </span>
            ))}
          </p>
        </div>
      )}
    </section>
  )
}
function Tip({ m }: { m: Game }) {
  const { me, now, g, move, go, games } = useClub()
  const picks = recap(m, games, g.players, now)
  const open = m.starts > now && !m.score,
    p = m.predictions[me]
  const choices: [number, number][] = [
    [2, 0],
    [2, 1],
    [1, 2],
    [0, 2],
    [1, 0],
    [1, 1],
    [0, 1],
    [3, 0],
    [0, 3],
  ]
  const list = m.picked || Object.keys(m.predictions)
  const [more, set] = useState(false)
  if (!open && !list.length) return null
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <Zap />
          {tr('Predictions')}
        </h2>
        <button className="plain" onClick={() => go('stats/picks')}>
          {tr('League')}
        </button>
      </div>
      {open ? (
        <>
          <p>
            {phrase(
              'Call the sets before {0}. Three points for the winner, five for an exact score.',
              startLabel(m),
            )}
          </p>
          <div className="side-by">
            <b>{phrase('A · {0}', <PlayerNames ids={m.slots.slice(0, 2)} />)}</b>
            <b>{phrase('B · {0}', <PlayerNames ids={m.slots.slice(2)} />)}</b>
          </div>
          <div className="tip-options">
            {choices.slice(0, more ? 9 : 4).map((sets) => (
              <button
                key={sets.join()}
                aria-pressed={sets.join() === p?.sets.join()}
                onClick={() => move({ type: 'predict', game: m.id, sets }, tr('Prediction saved'))}
              >
                {sets.join('–')}
              </button>
            ))}
          </div>
          <button className="plain align-start" onClick={() => set(!more)}>
            {more ? tr('Fewer scores') : tr('Other scores')}
          </button>
          <div className="side-by">
            <b>{p ? tr('Your call · {0}', p.sets.join('–')) : tr('Make a pick')}</b>
            <small>{phrase('{0} · Hidden until start', counted(list.length, 'pick'))}</small>
          </div>
        </>
      ) : picks ? (
        <div className="picks-finish">
          <small>{tr('League places after this match · All time')}</small>
          {picks.map((pick) => (
            <div key={pick.id} className="person-row">
              <PlayerLink id={pick.id} size={32} faceOnly />
              <b>
                <PlayerLink id={pick.id} />{' '}
                {pick.best && <Zap size={14} className="pop" aria-label={tr('Best prediction')} />}
                <small>
                  {pick.after && (
                    <>
                      {pick.before ? '#' + pick.before + ' → ' : ''}#{pick.after} ·{' '}
                    </>
                  )}
                  {pick.points === 5
                    ? tr('Bang on!')
                    : pick.points === 3
                      ? tr('Right result')
                      : tr('Unlucky!')}
                </small>
              </b>
              <span>{pick.sets.join('–')}</span>
              <span className={'flag' + (pick.best ? ' ok' : '')}>
                {phrase('+{0} pts', pick.points)}
              </span>
            </div>
          ))}
          <small>{tr('3 points for the outcome, plus 2 for the exact score in sets.')}</small>
        </div>
      ) : (
        <div>
          {list.map((id) => (
            <div className="person-row" key={id}>
              <PlayerLink id={id} size={29} faceOnly />
              <b>
                <PlayerLink id={id} />
              </b>
              <span>{m.predictions[id]?.sets.join('–') || tr('Sealed')}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function ReactionBar({ m }: { m: Game }) {
  const { move, me, g } = useClub()
  const [own, set] = useState('')
  const [palette, expand] = useState(false)
  const options = Array.from(
    new Set(['🔥', '👏', '😂', '🏆', '🫡', ...callOptions(g), ...Object.values(m.reactions)]),
  )
  const react = (v: string) => move({ type: 'react', game: m.id, emoji: m.reactions[me] === v ? '' : v })
  return (
    <section className="night-panel reaction-strip" aria-label={tr('Match reactions')}>
      <div className="button-row reacts">
        {(palette ? options : [...new Set(Object.values(m.reactions))]).map((o) => {
          const voters = Object.keys(m.reactions).filter((key) => m.reactions[key] === o)
          return (
            <button
              key={o}
              className={isEmoji(o) ? undefined : 'call-reaction'}
              title={names(g, voters, ', ')}
              aria-pressed={o === m.reactions[me]}
              disabled={!isEmoji(o) && !callOptions(g).includes(o) && m.reactions[me] !== o}
              onClick={() => react(o)}
            >
              {o}
              {voters.length > 0 && <Stack list={voters} size={22} g={g} limit={4} />}
            </button>
          )
        })}
        <button
          type="button"
          className="react-trigger"
          aria-expanded={palette}
          aria-label={tr('Match reactions')}
          onClick={() => expand(!palette)}
        >
          <SmilePlus size={20} />
          {!palette && !Object.keys(m.reactions).length && tr('React')}
        </button>
      </div>
      {palette && (
        <form
          className="flex"
          onSubmit={(e) => {
            e.preventDefault()
            if (isEmoji(own.trim()) && own.trim()) {
              void react(own.trim())
              set('')
            }
          }}
        >
          <input
            aria-label={tr('Custom reaction')}
            placeholder={tr('Any emoji')}
            value={own}
            maxLength={24}
            onChange={(e) => set(e.target.value)}
          />
          <button className="btn soft compact" disabled={!own.trim() || !isEmoji(own.trim())}>
            {tr('React')}
          </button>
        </form>
      )}
    </section>
  )
}
function ChatPreview({ m }: { m: Game }) {
  const { go, g, me } = useClub()
  const last = m.messages?.at(-1)
  if (!g.settings.chat) return <MatchConversation m={m} />
  return (
    <button className="night-panel flush chat-peek" onClick={() => go('chat/' + m.id)}>
      <span className="night-row">
        {last ? (
          <Avatar size={36} p={g.players.find((p) => p.id === last.by)} decorative />
        ) : (
          <MessageCircle />
        )}
        <span className="grow">
          {last ? (
            <>
              <b>{names(g, [last.by])}</b> {messageText(g, last)}
            </>
          ) : (
            tr('Who’s bringing the balls?')
          )}
        </span>
        {last && last.by !== me && m.seen?.[me] !== last.id ? <Unread m={m} /> : <ChevronRight />}
      </span>
    </button>
  )
}
function Unread({ m }: { m: Game }) {
  const { me } = useClub()
  const posts = m.messages || []
  const after = posts.findIndex((p) => p.id === m.seen?.[me]) + 1
  const n = posts.slice(after).filter((p) => p.by !== me).length
  return n ? <i className="room-total">{n}</i> : null
}
export function Match({ m, tab = '', review }: { m: Game; tab?: string; review?: string }) {
  const { decide, g, me, admin, go, move, now, replay, back } = useClub()
  const { canLock, choose, action, score, checkLineup, extra, check } = useNight(m)
  const wide = useWidth(900)
  const room = wide && g.settings.chat
  const chatting = tab === 'chat' && !room
  const page = 'match/' + m.id
  const full = hasFour(m)
  const future = !m.score && m.starts > now
  const cancel = useCancelBooking(m)
  const canEdit = mayChange(m, admin, me, now)
  const random = m.records.filter(
    (r) =>
      ['lottery', 'shuffle', 'mix', 'closer'].includes(r.kind) ||
      (r.kind === 'rotation' && !!r.queue.length),
  )
  const seal = sealedDraw(m, me, now)
  const [shown, show] = useState('')
  const sealed = seal && shown !== seal.id ? seal : null
  const reserve = turn(m, me, now)
  const details = tab === 'details'
  const mine = m.slots.includes(me)
  const [opening] = useState(() => ({ stamp: m.records.at(-1)?.id, slots: m.slots.join() }))
  const [friendly, setFriendly] = useState(false)
  const selecting = tab === 'pick' && !checkLineup && !m.score
  if (selecting && (opening.stamp !== m.records.at(-1)?.id || opening.slots !== m.slots.join()))
    return <PickChanged m={m} />
  const picking = selecting && !m.paired && !sealed
  if (picking && choose) return <PairStudio m={m} />
  if (
    picking &&
    !friendly &&
    !m.slots.length &&
    !m.secondCourt &&
    (admin || m.by === me || m.answers[me] === true) &&
    available(g, m).length >= 4
  ) {
    const cup = currentCup(g, now)
    if (cup && lineup(g, m, false, false, now).reason)
      return <CupFallback cup={cup} m={m} close={() => go(page)} friendly={() => setFriendly(true)} />
  }
  const predicting = tab === 'call' && full && m.paired && future
  if (['score', 'correct', 'ruling'].includes(tab) && !checkLineup)
    return <ScoreFlow key={m.id + tab} m={m} tab={tab} />
  const choosing = checkLineup || predicting || tab === 'reserve'
  const tabTitle = pretty(m.day) + ', ' + startLabel(m)
  const canAnswer =
    future &&
    !choosing &&
    !sealed &&
    !mine &&
    !canLock &&
    !choose &&
    !(future && !m.paired && (full || extra))
  const section = details ? 'details' : chatting ? 'chat' : 'court'
  const reply = future && (
    <div className="match-rsvp">
      <RSVP m={m} compact />
    </div>
  )
  const next = sealed ? (
    <button
      className="btn tall primary"
      onClick={() => {
        markWatched(sealed, me)
        show(sealed.id)
        replay(sealed)
      }}
    >
      <Play />
      {tr('Watch the draw')}
    </button>
  ) : reserve ? (
    <button className="btn primary" onClick={() => go(page + '/reserve')}>
      {reserve.swap ? tr('Confirm substitution') : tr('Open spot')}
    </button>
  ) : canAnswer ? (
    reply
  ) : canLock || choose ? (
    <button className="btn tall primary" onClick={() => go(page + '/pick')}>
      <Shuffle />
      {action}
    </button>
  ) : !m.paired && future && (full || extra) ? (
    <>
      <button className="btn soft" onClick={() => go(page + '/pick')}>
        {full ? tr('Who’s with who?') : tr('Who sits out?')}
      </button>
      {reply}
    </>
  ) : future && m.paired && !m.imported ? (
    <button className="btn tall primary" onClick={() => go(page + '/call')}>
      {tr('Call the score')}
    </button>
  ) : score || check ? (
    <button className="btn tall primary" onClick={() => go(page + '/score')}>
      {score ? tr('Add the score') : tr('Review the score')}
    </button>
  ) : future ? (
    reply
  ) : null
  const title = (
    <div className="match-topbar">
      <button type="button" className="icon-btn" aria-label={tr('Back')} onClick={back}>
        <ArrowLeft />
      </button>
      <b>{tabTitle}</b>
      <button
        type="button"
        className="icon-btn"
        aria-label={tr('Booking')}
        aria-pressed={details}
        onClick={() => go(details ? page : page + '/details')}
      >
        <Ellipsis />
      </button>
    </div>
  )
  return (
    <div className={'match-hub' + (room ? ' with-room' : '') + (chatting ? ' reading' : '')}>
      {picking &&
        (!m.slots.length ? (
          <LockFour m={m} friendly={friendly} setFriendly={setFriendly} nudge={<Nudge m={m} />} />
        ) : full ? (
          <Watching m={m} />
        ) : null)}
      <div className="match-body">
        {title}
        {!room && (
          <nav className="seg match-tabs" aria-label={tr('Match')}>
            <button aria-pressed={section === 'court'} onClick={() => go(page)}>
              {tr('Court')}
            </button>
            <button aria-pressed={section === 'chat'} onClick={() => go('chat/' + m.id)}>
              {tr('Chat')}
              <Unread m={m} />
            </button>
            <button aria-pressed={details} onClick={() => go(page + '/details')}>
              {tr('Details')}
            </button>
          </nav>
        )}
        {chatting ? (
          <>
            <h1 className="sr">{tr('Match chat')}</h1>
            {g.settings.chat ? (
              <Thread key={m.id} m={m} review={review} inline />
            ) : (
              <MatchConversation m={m} />
            )}
          </>
        ) : details ? (
          <>
            <h1 className="night-title">{tr('Details')}</h1>
            {reply}
            <div className="match-details">
              <div className="stack">
                <section className="card stack">
                  <h2>
                    <CalendarDays />
                    {tr('Booking')}
                  </h2>
                  <p>
                    {[m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}
                    <br />
                    {phrase('{0} · {1}', m.day, courtHours(m))}
                    <br />
                    {phrase('{0} min · Added by {1}', m.minutes, <PlayerLink id={m.by} />)}
                  </p>
                  {m.link && (
                    <a href={m.link} className="btn soft" rel="noopener noreferrer" target="_blank">
                      {tr('Open Playtomic')}
                    </a>
                  )}
                  {canEdit && (
                    <button className="btn soft" onClick={() => go('edit/' + m.id)}>
                      {tr('Change the booking')}
                    </button>
                  )}
                  {cancel && (
                    <button className="plain danger" type="button" onClick={() => void cancel()}>
                      {m.cup ? tr('Cancel Cup booking') : tr('Cancel this match')}
                    </button>
                  )}
                  {m.score && !m.cup && admin && (
                    <button
                      type="button"
                      className="plain danger"
                      onClick={async () => {
                        if (
                          (await decide(
                            tr('Remove result'),
                            tr(
                              '{0} and notify the squad? This won’t change your court reservation.',
                              tr('Remove this result from the stats'),
                            ),
                            true,
                          )) &&
                          (await move({ type: 'remove', game: m.id }, tr('Removed')))
                        )
                          go('matches')
                      }}
                    >
                      {tr('Remove result')}
                    </button>
                  )}
                </section>

                {!m.imported && !m.score && <People m={m} />}
                <Reserves m={m} />
              </div>
              <div className="stack">
                {m.session && (
                  <button className="btn soft" onClick={() => go('match/' + m.session!.other)}>
                    {tr('View match')} · {m.session.label}
                  </button>
                )}
                {m.records.length > 0 && (
                  <MatchFold
                    heading={tr('Pick history')}
                    icon={<Lock />}
                    detail={<span className="flag">{m.records.length}</span>}
                  >
                    {random.map((r) => (
                      <button key={r.id} className="btn soft" onClick={() => replay(r)}>
                        <Play />
                        {phrase(
                          'Replay {0}',
                          r.kind === 'lottery' || r.kind === 'rotation'
                            ? tr('line-up')
                            : tr('team draw'),
                        )}
                      </button>
                    ))}
                    <button className="plain" onClick={() => go('receipts/' + m.id)}>
                      {tr('Pick history')} · {m.records.length}
                    </button>
                  </MatchFold>
                )}

                {!m.records.length && (
                  <button className="btn soft" onClick={() => go('receipts/' + m.id)}>
                    <Lock />
                    {tr('Pick history')}
                  </button>
                )}
                {m.score && <Review m={m} />}
                {!m.score && full && m.paired && <Teams m={m} />}
                {!m.score && !full && <RotationBox m={m} />}
                {!room && <ChatPreview m={m} />}
                <ReactionBar m={m} />
              </div>
            </div>
          </>
        ) : sealed ? (
          <>
            <div className="night-hook">
              <h1 className="night-title">
                {m.paired ? tr('The teams are out.') : tr('The draw’s done.')}
              </h1>
              <p>
                {phrase('{0} drew them earlier. No spoilers here.', <PlayerLink id={sealed.actor} />)}
              </p>
            </div>
            <div className="night-match-plate">
              <NightCourt
                camera="tall"
                moment="draw"
                layout="partners"
                players={[null, null, null, null]}
              />
            </div>
            <div className="match-primary">
              {next}
              <button
                className="btn soft"
                onClick={() => {
                  markWatched(sealed, me)
                  show(sealed.id)
                }}
              >
                {tr('Just tell me')}
              </button>
            </div>
          </>
        ) : (
          <>
            <MatchHook m={m} />
            {!choosing && next && <div className="match-primary">{next}</div>}
            {choosing && (
              <div className="match-selection">
                {checkLineup ? (
                  <Played key={m.id + ':' + m.slots.join(',')} m={m} />
                ) : predicting ? (
                  <Tip m={m} />
                ) : (
                  <Reserves m={m} />
                )}
                <button className="plain" onClick={() => go(page)}>
                  {tr('Back to the match')}
                </button>
              </div>
            )}
            <div className="match-main match-stage">
              <div className="match-primary-lane">
                <div className="night-match-plate">
                  <CourtScene m={m} tall />
                </div>
                {!room && <ChatPreview m={m} />}
                {m.paired && full && !m.score && <Teams m={m} />}
                <ReactionBar m={m} />
                {future && m.paired && full && !predicting && !m.imported && <Tip m={m} />}
              </div>
              <div className="match-secondary">
                {!choosing && m.score && <Review m={m} />}
                {!m.imported && !m.score && <People m={m} />}
                {(!canAnswer || choosing) &&
                  (m.paired || !future || !(full || extra) || !!canLock || !!choose || choosing) &&
                  reply}
                {tab !== 'reserve' && <Reserves m={m} />}
                {!m.score && m.slots.length > 0 && !full && !checkLineup && (
                  <p className="night-panel">{tr('Replacement needed')}</p>
                )}
                {!!m.score && (
                  <>
                    <MatchExcuse m={m} key={m.id} />
                    <CupResult m={m} key={m.id + ':' + round(m) + ':' + m.review?.acceptedAt} />
                  </>
                )}
                {full && m.paired && (
                  <>
                    <PassReady m={m} />
                    <RunWatch match={m} />
                    {!future && !m.imported && <Tip m={m} />}
                    {future && <Review m={m} />}
                    {!future && !m.score && !mine && <Review m={m} />}
                  </>
                )}
                {confirmed(m, now) && (
                  <button className="btn soft" onClick={() => go('rematch/' + m.id)}>
                    <CalendarDays />
                    {tr('Same time next week?')}
                  </button>
                )}
                {m.session && (
                  <button className="btn soft" onClick={() => go('match/' + m.session!.other)}>
                    {tr('View match')} · {m.session.label}
                  </button>
                )}
                {extra && <RotationBox m={m} />}
                <button className="night-panel flush" onClick={() => go(page + '/details')}>
                  <span className="night-row">
                    <CalendarDays />
                    <span className="grow">
                      <b>{m.venue}</b>
                      <small>
                        {courtLabel(g, m)} · {courtHours(m)}
                      </small>
                      <YourTime b={m} />
                    </span>
                    <ChevronRight />
                  </span>
                </button>
                {m.records.length > 0 && (
                  <button className="plain" onClick={() => go('receipts/' + m.id)}>
                    {tr('Pick history')} · {m.records.length}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
      {room && (
        <aside className="chat-room">
          <Thread key={m.id} m={m} review={review} inline />
        </aside>
      )}
    </div>
  )
}
