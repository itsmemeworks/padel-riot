import { useState } from 'react'
import { Clock3, UserRoundPlus } from 'lucide-react'
import { useClub } from './context'
import { type Game, type Substitution, clockLabel, name, pretty, localTime } from './display'
import { closes, canSwap, pendingSwap, reserveTurn } from '../shared/standby'
import { tr, phrase } from './language'
import { PlayerLink } from './PlayerLink'
import { Select } from './ui'

const reasons = () => ({ absent: tr('No-show'), delay: tr('Running late'), injury: tr('Injury') })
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
export function Reserves({ m }: { m: Game }) {
  const { me, admin, move, g, now, busy } = useClub()
  const [replacing, setSeat] = useState('')
  const [reserve, setReserve] = useState('')
  const [reason, why] = useState<Substitution['reason']>('absent')
  const plan = m.reserve
  const swap = pendingSwap(m, now)
  const valid = m.waiting.includes(me)
  const allowed = admin || m.slots.includes(me)
  const seats = m.slots.map((id, i) => [String(i), id] as const).filter(([, id]) => id !== me)
  const candidates = m.waiting.filter((id) => id !== me)
  if (m.cancelled || m.score) return null
  if (swap)
    return (
      <section className="card stack">
        <h2>
          <UserRoundPlus />
          {tr('Confirm substitution')}
        </h2>
        <SwapLabel change={swap} />
        <small>
          {tr('Only the named reserve can confirm.')} {tr('Previous predictions will be void.')}
        </small>
        <div className="button-row">
          {swap.to === me && (
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => move({ type: 'confirmSwap', game: m.id, request: swap.id, accept: true })}
            >
              {tr('Accept')}
            </button>
          )}
          {(allowed || swap.to === me) && (
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => move({ type: 'confirmSwap', game: m.id, request: swap.id, accept: false })}
            >
              {swap.by === me ? tr('Withdraw request') : tr('Decline')}
            </button>
          )}
        </div>
      </section>
    )
  if (canSwap(m, now) && candidates.length > 0 && allowed)
    return (
      <details className="card reserve-rules">
        <summary>{tr('Request substitution')}</summary>
        <div className="stack">
          <small>
            {tr('Only the named reserve can confirm.')} {tr('Previous predictions will be void.')}
          </small>
          <label>
            {tr('Player')}
            <Select
              label={tr('Player')}
              options={[['', tr('Choose player')], ...seats.map(([i, id]) => [i, name(g, id)] as const)]}
              value={replacing}
              onChange={setSeat}
            />
          </label>
          <label>
            {tr('Reserve')}
            <Select
              label={tr('Reserve')}
              options={[
                ['', tr('Choose player')],
                ...candidates.map((id) => [id, name(g, id)] as const),
              ]}
              value={reserve}
              onChange={setReserve}
            />
          </label>
          <label>
            {tr('Reason')}
            <Select
              label={tr('Reason')}
              value={reason}
              onChange={why}
              options={Object.entries(reasons()) as [Substitution['reason'], string][]}
            />
          </label>
          <button
            className="btn soft"
            disabled={busy || !seats.some(([i]) => i === replacing) || !candidates.includes(reserve)}
            onClick={() => move({ type: 'swap', game: m.id, seat: +replacing, to: reserve, reason })}
          >
            {tr('Request substitution')}
          </button>
        </div>
      </details>
    )
  if (!plan || now >= closes(m) || !valid) return null
  const { current, next, waiting } = reserveTurn(m, now, me)
  const mine = !!current
  const local = (stamp: number) => {
    const day = localTime(stamp, m.timeZone).day
    const time = clockLabel(stamp, m.timeZone)
    return day === localTime(now, m.timeZone).day ? time : pretty(day) + ' · ' + time
  }
  const expired = !!plan.passed?.includes(me)
  const willing = plan.willing.includes(me) && !expired
  return (
    <section className="card stack">
      <h2>
        <Clock3 />
        {mine ? tr('Reserve place open') : tr('Still available as reserve?')}
      </h2>
      {expired ? (
        <p>{tr('Your reserve window has closed.')}</p>
      ) : (
        <>
          {current?.shared && <p>{tr('No takers yet. First to accept gets the place.')}</p>}
          {mine ? (
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => move({ type: 'acceptReserve', game: m.id, offer: current.key })}
            >
              {tr('Accept by {0}', local(current.until))}
            </button>
          ) : (
            <>
              <small>
                {waiting
                  ? tr('You get another chance if nobody takes it.')
                  : tr(
                      'Join standby for a timed offer. The clock pauses from 22:00 to 08:00 in squad time.',
                    )}
              </small>
              {next && <b>{phrase('Next chance at {0}', local(next))}</b>}
            </>
          )}
          <button
            className={'btn ' + (willing ? 'soft' : 'primary')}
            aria-pressed={willing}
            disabled={busy}
            onClick={() => move({ type: 'standby', game: m.id, willing: !willing })}
          >
            {mine ? tr('Decline') : willing ? tr('Leave standby') : tr('Join standby')}
          </button>
        </>
      )}
    </section>
  )
}
