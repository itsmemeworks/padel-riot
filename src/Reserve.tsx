import { useState } from 'react'
import { ArrowRightLeft, ChevronRight, Clock3 } from 'lucide-react'
import { useClub } from './context'
import { type Game, type Substitution, type ID, active, hasFour, name, player } from './display'
import { benchWatch, closes, canSwap, pendingSwap, reserveTurn } from '../shared/standby'
import { tr, phrase } from './language'
import { PlayerLink } from './PlayerLink'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { useWidth } from './useWidth'
import { BenchFaces, NightBack, TurnTime, useGameTime, wallTime } from './BenchParts'
import { Nudge } from './MatchActions'

const reasons = () => ({ injury: tr('Hurt'), delay: tr('Running late'), absent: tr('No-show') })
export function SwapLabel({ change }: { change: Substitution }) {
  return (
    <div className="stack">
      <b>
        <PlayerLink id={change.from} /> → <PlayerLink id={change.to} />
      </b>
      <small>
        {reasons()[change.reason]} · <PlayerLink id={change.by} />
        {change.confirmedBy && (
          <>
            {' '}
            · <PlayerLink id={change.confirmedBy} /> ✓
          </>
        )}
      </small>
    </div>
  )
}
function replacement(m: Game, me: ID) {
  return m.waiting.filter((id) => id !== me && m.answers[id] && !m.slots.includes(id))
}

function SwapSheet({ m, close }: { m: Game; close: () => void }) {
  const { me, admin, g, busy, move, now, status } = useClub()
  const asked = m.swap
  const moment = useGameTime(now, !!asked || canSwap(m, now))
  const pending = pendingSwap(m, moment)
  const [form, reset] = useState<string>()
  const [from, setFrom] = useState<ID>('')
  const [to, setTo] = useState<ID>('')
  const [reason, why] = useState<Substitution['reason']>('injury')
  const allowed = admin || m.slots.includes(me)
  const seats = m.slots.map((id, i) => id || m.records.findLast((r) => r.four[i])?.four[i] || '')
  const people = seats.flatMap((id) => player(g, id) ?? [])
  const choices = replacement(m, me).filter((id) => !player(g, id)?.retired && id !== from)
  const first = to || choices[0]
  const disabled = busy || status === 'offline'
  if (pending) {
    const canCancel = allowed || pending.by === me || pending.to === me
    return (
      <NightSheet
        close={close}
        title={tr('Waiting for {0}', name(g, pending.to))}
        foot={
          canCancel && (
            <button
              className="btn soft"
              disabled={disabled}
              onClick={async () => {
                if (await move({ type: 'confirmSwap', game: m.id, request: pending.id, accept: false }))
                  close()
              }}
            >
              {pending.by === me ? tr('Take it back') : tr('Decline')}
            </button>
          )
        }
      >
        <SwapLabel change={pending} />
        <TurnTime
          now={moment}
          zone={m.timeZone}
          clock={{ until: Math.min(pending.at + 600000, m.starts + m.minutes * 60000) }}
          title={tr('Left to say yes')}
        />
        <p>
          {tr('Only the named reserve can confirm.')} {tr('Previous predictions will be void.')}
        </p>
      </NightSheet>
    )
  }
  if (asked?.confirmedBy || !canSwap(m, moment) || !allowed || !choices.length)
    return (
      <NightSheet close={close} title={tr('Substitution')}>
        {asked?.confirmedBy ? (
          <SwapLabel change={asked} />
        ) : (
          <p>{tr('A substitution is unavailable.')}</p>
        )}
      </NightSheet>
    )
  if (asked && form !== asked.id)
    return (
      <NightSheet
        close={close}
        title={tr('{0} didn’t answer', name(g, asked.to))}
        foot={
          <button className="btn primary" onClick={() => reset(asked.id)}>
            {tr('Ask someone else')}
          </button>
        }
      >
        <SwapLabel change={asked} />
        <p>{tr('Nothing’s changed.')}</p>
      </NightSheet>
    )
  const enabled =
    !disabled && first && choices.includes(first) && from && from !== me && seats.includes(from)
  return (
    <NightSheet
      kind="stand-in"
      close={close}
      title={tr('Who can’t play?')}
      foot={
        <button
          className="btn primary"
          disabled={!enabled}
          onClick={async () => {
            if (!enabled) return
            await move({ type: 'swap', game: m.id, seat: seats.indexOf(from), to: first, reason })
          }}
        >
          <ArrowRightLeft />
          {tr('Ask {0}', name(g, first))}
        </button>
      }
    >
      <BenchFaces
        radio
        title={tr('Who can’t play?')}
        people={people}
        picked={[from]}
        disabled={(id) => id === me || disabled}
        select={setFrom}
      />
      <h3>{tr('What happened?')}</h3>
      <div className="bench-why" role="group" aria-label={tr('What happened?')}>
        {(Object.keys(reasons()) as Substitution['reason'][]).map((id) => (
          <button key={id} type="button" aria-pressed={reason === id} onClick={() => why(id)}>
            {reasons()[id]}
          </button>
        ))}
      </div>
      <h3>{tr('Who’s coming on?')}</h3>
      <div className="bench-list">
        {choices.map((id, i) => (
          <div key={id}>
            <PlayerLink id={id} size={38} />
            <button
              type="button"
              className="btn soft compact"
              aria-pressed={id === first}
              aria-label={tr('Choose {0}', name(g, id))}
              onClick={() => setTo(id)}
            >
              {i === 0 ? tr('First in line') : tr('Reserve')} {id === first ? '✓' : ''}
            </button>
          </div>
        ))}
      </div>
      <small>
        {m.starts + m.minutes * 60000 - moment < 600000
          ? tr(
              '{0} has until the match ends. One swap a match. The others keep their places. Every score call is wiped if the swap goes through.',
              name(g, first),
            )
          : tr(
              '{0} has ten minutes to answer. One swap a match. The others keep their places. Every score call is wiped if the swap goes through.',
              name(g, first),
            )}
      </small>
    </NightSheet>
  )
}

export function Reserves({ m }: { m: Game }) {
  const { me, admin, now, go, g } = useClub()
  const [opened, set] = useState(false)
  if (m.cancelled || m.score) return null
  const offered = pendingSwap(m, now)
  const bench = !!m.reserve && !m.slots.includes(me) && m.waiting.includes(me)
  const ready = canSwap(m, now) && (admin || m.slots.includes(me)) && replacement(m, me).length > 0
  const mine = bench && reserveTurn(m, now, me).current
  const ask = offered?.to === me
  const show = offered || ready || m.swap?.confirmedBy
  const seat = bench && now < closes(m) && !m.reserve?.passed?.includes(me)
  const watch = admin && m.reserve && now < closes(m)
  if (!show && !seat && !watch && !opened) return null
  const route = () => go('match/' + m.id + '/reserve')
  return (
    <>
      {show && !ask && (
        <button className="night-panel bench-open" onClick={() => set(true)}>
          <ArrowRightLeft />
          {offered
            ? tr('Waiting for {0}', name(g, offered.to))
            : m.swap?.confirmedBy
              ? tr('{0}’s on for {1}.', name(g, m.swap.to), name(g, m.swap.from))
              : tr('Someone can’t play')}
          <ChevronRight />
        </button>
      )}
      {opened && <SwapSheet m={m} close={() => set(false)} />}
      {(seat || watch) && !mine && (
        <button className="night-panel bench-open" onClick={route}>
          <Clock3 />
          {seat
            ? m.reserve?.willing.includes(me)
              ? tr('You’re on call.')
              : tr('Want to be on call?')
            : tr('Who gets asked, in order')}
          <ChevronRight />
        </button>
      )}
    </>
  )
}

export function ReserveDesk({ m }: { m: Game }) {
  const { g, admin, me, go, now, status, busy, move } = useClub()
  const moment = useGameTime(now, !!m.reserve || !!m.swap)
  const wide = useWidth(760)
  const [before] = useState(() =>
    m.reserve?.offer ? { seat: m.slots.indexOf(''), key: m.reserve.offer.key } : undefined,
  )
  const offered = pendingSwap(m, now)
  const called = offered?.to === me && !m.slots.includes(me) ? offered : undefined
  const done = m.swap?.confirmedBy && m.swap.to === me ? m.swap : undefined
  const swapUntil = called ? Math.min(called.at + 600000, m.starts + m.minutes * 60000) : 0
  const watch = benchWatch(m, now, me, admin, g.settings.timeZone)
  const plan = m.reserve
  const eligible = !!plan && m.waiting.includes(me) && !m.slots.includes(me) && !m.cancelled && !m.score
  const live = eligible ? reserveTurn(m, now, me) : undefined
  const out = !!plan?.passed?.includes(me)
  const cut = !!watch && moment >= watch.cutoff
  const take = out || cut ? undefined : live?.current
  const joined = eligible && !!plan?.willing.includes(me)
  const filled =
    before && before.seat >= 0 && m.slots[before.seat] && before.key !== plan?.offer?.key
      ? m.slots[before.seat]
      : undefined
  const current = watch?.holder
  const clock = called ? { until: swapUntil } : take || admin ? watch?.clock : undefined
  const stopped = !!clock?.stop && !!clock.resume && moment >= clock.stop && moment < clock.resume
  const late = !!clock && moment >= clock.until
  const locked = busy || late || status === 'offline'
  const order = watch?.order ?? []
  const court = m.slots.map((id, i) => (i === called?.seat ? null : player(g, id)))
  const path = 'match/' + m.id
  const back = () => go(path)
  const full = hasFour(m)
  const first = watch?.former
  const free = m.slots.includes('') && !m.waiting.length
  const entry = eligible && !out && !cut
  const swapAnswer = async (accept: boolean) => {
    if (!called || locked) return
    if (await move({ type: 'confirmSwap', game: m.id, request: called.id, accept })) if (!accept) back()
  }
  const watching = !!current && current !== me && admin && !cut && !out && !filled
  const heading = called
    ? tr('Can you step in for {0}?', name(g, called.from))
    : done
      ? tr('{0}’s on for {1}.', name(g, me), name(g, done.from))
      : filled && filled !== me
        ? tr('{0} got there first.', name(g, filled))
        : cut
          ? tr('Too late to swap.')
          : out
            ? tr('Your reserve window has closed.')
            : watching && first
              ? tr('{0}’s out. {1}’s been asked.', name(g, first), name(g, current))
              : stopped
                ? tr('Sleep on it.')
                : take?.shared
                  ? tr('First to press it plays.')
                  : take
                    ? first
                      ? tr('{0}’s out. Want in?', name(g, first))
                      : tr('Open spot')
                    : live?.waiting
                      ? tr('You missed your turn.')
                      : free
                        ? tr('Nobody on the bench.')
                        : entry
                          ? joined
                            ? tr('You’re on call.')
                            : tr('Want to be on call?')
                          : watch
                            ? tr('Who gets asked, in order')
                            : tr('That place has gone.')
  const intro = called
    ? phrase(
        '{0} asked you to replace {1}.',
        <PlayerLink id={called.by} />,
        <PlayerLink id={called.from} />,
      )
    : done
      ? tr('Every score call made for the old four has been wiped.')
      : filled && filled !== me
        ? tr('The place has gone. You’re still in reserve if anyone else drops out.')
        : cut || out
          ? tr('Your reserve window has closed.')
          : take?.shared
            ? tr('Everyone’s had a turn, so it’s open to all of you.')
            : take && stopped
              ? tr('It’s your place to take, and the clock’s asleep too.')
              : take
                ? order[0] === me
                  ? tr('You’re first reserve, so it’s yours to take.')
                  : tr('It’s your turn.')
                : live?.waiting
                  ? current
                    ? tr(
                        '{0}’s being asked now. If nobody takes it, it opens up to everyone, you included.',
                        name(g, current),
                      )
                    : tr('You get another chance if nobody takes it.')
                  : watching
                    ? tr('You can’t hurry it. If {0} passes, it moves on by itself.', name(g, current))
                    : free
                      ? tr('Nobody’s on standby. Your place stays open.')
                      : entry
                        ? joined
                          ? order[0] === me
                            ? tr('First in line. We’ll ask if anyone drops out.')
                            : tr('We’ll ask you in order if anyone drops out.')
                          : tr(
                              'Join standby for a timed offer. The clock pauses from 22:00 to 08:00 in squad time.',
                            )
                        : current
                          ? phrase('{0}’s turn', <PlayerLink inSentence id={current} />)
                          : watch?.shared
                            ? tr('No takers yet. First to accept gets the place.')
                            : null
  return (
    <section className="bench-page match-hub">
      <NightBack m={m} />
      <div className="bench-title" aria-live="polite">
        <h1 className="night-title">{heading}</h1>
        {intro && intro !== heading && <p>{intro}</p>}
      </div>
      <div className="bench-main">
        <div className="bench-courts">
          <NightCourt
            camera={wide ? 'corner' : 'side'}
            scale={2.1}
            moment="five"
            turf="blue"
            players={court}
            night={called || stopped ? true : undefined}
          />
        </div>
        <div className="bench-panel reserve-panel">
          <div className="bench-facts">
            {called && <b>{reasons()[called.reason]}</b>}
            {clock && (!cut || called) && !late && (!out || called) && (
              <TurnTime
                now={moment}
                zone={m.timeZone}
                clock={clock}
                mine={Boolean(take || called)}
                title={!take && current ? tr('{0}’s turn', name(g, current)) : tr('Left to say yes')}
                after={
                  take && watch?.next
                    ? tr(
                        'Until {0}. After that it’s {1}’s turn.',
                        wallTime(take.until, moment, m.timeZone),
                        name(g, watch.next),
                      )
                    : undefined
                }
              />
            )}
            {watch && !cut && !clock && (
              <b>{tr('Until {0}', wallTime(watch.cutoff, moment, m.timeZone))}</b>
            )}
            {live?.next && !cut && (
              <b>{tr('Next chance at {0}', wallTime(live.next, moment, m.timeZone))}</b>
            )}
            {late && (!cut || called) && <p role="status">{tr('Checking the latest…')}</p>}
            {called ? (
              <small>{tr('If you say yes, you take that spot and every score call is wiped.')}</small>
            ) : entry && take ? (
              <small>
                {tr(
                  'Saying no is final for this place. Missing your turn isn’t. The others keep their places and score calls are cleared.',
                )}
              </small>
            ) : null}
            {free && <Nudge m={m} vacancy />}
            {watch && !cut && wide && (
              <BenchOrder m={m} order={order} current={current} shared={!!watch.shared} />
            )}
          </div>
          <div className="bench-actions">
            {called ? (
              <>
                <button
                  className="btn primary tall"
                  disabled={locked}
                  onClick={() => void swapAnswer(true)}
                >
                  {tr('I’m on my way')}
                </button>
                <button className="btn soft" disabled={locked} onClick={() => void swapAnswer(false)}>
                  {tr('Can’t, sorry')}
                </button>
              </>
            ) : entry ? (
              <>
                {take && (
                  <>
                    <button
                      className="btn primary tall"
                      disabled={locked}
                      onClick={async () => {
                        if (await move({ type: 'acceptReserve', game: m.id, offer: take.key })) back()
                      }}
                    >
                      {tr('I’ll play')}
                    </button>
                  </>
                )}
                {!take && joined && full && m.paired && !m.imported && m.starts > moment && (
                  <button className="btn primary" onClick={() => go(path + '/call')}>
                    {tr('Call the score')}
                  </button>
                )}
                <button
                  className={'btn ' + (joined ? 'soft' : 'primary tall')}
                  disabled={locked}
                  onClick={async () => {
                    if ((await move({ type: 'standby', game: m.id, willing: !joined })) && joined) back()
                  }}
                >
                  {take ? tr('Not this one') : joined ? tr('Take me off call') : tr('Put me on call')}
                </button>
                {!joined && (
                  <button className="btn soft" onClick={back}>
                    {tr('No thanks')}
                  </button>
                )}
              </>
            ) : (
              <button className="btn primary" onClick={back}>
                {tr('Back to the match')}
              </button>
            )}
          </div>
          {watch && !cut && !wide && !take && (
            <BenchOrder m={m} order={order} current={current} shared={!!watch.shared} />
          )}
        </div>
      </div>
    </section>
  )
}
function BenchOrder({
  m,
  order,
  current,
  shared,
}: {
  m: Game
  order: ID[]
  current?: ID
  shared: boolean
}) {
  const { g } = useClub()
  const replies = m.waiting.length
    ? []
    : active(g)
        .filter((p) => m.answers[p.id] === undefined)
        .map((p) => p.id)
  const ids = Array.from(new Set([...order, ...m.waiting, ...replies]))
  if (!ids.length) return null
  return (
    <section className="night-panel bench-list">
      <h2>{tr('Who gets asked, in order')}</h2>
      {ids.map((id) => (
        <div key={id}>
          <PlayerLink id={id} size={38} />
          <small>
            {replies.includes(id)
              ? tr('No reply')
              : current === id
                ? tr('Being asked now')
                : !order.includes(id)
                  ? tr('Reserve')
                  : shared
                    ? tr('Can take it now')
                    : order[0] === id
                      ? tr('First in line')
                      : tr('On call')}
          </small>
        </div>
      ))}
    </section>
  )
}
