import { useState, useEffect, useRef, type ReactNode } from 'react'
import {
  CalendarDays,
  Check,
  ChevronLeft,
  Clock3,
  Download,
  Gavel,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Share2,
  Shuffle,
  Target,
  Timer,
  Users,
} from 'lucide-react'
import {
  type Game,
  type Score,
  finalResult,
  counts,
  confirmed,
  due,
  player,
  localTime,
  shift,
  clockLabel,
  pretty,
  name,
  names,
  startLabel,
  HOUR,
  REVIEW_HOURS,
  resultTime,
  hasFour,
} from './display'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { Stack } from './ui'
import { phrase, tr } from './language'
import { NightCourt } from './NightCourt'
import { Row } from './FirstHome'
import { useNight, CourtScene } from './NightHero'
import { useWidth } from './useWidth'
import { useClub } from './context'
import { Finish } from './Finish'
import { begin } from './set-pad'
import { SetBoard } from './ScorePad'
import { round } from '../shared/play'
import { predictPoints } from '../shared/stats'
import './score-review.css'

export function ScorePage({
  m,
  children,
  title,
  intro,
  foot,
  aside,
  share,
  kind = '',
  back,
}: {
  m: Game
  children: ReactNode
  title: ReactNode
  intro?: ReactNode
  foot?: ReactNode
  aside?: ReactNode
  share?: boolean
  kind?: string
  back?: () => void
}) {
  const { go, status } = useClub()
  return (
    <section className={'book-end ' + kind}>
      <div className="set-top">
        <button type="button" aria-label={tr('Back')} onClick={back ?? (() => go('match/' + m.id))}>
          <ChevronLeft />
        </button>
        <b>
          {pretty(m.day)}, {startLabel(m)}
        </b>
        {share && (
          <button
            type="button"
            className="proof"
            aria-label={tr('Send the proof')}
            onClick={() => go('match/' + m.id + '/share')}
          >
            <Share2 />
          </button>
        )}
      </div>
      <div className="score-split">
        <div className="score-welcome">
          <h1 className="night-title">{title}</h1>
          {intro && <p className="night-lead">{intro}</p>}
          {status === 'offline' && (
            <p role="status">{tr('Reconnecting. Recent changes may be missing.')}</p>
          )}
          {aside}
        </div>
        <div className="score-main">{children}</div>
      </div>
      {foot && <div className="score-foot">{foot}</div>}
    </section>
  )
}
export function PaintedResult({
  m,
  score,
  slots = m.slots,
}: {
  m: Game
  score?: Score
  slots?: string[]
}) {
  const { g } = useClub()
  return (
    <div className="recap-court">
      {(score ?? m.score) && <span className="sr-only">{scoreWords((score ?? m.score)!)}</span>}
      <NightCourt
        camera="side"
        layout="wall"
        players={slots.map((id) => player(g, id))}
        turf={m.score && !score ? 'pink' : 'blue'}
        moment={m.score && !score ? 'five' : 'court'}
        scale={1.9}
        paint={score || m.score ? counts((score ?? m.score)!).sets : undefined}
      />
    </div>
  )
}

function Votes({ m, yes }: { m: Game; yes: string[] }) {
  const { me } = useClub()
  const [known, know] = useState(() => new Set(yes))
  const fresh = yes.filter((id) => !known.has(id))
  useEffect(() => {
    if (!fresh.length) return
    const tick = setTimeout(() => know(new Set(yes)), 380)
    return () => clearTimeout(tick)
  }, [yes.join()])
  return (
    <div className="score-stamps" aria-live="polite">
      {m.slots.map((id) => {
        const agreed = yes.includes(id)
        return (
          <div key={id} data-agreed={agreed}>
            <PlayerLink id={id} size={70} faceOnly showForm />
            <span>{id === me ? tr('You') : <PlayerLink id={id} />}</span>
            {agreed && <b className={fresh.includes(id) ? 'fresh' : ''}>{tr('Agreed')}</b>}
          </div>
        )
      })}
    </div>
  )
}
export function Countdown({ m }: { m: Game }) {
  const { now } = useClub()
  if (m.review?.change)
    return (
      <div className="approve-countdown">
        <span>
          <Pause />
        </span>
        <div>
          <b>{tr('The clock’s stopped')}</b>
          <p>{tr('Nothing counts until all four pick the same score.')}</p>
        </div>
      </div>
    )
  const deadline = due(m)
  const { day } = localTime(deadline, m.timeZone)
  const today = localTime(now, m.timeZone).day
  const time = clockLabel(deadline, m.timeZone)
  const left = Math.max(0, deadline - now)
  const hours = Math.floor(left / HOUR)
  const minutes = Math.max(1, Math.floor(left / 60000))
  return (
    <div className="approve-countdown">
      <span aria-hidden="true">
        <svg viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="20" />
          <circle
            cx="23"
            cy="23"
            r="20"
            pathLength="100"
            strokeDasharray={Math.min(100, (left * 100) / (HOUR * REVIEW_HOURS)) + ' 100'}
          />
        </svg>
        {hours || minutes}
      </span>
      <div>
        <b>{day === shift(today, 1) ? tr('Counts at {0} tomorrow', time) : tr('Counts at {0}', time)}</b>
        <p>
          {hours > 1
            ? tr('Sooner if everyone agrees. {0} hours left.', hours)
            : hours
              ? tr('Sooner if everyone agrees. One hour left.')
              : minutes === 1
                ? tr('One minute left.')
                : tr('About {0} minutes from now', minutes)}
        </p>
      </div>
    </div>
  )
}

export const scoreWords = (s: Score) => s.sets.map((pair) => pair.join('–')).join(', ')
export function difference(scores: Score[], i: number) {
  const [a, b] = scores
  return (
    !!(a && b) &&
    (a.sets[i]?.join() !== b.sets[i]?.join() ||
      (i === 2 && a.tiebreak !== b.tiebreak) ||
      (i === a.sets.length - 1 && a.timed !== b.timed))
  )
}
export function shortChoice(scores: Score[], i: number) {
  const changed = scores[i].sets.filter((_, set) => difference(scores, set))
  return changed.length === 1 ? changed[0].join('–') : scoreWords(scores[i])
}

export function Versions({
  m,
  options,
  on,
  select,
}: {
  m: Game
  options: Score[]
  on?: number
  select?: (i: number) => void
}) {
  const { g } = useClub()
  const votes = [m.review, m.review?.change]
  const size = Math.max(...options.map((s) => s.sets.length))
  const group = useRef<HTMLDivElement>(null)
  return (
    <div
      className="both-scores"
      ref={group}
      role={select ? 'radiogroup' : 'group'}
      aria-label={tr('Which score is right?')}
    >
      {options.map((s, i) => {
        const who = votes[i]?.by
        const yes = votes[i]?.approved ?? []
        const content = (
          <>
            <span className="score-source">
              {who ? (
                <>
                  <Stack g={g} list={[who]} size={30} />
                  {tr('{0} says', name(g, who))}
                </>
              ) : (
                tr('Final score')
              )}
            </span>
            {Array.from({ length: size }, (_, j) => (
              <span key={j} className={difference(options, j) ? 'at-issue' : 'shared-set'}>
                <small>{tr('Set {0}', j + 1)}</small>
                <b>{s.sets[j]?.join('–') ?? '–'}</b>
              </span>
            ))}
            {s.tiebreak && <small>{tr('Super tie-break')}</small>}
            {s.timed && <small>{tr('Timed finish')}</small>}
            <span className="score-votes">
              {yes.length > 0 && <Stack g={g} list={yes} size={26} />} {tr('{0} of 4', yes.length)}
              {on === i && <Check size={18} />}
            </span>
          </>
        )
        return (
          <div key={i} className="score-version">
            {select ? (
              <button
                type="button"
                role="radio"
                aria-checked={i === on}
                tabIndex={(on ?? 0) === i ? 0 : -1}
                onClick={() => select(i)}
                onKeyDown={(e) => {
                  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return
                  e.preventDefault()
                  const next = (i + 1) % options.length
                  select(next)
                  group.current?.querySelectorAll<HTMLButtonElement>('[role=radio]')[next]?.focus()
                }}
              >
                {content}
              </button>
            ) : (
              <div>{content}</div>
            )}
            {yes.length > 0 && (
              <div className="vote-names">
                {yes.map((id) => (
                  <PlayerLink key={id} id={id} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function BothScores({ m }: { m: Game }) {
  const { me, admin, g, busy, move, status, demo } = useClub()
  const r = m.review!,
    ch = r.change!
  const scores = [m.score!, ch.score]
  const voted = ch.approved.includes(me) ? 1 : r.approved.includes(me) ? 0 : undefined
  const [selection, select] = useState<number>()
  const choice = selection ?? voted
  const mine = m.slots.includes(me)
  const stuck = ch.approved.length === 2 && r.approved.length === 2
  const equalFirst =
    scores.every((s) => s.sets.length === 3) && !difference(scores, 0) && !difference(scores, 1)
  const title =
    !mine && !admin
      ? tr('They can’t agree.')
      : stuck
        ? tr('Two each. Again.')
        : voted !== undefined
          ? tr('Two scores. One match.')
          : tr('One of these is right.')
  const intro =
    !mine && !admin
      ? tr('The four who played have to pick one. Everyone else waits.')
      : stuck
        ? phrase('{0} can settle it.', <PlayerLink id={g.owner} />)
        : voted !== undefined
          ? tr(
              'You’ve said it was {0}. It counts when all four pick the same one.',
              shortChoice(scores, voted),
            )
          : equalFirst
            ? tr('They match until the third set.')
            : undefined
  const route = 'match/' + m.id + '/'
  return (
    <ScorePage
      m={m}
      title={title}
      intro={intro}
      kind="score-compare"
      aside={
        <>
          <p className="choice-teams">
            {tr('{0} vs {1}', names(g, m.slots.slice(0, 2)), names(g, m.slots.slice(2)))}
          </p>
          <Versions m={m} options={scores} on={choice} select={mine ? select : undefined} />
        </>
      }
      foot={
        mine && (
          <button
            type="button"
            className="btn primary tall"
            disabled={busy || status === 'offline' || choice === undefined || choice === voted}
            onClick={() =>
              move(
                { type: 'approve', game: m.id, round: round(m), change: choice === 1 },
                tr('Vote saved'),
              ).then((ok) => {
                if (ok) select(undefined)
              })
            }
          >
            {choice === undefined
              ? tr('Press the right one')
              : tr('It was {0}', shortChoice(scores, choice))}
          </button>
        )
      }
    >
      <Countdown m={m} />
      <div className="night-panel flush">
        {mine && (
          <Row
            icon={Pencil}
            title={tr('Neither’s right')}
            detail={tr('Put in what it really was')}
            to={route + 'correct'}
          />
        )}
        {admin && <Row icon={Gavel} title={tr('Settle it')} to={route + 'ruling'} />}
        {g.settings.chat && <Row icon={MessageCircle} title={tr('Talk it out')} to={'chat/' + m.id} />}
      </div>
      {demo && (
        <button type="button" className="btn soft" onClick={() => demo('approve', m.id)}>
          {tr('Demo · Agree on {0}', tr('correction'))}
        </button>
      )}
    </ScorePage>
  )
}

function VotePage({ m }: { m: Game }) {
  const { g, me, status, busy, go, move, demo, now } = useClub()
  const review = m.review!
  const mine = m.slots.includes(me)
  const yes = review.approved
  const waiting = m.slots.filter((id) => !yes.includes(id) && !player(g, id)?.retired)
  const replied = yes.includes(me)
  const canVote = mine && !replied
  const first = replied && review.by === me && yes.length === 1
  const last = replied && waiting.length === 1
  const text = scoreWords(m.score!)
  const only = last ? name(g, waiting[0]) : ''
  const title = !mine
    ? tr('{0}. Probably.', text)
    : first
      ? tr('Sent. Three to check it.')
      : last
        ? tr('Just {0} to go.', only)
        : canVote
          ? tr('{0}. Is that right?', text)
          : tr('Nobody’s arguing.')
  const intro = !mine
    ? tr('The four who played are checking it. It isn’t final yet.')
    : first
      ? tr('Sending it counts as your yes. The others have been told.')
      : last
        ? tr('{0} can agree, or say it was different.', only)
        : canVote
          ? phrase(
              '{0} added it at {1}.',
              <PlayerLink id={review.by} />,
              clockLabel(review.at, m.timeZone),
            )
          : phrase('{0} haven’t answered. It counts without them.', names(g, waiting))
  const correct = () => go('match/' + m.id + '/correct')
  return (
    <ScorePage
      m={m}
      title={title}
      intro={intro}
      aside={<PaintedResult m={m} />}
      foot={
        canVote ? (
          <>
            <button
              type="button"
              className="btn tall primary"
              disabled={busy || status === 'offline' || confirmed(m, now)}
              onClick={() =>
                move({ type: 'approve', game: m.id, change: false, round: round(m) }, tr('Vote saved'))
              }
            >
              {tr('That’s right')}
            </button>
            <button type="button" className="btn tall soft" onClick={correct}>
              {tr('No, it wasn’t')}
            </button>
          </>
        ) : g.settings.chat ? (
          <button type="button" className="btn tall soft" onClick={() => go('chat/' + m.id)}>
            <MessageCircle />
            {tr('Say something in the chat')}
          </button>
        ) : null
      }
    >
      {!first && <SetBoard slots={m.slots} pad={begin(m.score, true)} />}
      <div className="yes-box">
        <Votes m={m} yes={yes} />
        <Countdown m={m} />
      </div>

      <div className="night-panel flush">
        {replied && (
          <Row
            icon={Pencil}
            title={tr('Change it')}
            detail={tr('Not final yet, so no stats have moved')}
            tap={correct}
          />
        )}
        {m.cup && me === g.owner && (
          <Row icon={Gavel} title={tr('Settle it')} to={'match/' + m.id + '/ruling'} />
        )}
      </div>
      {demo && (
        <button type="button" className="btn soft" onClick={() => demo('approve', m.id)}>
          {tr('Demo · Agree on {0}', tr('score'))}
        </button>
      )}
    </ScorePage>
  )
}
function Final({ m }: { m: Game }) {
  const { g, me, go } = useClub()
  const [again, show] = useState(false)
  const { score, slots } = finalResult(m.slots, m.score!)
  const r = m.review
  const result = counts(score)
  const won = result.winner
  const winners = slots.slice(0, 2)
  const together = winners.includes(me)
    ? tr('You and {0}', name(g, winners.find((x) => x !== me)!))
    : tr('{0} and {1}', name(g, winners[0]), name(g, winners[1]))
  const hi = Math.max(...result.sets),
    lo = Math.min(...result.sets)
  const title =
    won < 0
      ? hi
        ? tr('A set each. Nobody won.')
        : tr('A draw. Dead level.')
      : score.tiebreak
        ? tr('{0}, on a super tie-break.', together)
        : hi === 2 && lo === 1
          ? tr('{0} won, two sets to one.', together)
          : phrase(
              '{0} won, {1}.',
              together,
              score.sets.flatMap((set, i) => [
                i ? ', ' : '',
                <span key={i} className="set-total">
                  {set.join('–')}
                </span>,
              ]),
            )
  const settled = !!r?.settledByOrganiser
  const by = m.imported
    ? tr('Added from the squad’s old results')
    : settled
      ? phrase('{0} settled it as organiser', <PlayerLink id={r!.by} />)
      : r?.acceptedAt
        ? tr('All four agreed')
        : tr('Nobody argued for 12 hours')
  const time = m.imported ? m.starts : resultTime(m)
  const right = Object.keys(m.predictions).filter((id) => predictPoints(m, m.predictions[id]) === 5)
  return (
    <ScorePage
      m={m}
      kind="score-recap"
      title={title}
      share
      aside={<PaintedResult m={m} score={score} slots={slots} />}
      foot={
        <button className="btn primary tall" onClick={() => go('rematch/' + m.id)}>
          <CalendarDays />
          {tr('Same again?')}
        </button>
      }
    >
      <SetBoard slots={slots} pad={begin(score, true)} />
      {score.tiebreak && (
        <p>{tr('The last one’s a super tie-break, in points. It doesn’t count as games.')}</p>
      )}
      {score.timed && <p>{tr('Timed finish')}</p>}
      <div className="night-panel flush">
        <Row
          icon={m.imported ? Download : settled ? Gavel : r?.acceptedAt ? Check : Timer}
          title={by}
          detail={pretty(localTime(time, m.timeZone).day) + ', ' + clockLabel(time, m.timeZone)}
        />
        {right.map((id) => (
          <Row
            key={id}
            icon={Target}
            title={tr('{0} called it, {1} exactly', name(g, id), result.sets.join('–'))}
            detail={tr('Five points')}
            to={'player/' + id}
          />
        ))}
        {g.settings.chat && (
          <Row
            icon={MessageCircle}
            title={tr('What everybody said')}
            detail={tr('Including the excuses')}
            to={'chat/' + m.id}
          />
        )}
        {m.slots.includes(me) && !m.imported && (
          <Row icon={Play} title={tr('Watch the result again')} tap={() => show(true)} />
        )}
        {m.cup && me === g.owner && (
          <Row icon={Gavel} title={tr('Settle it')} to={'match/' + m.id + '/ruling'} />
        )}
      </div>
      {again && <Finish game={m} more={0} close={() => show(false)} />}
    </ScorePage>
  )
}
export function ScoreReview({ m }: { m: Game }) {
  const { now } = useClub()
  if (confirmed(m, now) || !m.review) return <Final m={m} />
  return m.review.change ? <BothScores m={m} /> : <VotePage m={m} />
}

export function ScoreWait({ m }: { m: Game }) {
  const { now, demo, go } = useClub()
  const { canLock, choose, action } = useNight(m)
  const wide = useWidth(700)
  const needsTeams = !hasFour(m) || !m.paired
  const future = now < m.starts
  const title = needsTeams
    ? tr('Who’s with who?')
    : future
      ? tr('Play first. Score after.')
      : tr('Over to those four.')
  const intro = needsTeams
    ? tr('The score needs two pairs.')
    : future
      ? tr('You can add it from {0} on {1}, once you’ve started.', startLabel(m), pretty(m.day, true))
      : phrase(
          '{0} can add the score. You’ll see it here.',
          <PlayerNames ids={m.slots} separator=", " />,
        )
  return (
    <ScorePage
      m={m}
      title={title}
      intro={intro}
      kind={wide ? 'score-wait with-rail' : 'score-wait'}
      aside={
        <div className="recap-court" data-tall={!wide && !needsTeams}>
          <CourtScene m={m} scoreView={wide ? 'corner' : needsTeams ? 'side' : 'tall'} />
        </div>
      }
      foot={
        canLock || choose ? (
          <button className="btn primary tall" onClick={() => go('match/' + m.id + '/pick')}>
            <Shuffle />
            {choose ? tr('Draw the teams') : action}
          </button>
        ) : (
          <button className="btn soft tall" onClick={() => go('match/' + m.id)}>
            <Clock3 />
            {tr('Back to the match')}
          </button>
        )
      }
    >
      {choose && (
        <div className="night-panel flush">
          <Row
            icon={Users}
            title={tr('Set the pairs yourselves')}
            detail={tr('If you’ve already sorted it out')}
            to={'match/' + m.id + '/manual'}
          />
        </div>
      )}
      {demo && !needsTeams && future && (
        <button className="btn soft" onClick={() => demo('play', m.id)}>
          {tr('Demo · Skip to scoring')}
        </button>
      )}
    </ScorePage>
  )
}
