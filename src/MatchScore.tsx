import { SetBoard } from './ScorePad'
import { begin } from './set-pad'
import { tr, phrase } from './language'
import { Clock3, PenLine, ShieldCheck, Share2, Columns2 } from 'lucide-react'
import { confirmed, due, startLabel, finalResult, localTime, pretty, type Game } from './display.js'
import { useClub } from './context'
import { needsAgreement } from './home-game'
import { PlayerLink } from './PlayerLink'
import { Stack, Ball } from './ui.js'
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
export function Review({ m, details = false }: { m: Game; details?: boolean }) {
  const { g, now, go, demo, me } = useClub()
  const r = m.review,
    final = confirmed(m, now)
  const open = () => go('match/' + m.id + '/score')
  if (!m.score) {
    if (m.starts <= now)
      return (
        <p className="night-panel">
          {tr('Waiting for one of the four to post the score. No pressure.')}
        </p>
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
  const view = final ? finalResult(m.slots, m.score) : { slots: m.slots, score: m.score }
  const disputed = !final && r?.change
  const label = final
    ? tr('Final score')
    : disputed
      ? needsAgreement(m, me, now)
        ? tr('Pick the right score')
        : tr('Compare')
      : tr('Review the score')
  const deadline = localTime(due(m), m.timeZone)
  return (
    <section className="night-panel stack score-tile" aria-label={label}>
      {details && r && !disputed && (
        <small>
          {tr('Posted by')} <PlayerLink inSentence id={r.by} />
        </small>
      )}
      {final && (r?.settledByOrganiser || details) && (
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
      {disputed ? (
        <strong>{tr('Two scores. One match.')}</strong>
      ) : (
        <SetBoard slots={view.slots} pad={begin(view.score, true)} />
      )}
      {final && view.score.tiebreak && (
        <small>{tr('The last one’s a super tie-break, in points. It doesn’t count as games.')}</small>
      )}
      {final && view.score.timed && <small>{tr('Timed finish')}</small>}
      {!final &&
        r &&
        (r.change ? (
          <p>{tr('Automatic approval is paused. All four players need to agree.')}</p>
        ) : (
          <div className="flex" aria-live="polite">
            <Stack profiles g={g} list={r.approved} size={26} />
            <small>{phrase('{0} of 4 approved', r.approved.length)}</small>
          </div>
        ))}
      {details && (
        <>
          {!final && !r?.change && (
            <p>
              {tr(
                'It counts once all four agree, or at {0}.',
                deadline.time + ' · ' + pretty(deadline.day),
              )}
            </p>
          )}
          <button type="button" className="btn soft" onClick={open}>
            {disputed ? <Columns2 /> : <PenLine />}
            {label}
          </button>
          {final && (
            <button type="button" className="btn primary" onClick={() => go('match/' + m.id + '/share')}>
              <Share2 />
              {tr('Share result')}
            </button>
          )}
        </>
      )}
    </section>
  )
}
