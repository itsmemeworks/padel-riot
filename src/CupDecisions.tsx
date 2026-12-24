import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Gavel, History, Trash2 } from 'lucide-react'
import { round } from '../shared/play.js'
import { type Cup, type CupDecision, type Game, type Score, pretty, scoreLine } from './display.js'
import { ScoreEditor } from './ScoreEditor'
import { useClub } from './context'
import { locale, phrase, tr } from './language'
import { PlayerLink, PlayerNames } from './PlayerLink'

export function CupDecisions({ cup, game }: { cup: Cup; game?: string }) {
  const rows = cup.decisions?.filter((r) => !game || r.game === game).reverse()
  return rows?.length ? <Rulings rows={rows} title={tr('Cup decisions')} /> : null
}

function Rulings({ rows, title }: { rows: CupDecision[]; title: string }) {
  const { g } = useClub()
  return (
    <section className="card stack cup-decisions">
      <h2>
        <History />
        {title}
      </h2>
      {rows.map((r, i) => (
        <div key={r.game + '-' + r.at + '-' + i} className="cup-decision">
          <small>{pretty(r.day, true)}</small>
          <small>
            <time dateTime={new Date(r.at).toISOString()}>
              {new Date(r.at).toLocaleString(locale(), {
                timeZone: g.settings.timeZone,
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </time>
          </small>
          <div>
            {r.after
              ? phrase('{0} set the score to {1}.', <PlayerLink id={r.by} />, <b>{r.after}</b>)
              : phrase(
                  '{0} voided {1} on {2}.',
                  <PlayerLink id={r.by} />,
                  <b>{r.before}</b>,
                  pretty(r.day),
                )}
          </div>
          {r.after && <small>{phrase('Previously {0}', r.before)}</small>}
          {r.challenge && <small>{phrase('Suggested score · {0}', r.challenge)}</small>}
        </div>
      ))}
    </section>
  )
}

export function CupResult({ m }: { m: Game }) {
  const { g, admin, move, busy, go } = useClub()
  const [open, setOpen] = useState(false)
  const [decision, review] = useState<Score | null>()
  const check = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (decision !== undefined) {
      check.current?.focus({ preventScroll: true })
      check.current?.scrollIntoView({ block: 'center' })
    }
  }, [decision])
  const cup = g.cups.find((c) => c.id === m.cup)
  if (!m.score || (m.cup && !cup)) return null
  if (!cup && m.review?.ruling)
    return <Rulings rows={[m.review.ruling]} title={tr('Organiser decision')} />
  if (!cup && (!m.review?.change || !admin)) return null
  const current = scoreLine(m.score)
  const same =
    decision && scoreLine(decision) === current && decision.timed === m.score.timed && !m.review?.change
  async function finish(score: Score | null) {
    const result = await move(
      !cup && score
        ? { type: 'resolveFriendly', game: m.id, score, round: round(m) }
        : { type: 'resolveCup', game: m.id, score, round: round(m) },
      score ? tr('Score confirmed') : tr('Match cancelled'),
    )
    if (result && !score) go('cups/' + m.cup)
  }
  return (
    <>
      {cup && <CupDecisions cup={cup} game={m.id} />}
      {admin && (
        <section className="card stack cup-resolution">
          <button
            type="button"
            className="plain"
            aria-expanded={open}
            onClick={() => {
              review(undefined)
              setOpen(!open)
            }}
          >
            <Gavel />
            {cup ? tr('Settle Cup score') : tr('Settle friendly score')}
            <ChevronDown />
          </button>
          {open && (
            <div className="stack">
              <p>
                {tr(
                  'Your decision updates the standings straight away. Everyone can see who changed the result.',
                )}
              </p>
              <div hidden={decision !== undefined}>
                <ScoreEditor
                  slots={m.slots}
                  initial={m.review?.change?.score || m.score}
                  label={tr('Review result')}
                  onSubmit={review}
                />
                {cup && (
                  <button type="button" className="plain danger" onClick={() => review(null)}>
                    <Trash2 />
                    {tr('Void Cup result')}
                  </button>
                )}
              </div>
              {decision !== undefined && (
                <div
                  className="stack"
                  tabIndex={-1}
                  ref={check}
                  role="group"
                  aria-label={tr('Review result')}
                >
                  <div>
                    <PlayerNames ids={m.slots.slice(0, 2)} /> · <PlayerNames ids={m.slots.slice(2)} />
                  </div>
                  <p aria-live="polite">
                    <b>{current}</b>{' '}
                    {decision ? (
                      <>
                        → <b>{scoreLine(decision)}</b>
                      </>
                    ) : null}
                  </p>
                  {!decision && (
                    <p>
                      {tr(
                        'This permanently removes the match from the standings. A finished Cup will stay closed and lose its title.',
                      )}
                    </p>
                  )}
                  {same ? (
                    <p role="alert">{tr('That score is already on the table.')}</p>
                  ) : (
                    <button
                      type="button"
                      className={decision ? 'btn primary' : 'btn soft danger'}
                      disabled={busy}
                      onClick={() => finish(decision)}
                    >
                      {decision ? tr('Confirm new score') : tr('Confirm void')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="plain"
                    disabled={busy}
                    onClick={() => review(undefined)}
                  >
                    {tr('Keep reviewing')}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </>
  )
}
