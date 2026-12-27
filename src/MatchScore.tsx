import { PlayerLink } from './PlayerLink'
import { SetBoard } from './ScorePad'
import { begin } from './set-pad'
import { tr, phrase } from './language'
import { Clock3, PenLine, ShieldCheck, Share2 } from 'lucide-react'
import { confirmed, due, startLabel, type Game } from './display.js'
import { useClub } from './context'
import { Stack, Ball } from './ui.js'
import { matchDate } from './MatchAudit'
export function PassReady({ m }: { m: Game; editor?: boolean }) {
  const { board, me, go } = useClub()
  if (!board.passes || m.score || m.slots.length !== 4) return null
  const n = board.passes.ready[m.id]
  if (n === undefined) return null
  const mine = m.slots.includes(me) && !board.passes.mine
  return (
    <section className="card pass-ready" aria-live="polite">
      <div className="pass-read-row">
        <h2>
          <ShieldCheck />
          {tr('Player passes')}
        </h2>
        <b>{n} / 4</b>
      </div>
      <div className="pass-balls" role="img" aria-label={tr('{0} of 4 ready', n)}>
        {[0, 1, 2, 3].map((i) => (i < n ? <Ball key={i} className="paid" size={56} /> : <i key={i} />))}
      </div>
      <small>{tr('Who isn’t ready is private')}</small>
      <p>
        {n === 4
          ? tr('All four players are ready to record the score.')
          : mine
            ? tr(
                'In the iOS or Android app, open My account → Padel Riot Cloud. Activate your pass or link one you already have.',
              )
            : !m.slots.includes(me)
              ? tr('No player pass needed to sit out.')
              : tr('All four players need a pass before this score can be saved.')}
      </p>
      {mine && (
        <>
          <small>{tr('One pass covers all your linked Cloud squads.')}</small>
          <button className="btn soft compact" onClick={() => go('devices')}>
            {tr('Link my phone')}
          </button>
        </>
      )}
    </section>
  )
}
// This tile is a summary. All changes use the versioned score route.
export function Review({ m }: { m: Game }) {
  const { g, now, go, demo } = useClub()
  const r = m.review,
    final = confirmed(m, now)
  const open = () => go('match/' + m.id + '/score')
  if (!m.score) {
    if (m.starts <= now)
      return (
        <p className="night-panel">{tr('Waiting for one of the four to post the score. No pressure.')}</p>
      )
    return (
      <section className="night-panel stack">
        <h2>
          <Clock3 />
          {phrase('Score opens at {0}', startLabel(m))}
        </h2>
        <p>{tr('One of the four players can enter the score once the game starts.')}</p>
        {demo && (
          <button className="btn soft" onClick={() => demo('play', m.id)}>
            {tr('Demo · Skip to scoring')}
          </button>
        )}
      </section>
    )
  }
  return (
    <section className="night-panel stack score-tile">
      <h2>
        <ShieldCheck />
        {final ? tr('Final score') : r?.change ? tr('Pick the right score') : tr('Review the score')}
      </h2>
      {r && (
        <small>
          {tr('Posted by')} <PlayerLink id={r.by} />
        </small>
      )}
      {final && (
        <small>
          {m.imported
            ? tr('Imported from history')
            : r?.settledByOrganiser
              ? m.cup
                ? tr('Cup decision')
                : tr('Organiser decision')
              : r?.acceptedAt
                ? tr('All four approved')
                : tr('Confirmed after 12 hours')}
        </small>
      )}
      <SetBoard slots={m.slots} pad={begin(m.score, true)} />
      {!final &&
        r &&
        (r.change ? (
          <p>{tr('Automatic approval is paused. All four players need to agree.')}</p>
        ) : (
          <>
            <div className="flex">
              <Stack profiles g={g} list={r.approved} size={26} />
              <small>{phrase('{0} of 4 approved', r.approved.length)}</small>
            </div>
            <p>
              {tr(
                'Confirm by {0}. The score counts after 12 hours unless challenged.',
                matchDate(due(m), m.timeZone),
              )}
            </p>
          </>
        ))}
      <button type="button" className="btn soft" onClick={open}>
        <PenLine />
        {final ? tr('Final score') : tr('Review the score')}
      </button>
      {final && (
        <button type="button" className="btn primary" onClick={() => go('match/' + m.id + '/share')}>
          <Share2 />
          {tr('Share result')}
        </button>
      )}
    </section>
  )
}
