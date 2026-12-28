import { Fragment } from 'react'
import { CalendarSearch, Check, ChevronRight, Plus, Shuffle } from 'lucide-react'
import { useClub } from './context'
import { finalWords } from './final-words'
import {
  active,
  available,
  confirmed,
  hasTwoScores,
  counts,
  due,
  finalResult,
  hasFour,
  localTime,
  name,
  names,
  player,
  pretty,
  scoreLine,
  startLabel,
  type Game,
  type Score,
} from './display'
import { tr, phrase, locale } from './language'
import { onCourt } from './home-game'
import { word } from './DrawWords'
import { gameStage, needsAgreement } from './stage'
import { lineup, needsLineup, rotation } from '../shared/rotation'
import { round } from '../shared/play'
import { pendingSwap } from '../shared/standby'
import { unopened } from './matchReveal'
import { PlayerLink, PlayerNames } from './PlayerLink'
import { NightCourt } from './NightCourt'
import { RSVP, reserveLabel } from './Home'
import { YourTime } from './TimeZone'
import { courtLabel } from './display'
import { draft, draftKey } from './scoreDraft'

function headlineScore(score: Score, separator = '  ') {
  return scoreLine(score)
    .split('  ')
    .map((set, i) => (
      <Fragment key={i}>
        {i > 0 && separator}
        <span className="night-set">{set}</span>
      </Fragment>
    ))
}

export function useNight(m: Game) {
  const { g, me, now, admin, board } = useClub()
  const yes = available(g, m)
  const cap = m.secondCourt ? 8 : 4,
    filled = hasFour(m),
    asked = !m.slots.length
  const mine = m.slots.indexOf(me),
    playing = mine >= 0,
    part = playing && filled && m.paired ? m.slots[mine ^ 1] : undefined
  const moment = gameStage(g, m, me, now)
  const check = needsAgreement(m, me, now)
  const checkLineup = needsLineup(g, m, now)
  const canLock = asked && yes.length >= cap && (admin || m.answers[me] || m.by === me)
  const extra = asked && yes.length > cap
  const sealed = unopened(m, me, now)
  const choose = !sealed && filled && !m.paired && (admin || playing || me === m.by)
  const score = playing && m.paired && filled && now >= m.starts && !m.score
  const live = onCourt(m, now)
  const until = live
    ? tr('Until {0}', localTime(m.starts + m.minutes * 60000, m.timeZone).time)
    : undefined
  const held = score && !!board.passes && !!draft(draftKey(g.id, me, m))
  const closed = confirmed(m, now)
  const disputed = hasTwoScores(m, now)
  const opposition =
    m.paired && filled && playing ? m.slots.slice(mine < 2 ? 2 : 0, mine < 2 ? 4 : 2) : []
  const final = m.score && closed ? finalResult(m.slots, m.score) : undefined
  const result = m.score && counts(m.score).winner
  const won = closed && playing && result === Math.floor(mine / 2)
  const guide =
    extra && !m.secondCourt && !checkLineup && yes.length === 5
      ? lineup(g, m, false, false, now)
      : undefined
  const dueOut = guide && !guide.reason && guide.queue[0]
  const resting = dueOut && rotation(g, m.starts).find((p) => p.id === dueOut)
  // A Cup can put eligibility before rest order. Never claim the streak
  // caused the selection when that happened.
  const bench = resting && resting.run > 0 && { ...resting, byRun: !guide?.cup }
  const people = (sealed ? [] : asked ? yes : (final?.slots ?? m.slots)).map((id) => player(g, id))
  const unanswered = active(g).filter((p) => m.answers[p.id] === undefined && p.id !== me)
  const declined = active(g).filter((p) => m.answers[p.id] === false && p.id !== me)
  const reserve = reserveLabel(m, me)
  const sub = pendingSwap(m, now)
  const change = sub
    ? sub.to === me
      ? tr('Confirm substitution')
      : tr('Waiting for {0}', name(g, sub.to))
    : !m.score && !asked && !filled && !checkLineup
      ? tr('Replacement needed')
      : undefined
  const partner =
    part && !m.score && !sealed && m.starts > now ? tr('You’re with {0}.', name(g, part)) : undefined
  const voted = playing && m.review && !closed && !check
  const remaining = voted
    ? m.slots.filter(
        (id) =>
          !m.review!.approved.includes(id) &&
          !m.review!.change?.approved.includes(id) &&
          !player(g, id)?.retired,
      )
    : []
  const waiting = voted
    ? remaining.length
      ? tr(
          'Waiting for {0}',
          new Intl.ListFormat(locale(), { type: 'conjunction' }).format(
            remaining.map((id) => name(g, id)),
          ),
        )
      : tr('They can’t agree.')
    : undefined
  const headline =
    change ??
    waiting ??
    (live ? tr('On court. Phones away.') : undefined) ??
    reserve?.title ??
    (sealed ? (m.paired ? tr('The teams are out.') : tr('The draw’s done.')) : undefined) ??
    partner ??
    (m.score
      ? check && !disputed
        ? phrase('{0}. Is that right?', headlineScore(m.score, ', '))
        : won
          ? tr('You won.')
          : final
            ? headlineScore(final.score)
            : disputed
              ? check
                ? tr('Pick the right score')
                : tr('Two scores. One match.')
              : tr('Review the score')
      : checkLineup
        ? tr('Who played?')
        : score
          ? held
            ? tr('Your score’s waiting.')
            : tr('So, who won?')
          : m.day === localTime(now, m.timeZone).day
            ? tr('Today. {0}.', m.time)
            : m.paired
              ? tr('Teams')
              : filled
                ? tr('Four locked')
                : yes.length === 5 && cap === 4
                  ? tr('Five of you. Four places.')
                  : yes.length === 4 && cap === 4
                    ? tr('That’s four.')
                    : yes.length === 3 && cap === 4
                      ? m.answers[me] === false
                        ? tr('Still three.')
                        : tr('Three in. One more.')
                      : yes.length
                        ? tr('{0} in. {1} places.', yes.length, cap)
                        : tr('Can you play?'))
  const action = sealed
    ? tr('Watch the draw')
    : checkLineup
      ? tr('Who played?')
      : score
        ? held
          ? tr('Finish the score')
          : tr('Add the score')
        : canLock
          ? extra
            ? tr('Pick who sits out')
            : tr('Pick the four')
          : choose
            ? tr('Sort the teams')
            : tr('View match')
  return {
    moment,
    sealed,
    until,
    headline,
    change,
    partner,
    reserve,
    action,
    bench,
    extra,
    people,
    opposition,
    unanswered,
    declined,
    closed,
    disputed,
    final,
    score,
    held,
    check,
    choose,
    canLock,
    checkLineup,
    playing,
    part,
    yes,
    asked,
  }
}

export function CourtScene({
  m,
  tall = false,
  corner = false,
  scoreView,
}: {
  m: Game
  tall?: boolean
  corner?: boolean
  scoreView?: 'corner' | 'side' | 'tall'
}) {
  const { go } = useClub()
  const { people, extra, moment, checkLineup, final, disputed } = useNight(m)
  const atNet = tall && !m.paired && people.length >= 4
  const layout = m.score ? 'baseline' : extra || atNet ? 'net' : 'partners'
  const team = layout !== 'net' ? people.slice(0, 4) : people.slice(0, 10)
  if (layout === 'partners') while (team.length < 4) team.unshift(undefined)
  return (
    <NightCourt
      camera={scoreView ?? (tall ? 'tall' : corner ? 'corner' : 'side')}
      layout={layout}
      players={team}
      moment={scoreView ? 'court' : checkLineup ? 'find' : moment}
      night={scoreView ? true : undefined}
      turf={m.score && !tall ? 'pink' : undefined}
      open={() => go('match/' + m.id)}
      paint={m.score && !disputed ? counts(final?.score ?? m.score).sets : undefined}
      scale={corner ? 1.9 : 1.85}
    />
  )
}

export function MatchHook({
  m,
  home = false,
  wide = false,
}: {
  m: Game
  home?: boolean
  wide?: boolean
}) {
  const { g, me, now } = useClub()
  const { headline, bench, check, opposition, part, reserve, playing, final, change, until } =
    useNight(m)
  const settled = !home && final ? finalWords(m, g, me) : undefined
  const slots = final?.slots ?? m.slots
  const venue = [m.venue, courtLabel(g, m)].filter(Boolean).join(', ')
  const deadline = localTime(due(m), m.timeZone)
  const description = until ? (
    <>
      {' '}
      {until} · {venue}
    </>
  ) : settled ? (
    settled.by
  ) : (!home || check) && m.review && !m.review.change ? (
    <>
      {phrase('{0} added the score.', <PlayerLink id={m.review.by} />)}{' '}
      {tr('It counts once all four agree, or at {0}.', deadline.time + ' · ' + pretty(deadline.day))}
    </>
  ) : bench ? (
    bench.byRun ? (
      phrase(
        '{0}’s played {1} since a rest, so {2}’s due a rest.',
        <PlayerLink inSentence id={bench.id} />,
        word(bench.run).toLowerCase(),
        <PlayerLink inSentence id={bench.id} />,
      )
    ) : (
      phrase('{0}’s due a rest.', <PlayerLink inSentence id={bench.id} />)
    )
  ) : !home && part && !m.score && m.starts > now ? (
    tr('Calls close at {0} on {1}.', startLabel(m), pretty(m.day))
  ) : (
    <>
      {pretty(m.day, true)}, {startLabel(m)}. {venue}
      <YourTime b={m} />
    </>
  )
  return (
    <div className="night-hook">
      <h1 className={home ? 'night-shout' : 'night-title'}>
        {settled && wide
          ? settled.title
          : !home && m.score && !final && !check && !m.review?.change
            ? tr('Score posted')
            : !home && !change && !until && part && !m.score
              ? tr(
                  'You and {0}. {1} and {2}.',
                  name(g, part),
                  name(g, opposition[0]),
                  name(g, opposition[1]),
                )
              : !home && playing && hasFour(m) && !m.paired
                ? tr('You four. Who’s with who?')
                : headline}
      </h1>
      <div className="night-lead">
        {reserve && reserve.detail !== headline && <strong>{reserve.detail} </strong>}
        {description}
      </div>
      {!home && m.score && !(settled && wide) && (
        <div className="night-lead">
          <PlayerNames ids={slots.slice(0, 2)} /> · <PlayerNames ids={slots.slice(2)} />
        </div>
      )}
      {m.starts < now && !m.score && !m.paired && <small>{tr('Who played?')}</small>}
    </div>
  )
}
export function HomeCard({
  m,
  first = false,
  corner = false,
}: {
  m?: Game
  first?: boolean
  corner?: boolean
}) {
  const { go, games } = useClub()
  if (!m)
    return (
      <>
        <NightCourt
          camera={corner ? 'corner' : 'side'}
          moment="find"
          layout="partners"
          players={[null, null, null, null]}
          open={() => go('find')}
        />
        <button className="btn tall primary" onClick={() => go('find')}>
          <CalendarSearch />
          {tr('Find a night')}
        </button>
        <button className="btn tall soft" onClick={() => go('book')}>
          <Plus />
          {tr('I’ve got a court')}
        </button>
        {!!games.length && (
          <button className="plain" onClick={() => go('rematch/' + games[0].id)}>
            {tr('Plan a rematch')}
          </button>
        )}
      </>
    )
  return <NightAction m={m} first={first} corner={corner} />
}
function NightAction({ m, first, corner }: { m: Game; first: boolean; corner: boolean }) {
  const { go, me, g, move, now, busy, status } = useClub()
  const { action, check, canLock, choose, declined, unanswered, score, sealed } = useNight(m)
  const open = () => go('match/' + m.id)
  const answer =
    !sealed &&
    !m.score &&
    m.starts > now &&
    (m.answers[me] === undefined || (!canLock && !choose && !m.paired))
  const vote = round(m)
  return (
    <>
      <CourtScene m={m} corner={corner} />
      {check && !m.review?.change ? (
        <div className="night-choices">
          <button
            className="btn tall primary"
            aria-description={tr('Approve score')}
            disabled={busy || status === 'offline'}
            onClick={() =>
              move({ type: 'approve', game: m.id, change: false, round: vote }, tr('Vote saved'))
            }
          >
            <Check />
            {tr('That’s right')}
          </button>
          <button className="btn tall soft" onClick={() => go('match/' + m.id + '/correct')}>
            {tr('No, it wasn’t')}
          </button>
        </div>
      ) : answer ? (
        <div className="night-answer">
          <RSVP m={m} compact />
        </div>
      ) : (
        <button
          className="btn tall primary"
          onClick={() => go('match/' + m.id + (canLock || choose ? '/pick' : score ? '/score' : ''))}
        >
          {(canLock || choose) && <Shuffle />}
          {action}
        </button>
      )}
      {answer && (
        <small className="night-replies" aria-live="polite">
          {m.answers[me] === false ? (
            tr('Everyone’s been told you can’t make it.')
          ) : (
            <>
              {!!declined.length &&
                tr(
                  '{0} can’t.',
                  names(
                    g,
                    declined.map((p) => p.id),
                    ', ',
                  ),
                )}{' '}
              {!!unanswered.length &&
                tr(
                  'No reply yet from {0}.',
                  names(
                    g,
                    unanswered.map((p) => p.id),
                    ', ',
                  ),
                )}
            </>
          )}
        </small>
      )}
      {!first && (answer || action !== tr('View match') || check) && (
        <button className="night-context" onClick={open}>
          {tr('View match')}
          <ChevronRight size={17} />
        </button>
      )}
    </>
  )
}
