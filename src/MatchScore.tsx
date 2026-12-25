import { PlayerLink, PlayerNames } from './PlayerLink'
import { tr, phrase } from './language'
import { useState } from 'react'
import { Clock3, PenLine, ShieldCheck, Share2, ThumbsUp } from 'lucide-react'
import { confirmed, due, startLabel, type Game } from './display.js'
import { round } from '../shared/play.js'
import { draft, draftKey, saveDraft } from './scoreDraft'
import { ScoreEditor } from './ScoreEditor'
import { useClub } from './context'
import { Stack } from './ui.js'
import { matchDate } from './MatchAudit'
export function PassReady({ m }: { m: Game }) {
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
      <div className="pass-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={i < n ? 'paid' : ''} />
        ))}
      </div>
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
          <small>
            {tr('£1.49 per player per month.')} {tr('One pass covers all your linked Cloud squads.')}
          </small>
          <button className="btn soft compact" onClick={() => go('devices')}>
            {tr('Link my phone')}
          </button>
        </>
      )}
    </section>
  )
}
export function Review({ m, correct = false }: { m: Game; correct?: boolean }) {
  const { g, now, me, go, move, demo, busy } = useClub(),
    r = m.review
  const storage = demo ? undefined : draftKey(g.id, me, m)
  const [edit, set] = useState(() => !!m.score && (correct || !!draft(storage)))
  const playing = m.slots.includes(me),
    final = confirmed(m, now)
  const [current, correction] = [m.score, r?.change?.score]
  if (!current) {
    if (m.starts > now)
      return (
        <div className="card stack">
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
        </div>
      )
    if (!playing)
      return (
        <div className="hint">{tr('Waiting for one of the four to post the score. No pressure.')}</div>
      )
    return (
      <section className="card stack">
        <h2>
          <PenLine />
          {tr('Enter the score')}
        </h2>
        <ScoreEditor
          key={storage}
          storage={storage}
          slots={m.slots}
          label={tr('Send for approval')}
          onSubmit={async (score) => {
            if (
              await move(
                { type: 'score', game: m.id, slots: m.slots, score },
                tr('Score sent to the four players'),
              )
            )
              saveDraft(storage)
          }}
        />
      </section>
    )
  }
  return (
    <section className="card stack">
      <div className="card-head">
        <h2>
          <ShieldCheck />
          {final ? tr('Final score') : correction ? tr('Pick the right score') : tr('Review the score')}
        </h2>
        {final && (
          <button
            type="button"
            className="btn primary compact"
            onClick={() => go('match/' + m.id + '/share')}
          >
            <Share2 />
            {tr('Share result')}
          </button>
        )}
      </div>
      {!final && r && (
        <p>
          {correction
            ? tr('Automatic approval is paused. All four players need to agree.')
            : tr(
                'Confirm by {0}. The score counts after 12 hours unless challenged.',
                matchDate(due(m), m.timeZone),
              )}
        </p>
      )}
      {[current, ...(!final && correction ? [correction] : [])].map((s, j) => {
        const approved = j ? r?.change?.approved : r?.approved
        const by = j ? r?.change?.by : r?.by
        return (
          <div className="choice-block stack" key={j}>
            {by && (
              <small>
                {j ? tr('Suggestion by') + ' ' : tr('Posted by') + ' '}
                <PlayerLink id={by} />
              </small>
            )}
            {[0, 1].map((i) => (
              <div key={i} className="score-row">
                <b>
                  <PlayerNames ids={m.slots.slice(i * 2, i * 2 + 2)} size={28} />
                </b>
                {s.sets.map((set, k) => (
                  <strong key={k} className={set[i] > set[1 - i] ? 'pop' : ''}>
                    {set[i]}
                  </strong>
                ))}
              </div>
            ))}
            {s.timed && <small>{tr('Timed finish')}</small>}
            {!final && approved && (
              <div className="flex">
                <Stack profiles g={g} list={approved} size={26} />
                <small>{phrase('{0} of 4 approved', approved.length)}</small>
              </div>
            )}
            {!final && playing && (
              <button
                className={'btn ' + (approved?.includes(me) ? 'soft' : 'primary')}
                disabled={busy || approved?.includes(me)}
                onClick={() =>
                  move({ type: 'approve', game: m.id, change: !!j, round: round(m) }, tr('Vote saved'))
                }
              >
                <ThumbsUp />
                {approved?.includes(me)
                  ? tr('Approved')
                  : j
                    ? tr('Approve correction')
                    : tr('Approve score')}
              </button>
            )}
          </div>
        )
      })}
      {!final && playing && (
        <button className="plain" onClick={() => set(!edit)}>
          {edit ? tr('Keep reviewing') : tr('Suggest a different score')}
        </button>
      )}
      {edit && !final && playing && (
        <ScoreEditor
          key={storage}
          storage={storage}
          initial={correction || current}
          slots={m.slots}
          label={tr('Send correction')}
          onSubmit={async (score) => {
            if (
              await move({ type: 'suggest', game: m.id, score, round: round(m) }, tr('Correction sent'))
            ) {
              saveDraft(storage)
              set(false)
            }
          }}
        />
      )}
      {!final && demo && (
        <button className="btn soft compact" onClick={() => demo('approve', m.id)}>
          {phrase('Demo · Agree on {0}', correction ? tr('correction') : tr('score'))}
        </button>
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
    </section>
  )
}
