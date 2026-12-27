import { useState } from 'react'
import { Gavel, Pencil, Trash2 } from 'lucide-react'
import { cupVoid } from '../shared/cup-desk'
import { round } from '../shared/play'
import { currentCup } from '../shared/rotation'
import { useClub } from './context'
import { tr } from './language'
import { type Game, type Score, confirmed, pretty, names, scoreLine, name } from './display'
import { Row } from './FirstHome'
import { ScorePage, scoreWords, Versions } from './ScoreReview'
import { ScoreStage, ScorePad, SetBoard } from './ScorePad'
import { NightSheet } from './NightSheet'
import { begin } from './set-pad'
import { CupDecisions } from './CupDecisions'

export function Ruling({ m }: { m: Game }) {
  const { g, me, go, busy, move, now, admin, status } = useClub()
  const [before] = useState(() => round(m))
  const [choice, choose] = useState<number>()
  const [editing, edit] = useState(false)
  const [decision, confirm] = useState<Score | null>()
  const [done, settled] = useState<Score>()
  const [saving, lock] = useState(false)
  const cup = g.cups.find((c) => c.id === m.cup)
  const closed = !!cup && currentCup(g, now) !== cup
  const finalCup = !!cup && confirmed(m, now)
  const page = 'match/' + m.id
  const back = () => go(page)
  if (!admin || !m.score) return null
  if (done)
    return (
      <ScorePage
        title={tr('Settled. {0}.', scoreWords(done))}
        m={m}
        intro={tr('The four have been told. The match says you decided it.')}
        aside={<SetBoard slots={m.slots} pad={begin(done, true)} />}
        foot={
          <button className="btn tall primary" onClick={back}>
            {tr('Back to the match')}
          </button>
        }
      >
        <div className="night-panel flush">
          <Row
            icon={Gavel}
            title={tr('{0} settled it as organiser', name(g, me))}
            to={page + '/score'}
          />
        </div>
        {cup && <CupDecisions cup={cup} game={m.id} />}
      </ScorePage>
    )
  const valid = !!cup || (!m.cup && !!m.review?.change)
  if (!saving && (before !== round(m) || !valid))
    return (
      <ScorePage title={tr('That score’s changed')} m={m}>
        <button className="btn primary" onClick={() => go(page + '/score')}>
          {tr('Show me the new one')}
        </button>
      </ScorePage>
    )
  const scores = [m.score, ...(m.review?.change ? [m.review.change.score] : [])]
  const different = (s: Score) =>
    !!m.review?.change || scoreLine(s) !== scoreLine(m.score!) || s.timed !== m.score!.timed
  async function finish() {
    if (
      busy ||
      saving ||
      before !== round(m) ||
      !valid ||
      decision === undefined ||
      (!cup && !decision) ||
      (decision && !different(decision))
    )
      return
    lock(true)
    const ok = await move(
      !cup && decision
        ? { type: 'resolveFriendly', game: m.id, round: before, score: decision }
        : { type: 'resolveCup', game: m.id, round: before, score: decision },
    )
    lock(false)
    if (!ok) return
    if (!decision) go('cups/' + m.cup)
    else settled(decision)
  }
  const current = choice !== undefined ? scores[choice] : undefined
  const undo = () => {
    if (!saving) confirm(undefined)
  }
  const { loss } = cupVoid(m, now, closed)
  const check = decision !== undefined && (
    <NightSheet
      title={
        decision
          ? tr('Set the score to {0}?', scoreWords(decision))
          : closed
            ? tr('Void it and end the Cup?')
            : tr('Void this result?')
      }
      close={undo}
    >
      {m.slots.includes(me) && <b>{tr('You played in this match.')}</b>}
      {!decision && loss.length === 2 && (
        <b>{tr('{0} and {1} lose three points each.', name(g, loss[0]), name(g, loss[1]))}</b>
      )}
      {!decision && loss.length === 4 && <b>{tr('{0} lose one point each.', names(g, loss, ', '))}</b>}
      <p>
        {decision
          ? cup
            ? tr(
                'It counts straight away and the Cup table changes. The whole squad can see that you decided it.',
              )
            : tr('It counts straight away. The match will say you decided it, not that all four agreed.')
          : closed
            ? tr(
                'This Cup has finished. Voiding a result closes it with no champion, and it can’t be started again.',
              )
            : tr(
                'This match is removed for all four, from the Cup and from everyone’s stats. Its place in the Cup opens up again.',
              )}
      </p>
      <button
        type="button"
        className={'btn ' + (decision ? 'primary' : 'danger')}
        disabled={busy || saving || status === 'offline'}
        onClick={finish}
      >
        {decision ? tr('Set the score') : closed ? tr('Void it, no champion') : tr('Void the result')}
      </button>
      <button type="button" className="btn soft" onClick={undo}>
        {decision ? tr('Not yet') : tr('Keep it')}
      </button>
    </NightSheet>
  )
  if (editing || finalCup)
    return (
      <ScoreStage
        title={finalCup ? tr('{0}, change the score', pretty(m.day)) : tr('Settle the score')}
        close={finalCup ? back : () => edit(false)}
      >
        <ScorePad
          slots={m.slots}
          initial={m.score}
          submit={confirm}
          label={tr('Review result')}
          blocked={saving}
          rule={different}
          voidCup={finalCup ? () => confirm(null) : undefined}
        />
        {check}
      </ScoreStage>
    )
  return (
    <ScorePage
      m={m}
      title={tr('Your call, {0}.', name(g, me))}
      intro={tr(
        'Your decision updates the standings straight away. Everyone can see who changed the result.',
      )}
      aside={
        scores.length > 1 ? (
          <Versions m={m} options={scores} on={choice} select={choose} />
        ) : (
          <SetBoard slots={m.slots} pad={begin(m.score, true)} />
        )
      }
      foot={
        scores.length > 1 && (
          <button
            type="button"
            className="btn tall primary"
            disabled={busy || !current || status === 'offline'}
            onClick={() => confirm(current)}
          >
            {current ? tr('Set it to {0}', scoreWords(current)) : tr('Pick a score')}
          </button>
        )
      }
    >
      {m.slots.includes(me) && <b>{tr('You played in this match.')}</b>}
      <div className="night-panel flush">
        <Row icon={Pencil} title={tr('Set a different score')} tap={() => edit(true)} />
        {cup && <Row icon={Trash2} title={tr('Void Cup result')} tap={() => confirm(null)} />}
      </div>
      {cup && <CupDecisions cup={cup} game={m.id} />}
      {check}
    </ScorePage>
  )
}
