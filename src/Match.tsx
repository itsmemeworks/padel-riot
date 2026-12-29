import { quantity } from './quantities'
import { useCancelBooking, mayChange } from './ChangeBooking'
import { useWidth } from './useWidth'
import { Thread } from './MatchThread'
import { useNight, MatchHook, CourtScene } from './NightHero'
import { turn } from './stage'
import { sealedDraw } from './matchReveal'
import { CupFallback } from './CupNight'
import { currentCup, lineup, rotation } from '../shared/rotation'
import { messageText, ReactionBar } from './ThreadTools'
import { NightCourt } from './NightCourt'
import './night-match.css'
import { MatchExcuse } from './Excuses'
import { CupResult } from './CupDecisions'
import { RunWatch } from './RunWatch'
import { MatchConversation } from './ChatEntry'
import { AdminMark, PlayerLink, PlayerNames } from './PlayerLink'
import { courtLabel } from './display.js'
import { tr, phrase } from './language'
import { MatchActions, Nudge } from './MatchActions'
import { useState, type ReactNode } from 'react'
import {
  CalendarDays,
  ChevronDown,
  Lock,
  Play,
  ShieldCheck,
  ArrowLeft,
  Check,
  X,
  Shuffle,
  Share2,
  ChevronRight,
  MessageCircle,
} from 'lucide-react'
import { active, available, confirmed, hasFour, names, pretty, responded, type Game } from './display.js'
import { cupStory } from '../shared/cup-race'
import { WhatIf } from './CupStory'
import { round } from '../shared/play.js'
import { MatchCalls, CallLink } from './MatchCalls'
import { seriesFor } from '../shared/match-story.js'
import { record } from '../shared/stats.js'

import { RSVP, RotationBox } from './Home'
import { courtHours, YourTime } from './TimeZone'
import { dayTitle } from './TimePaint'
import { useClub } from './context'
import { Avatar, Stack, FormDots, counted } from './ui.js'
import { Reserves, ReserveDesk } from './Reserve'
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
                  ? tr('{0} since a rest', run)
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
function Teams({ m, spotlight = false }: { m: Game; spotlight?: boolean }) {
  const { g, games, go, now, me } = useClub()
  const series = seriesFor(m, games, now)
  const season = m.cup && !m.score && m.paired && g.cups.find((c) => c.id === m.cup)
  const preview = season ? cupStory(g, season, now, undefined, m)?.preview : undefined
  const before = games.filter((x) => x.starts < m.starts)
  const pairs = [0, 1].map((i) => {
    const ids = m.slots.slice(i * 2, i * 2 + 2)
    return { ids, stats: record(before, ids[0], ids[1]) }
  })
  const showRecords = spotlight && m.starts > now && pairs.some(({ stats }) => stats.total)
  return (
    <>
      {showRecords && (
        <section className="partnerships">
          <h2>{tr('What’s riding on it')}</h2>
          <div className="partners-grid">
            {pairs.map(({ ids, stats }, i) => {
              const partner = ids.find((id) => id !== me)!
              return (
                <div className="partners-card" key={i}>
                  <Stack profiles g={g} list={ids} size={38} />
                  {stats.total ? (
                    <>
                      <div className="partners-won">
                        <b className="night-number">{stats.wins}</b> {tr('of {0}', stats.total)}
                      </div>
                      <div>
                        {ids.includes(me)
                          ? phrase('You and {0}’s wins together', <PlayerLink inSentence id={partner} />)
                          : phrase(
                              '{0} and {1}’s wins together',
                              <PlayerLink inSentence id={ids[0]} />,
                              <PlayerLink inSentence id={ids[1]} />,
                            )}
                      </div>
                    </>
                  ) : (
                    <>
                      <strong>
                        <PlayerNames ids={ids} />
                      </strong>
                      <div>{tr('First time together')}</div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}
      <section className={showRecords ? 'stack' : 'card stack'}>
        {(!showRecords || m.cup) && (
          <div className="card-head">
            {!showRecords && (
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
        {!showRecords &&
          pairs.map(({ ids, stats }, i) => {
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
                      {phrase(
                        '{0} from {1} · {2}%',
                        counted(stats.wins, 'win'),
                        stats.total,
                        stats.rate,
                      )}
                    </small>
                    <FormDots values={stats.form} />
                  </div>
                )}
              </div>
            )
          })}
        {preview && <WhatIf key={m.id + preview.teams.join()} preview={preview} inline />}
        {series && (
          <div className={showRecords ? 'night-panel series-call' : 'series-call'}>
            <strong>
              {phrase('These teams · A {0}–{1} B', series.a, series.b)}
              {series.draws > 0 && ' · ' + quantity('{0} draws', series.draws)}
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
    </>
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
export function Match({
  m,
  tab = '',
  review,
  afterReveal,
}: {
  m: Game
  tab?: string
  review?: string
  afterReveal?: ReactNode
}) {
  const { decide, g, me, admin, go, move, now, watched, replay, back } = useClub()
  const { canLock, choose, action, score, checkLineup, extra, check, disputed } = useNight(m)
  const wide = useWidth(768)
  const room = wide && g.settings.chat
  const chatting = tab === 'chat' && !room
  const page = 'match/' + m.id
  const full = hasFour(m)
  const showSides = wide && full && m.paired
  const settled = confirmed(m, now)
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
  // A direct record and its list share this view. Continue to the requested
  // page even when the browser could not retain the viewing marker.
  if (afterReveal && !sealed) return afterReveal
  const selecting = (tab === 'pick' || tab === 'manual') && !checkLineup && !m.score
  if (selecting && (opening.stamp !== m.records.at(-1)?.id || opening.slots !== m.slots.join()))
    return <PickChanged m={m} />
  const picking = selecting && !m.paired && !sealed
  if (picking && choose) return <PairStudio m={m} manualEntry={tab === 'manual'} />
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
  if (tab === 'call' && !checkLineup && !sealed) return <MatchCalls m={m} />
  if (['score', 'correct', 'ruling'].includes(tab) && !checkLineup && !sealed)
    return <ScoreFlow key={m.id + tab} m={m} tab={tab} />
  if (tab === 'reserve' && !m.score && !sealed) return <ReserveDesk key={m.id} m={m} />
  if (admin && checkLineup && !tab) return <Played key={m.id + ':' + m.slots.join(',')} m={m} />
  const choosing = checkLineup
  const tabTitle = pretty(m.day) + ', ' + m.time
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
        watched(sealed)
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
  ) : !m.paired && future && (full || extra) && !m.waiting.includes(me) ? (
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
  ) : settled ? (
    <button type="button" className="btn tall primary" onClick={() => go(page + '/share')}>
      <Share2 />
      {wide ? tr('Send the proof') : tr('Share result')}
    </button>
  ) : score || check || m.score ? (
    <button className="btn tall primary" onClick={() => go(page + '/score')}>
      {score ? action : disputed && !check ? tr('Compare') : tr('Review the score')}
    </button>
  ) : future ? (
    reply
  ) : null
  const title = (
    <div className="match-topbar">
      <button type="button" className="icon-btn" aria-label={tr('Back')} onClick={back}>
        <ArrowLeft />
      </button>
      <MatchActions m={m} title={tabTitle} chatting={chatting} />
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
            <h1 className="sr">{tr('Details')}</h1>
            <div className="match-details">
              <div className="stack">
                {!sealed && !m.imported && !m.score && <People m={m} />}
                {sealed ? next : <Reserves m={m} />}
                {reply}
                <ReactionBar m={m} />
              </div>
              <div className="stack">
                <section className="card stack">
                  <h2>
                    <CalendarDays />
                    {tr('Booking')}
                  </h2>
                  <p>
                    {[m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}
                    <br />
                    {phrase('{0} · {1}', dayTitle(m.day), courtHours(m, true))}
                    <br />
                    {phrase('{0} min · Added by {1}', m.minutes, <PlayerLink id={m.by} />)}
                  </p>
                  {!sealed && !m.score && !checkLineup && !score && (
                    <button type="button" className="btn soft" onClick={() => go(page + '/score')}>
                      {tr('Score')}
                    </button>
                  )}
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
                            tr('Remove the result'),
                            tr('Remove this result?') +
                              ' ' +
                              tr(
                                '{0} goes for good. The table, streaks, badges and score calls are worked out again without it.',
                                m.score!.sets.map((set) => set.join('–')).join(', '),
                              ) +
                              ' ' +
                              tr('Everyone gets an alert.'),
                            true,
                            tr('Keep it'),
                            'compact',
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

                {m.session && (
                  <button className="btn soft" onClick={() => go('match/' + m.session!.other)}>
                    {tr('View match')} · {m.session.label}
                  </button>
                )}
                {!sealed && m.records.length > 0 && (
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
                {m.score && <Review m={m} details />}
                {!sealed && !m.score && full && m.paired && <Teams m={m} />}
                {!m.score && !full && <RotationBox m={m} />}
                {!room && <ChatPreview m={m} />}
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
                  watched(sealed)
                  show(sealed.id)
                }}
              >
                {tr('Just tell me')}
              </button>
            </div>
          </>
        ) : (
          <>
            <MatchHook m={m} wide={wide} />
            {!choosing && next && <div className="match-primary">{next}</div>}
            {checkLineup &&
              (admin ? (
                <button className="btn primary" onClick={() => go(page)}>
                  {tr('Who played?')}
                </button>
              ) : (
                <Played m={m} />
              ))}
            {showSides && (
              <div className="match-corner">
                <CourtScene m={m} corner />
              </div>
            )}
            <div className="match-main match-stage">
              <div className="match-primary-lane">
                {!showSides && (
                  <div className="night-match-plate">
                    <CourtScene m={m} tall />
                  </div>
                )}
                {!room && <ChatPreview m={m} />}
                {m.paired && full && !m.score && <Teams m={m} spotlight />}
                {!choosing && m.score && <Review m={m} />}
                {!m.score && <ReactionBar m={m} />}
                {future && m.paired && full && !m.imported && <CallLink m={m} />}
              </div>
              <div className="match-secondary">
                {m.score && <ReactionBar m={m} compact />}
                {!m.imported && !m.score && <People m={m} />}
                {(!canAnswer || choosing) &&
                  (m.paired || !future || !(full || extra) || !!canLock || !!choose || choosing) &&
                  reply}
                <Reserves m={m} />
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
                    {!m.score && <RunWatch match={m} />}
                    {!future && !m.imported && <CallLink m={m} />}
                    {future && <Review m={m} />}
                    {!future && !m.score && !mine && <Review m={m} />}
                  </>
                )}
                {settled && (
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
                    <span className="sr">{tr('Details')} · </span>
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
                {settled && full && m.paired && <RunWatch match={m} />}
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
