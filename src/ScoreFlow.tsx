import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Problem } from './api'
import { useClub } from './context'
import { scoreLine, confirmed, hasFour, type Game, type Score } from './display'
import { round } from '../shared/play'
import { draft, draftKey, saveDraft } from './scoreDraft'
import { locale, problemText, tr } from './language'
import { ScoreStage, ScorePad, SetBoard } from './ScorePad'
import { begin } from './set-pad'
import { ScoreReview, ScoreWait, ScorePage } from './ScoreReview'
import { PassReady } from './MatchScore'
import { WrongSet } from './WrongSet'
import { Ruling } from './Ruling'
import { NightSheet } from './NightSheet'

export function ScoreFlow({ m, tab }: { m: Game; tab: string }) {
  const { board, admin, g, me, busy, go, send: write, now, demo, status } = useClub()
  const [opening] = useState(() => ({ round: round(m), slots: m.slots.join(), scored: !!m.score }))
  const [changing, choose] = useState<number>()
  const [sent, mark] = useState(false)
  const [issue, report] = useState<'offline' | 'unknown'>()
  const [attempt, remember] = useState<Score>()
  const [checking, check] = useState(false)
  const [refusal, refuse] = useState<string>()
  const [holding, hold] = useState<Score>()
  const sending = useRef(false)
  const view = 'match/' + m.id
  const close = () => go(view)
  const latest = () => go(view + (m.score ? '/score' : ''))
  const mine = m.slots.includes(me)
  const final = confirmed(m, now)
  const correction = tab === 'correct' && mine && !final && !!m.score
  const lineChanged = opening.slots !== m.slots.join()
  const receipt = opening.scored ? m.review?.change : m.review
  const recorded = opening.scored ? m.review?.change?.score : m.score
  // A new read may arrive before the error reaches the scorer. Match the
  // author, the order and the exact result before treating it as our post.
  const received =
    !lineChanged &&
    receipt?.by === me &&
    !!attempt &&
    !!recorded &&
    scoreLine(recorded) === scoreLine(attempt) &&
    !!recorded.timed === !!attempt.timed &&
    !!recorded.tiebreak === !!attempt.tiebreak
  const conflict =
    !received &&
    !sent &&
    !sending.current &&
    // A completed vote replaces its voting round. This screen was watching,
    // not editing, so the result is the update the player was waiting for.
    !(final && opening.scored && tab === 'score' && !lineChanged) &&
    (lineChanged || round(m) !== opening.round || opening.scored !== !!m.score)
  const storage = demo ? undefined : draftKey(g.id, me, m)
  const pass = board.passes?.ready[m.id]
  const initial = m.review?.change?.score ?? m.score
  useEffect(() => {
    if (!checking || status !== 'live') return
    // The live status only returns after this match has been read again.
    check(false)
    report(undefined)
  }, [checking, status])
  async function send(score: Score) {
    if (sending.current || conflict || !mine || final || busy) return
    if (status === 'offline' && !demo) {
      report('offline')
      return
    }
    if (!correction && pass !== undefined && pass < 4) {
      hold(score)
      return
    }
    sending.current = true
    remember(score)
    refuse(undefined)
    report(undefined)
    const success = await write(
      {
        op: 'action',
        action: correction
          ? { type: 'suggest', game: m.id, round: opening.round, score }
          : { type: 'score', game: m.id, slots: m.slots, score },
      },
      undefined,
      undefined,
      (error) => {
        if (error instanceof Problem && (error.code === 'network' || error.code === 'server')) {
          report('unknown')
          return true
        }
        if (error instanceof Problem) {
          refuse(problemText(error.message))
          return true
        }
        return false
      },
    )
    if (success) {
      mark(true)
      saveDraft(storage)
      if (correction) go(view + '/score', { fresh: true })
    }
    sending.current = false
  }
  if (
    tab === 'ruling' &&
    admin &&
    m.score &&
    (m.cup || m.review?.change || m.review?.settledByOrganiser)
  )
    return <Ruling m={m} />
  if (m.score && (!correction || sent || received))
    return (
      <>
        <ScoreReview m={m} />
        {conflict && (
          <NightSheet title={tr('That score’s changed')} close={close}>
            <button className="btn primary" onClick={() => mark(true)}>
              {tr('Show me the new one')}
            </button>
          </NightSheet>
        )}
      </>
    )
  if (!mine || !m.paired || !hasFour(m) || now < m.starts) return <ScoreWait m={m} />
  if (issue === 'unknown' && attempt && !conflict) {
    return (
      <ScorePage
        m={m}
        kind="score-unknown"
        title={tr('We don’t know if that sent.')}
        intro={tr(
          'The connection dropped halfway. Check before you send it again, so it only goes in once.',
        )}
        back={close}
        foot={
          <>
            <button
              type="button"
              className="btn tall primary"
              onClick={() => {
                check(true)
                if (status === 'offline') window.dispatchEvent(new Event('riot:refresh'))
              }}
            >
              <RefreshCw />
              {tr('Check the match')}
            </button>
            <button type="button" className="btn tall soft" onClick={close}>
              {tr('Leave it for now')}
            </button>
          </>
        }
      >
        <section className="night-panel" role="alert">
          <b className="score-doubt">{tr('Not sure')}</b>
          <SetBoard slots={m.slots} pad={begin(attempt, true)} />
        </section>
      </ScorePage>
    )
  }
  if (holding && !conflict && !m.score) {
    const ready = (pass ?? 4) >= 4
    const covered = !!board.passes?.mine
    const end =
      board.freeEnded ?? (board.freeThrough && board.freeThrough <= now ? board.freeThrough : undefined)
    const ended =
      !covered && end
        ? tr(
            'Your free month ended on {0}.',
            new Date(end).toLocaleDateString(locale(), {
              day: 'numeric',
              month: 'long',
              timeZone: g.settings.timeZone,
            }),
          )
        : ''
    return (
      <ScorePage
        m={m}
        kind="pass-check"
        title={ready ? tr('All four ready.') : tr('{0} of four ready.', pass ?? 4)}
        intro={
          ready
            ? tr('Have a last look, then send it.')
            : covered
              ? tr('You’re covered. The score can go in once everyone on court is.')
              : [tr('You need a pass to save this one.'), ended].filter(Boolean).join(' ')
        }
        back={() => hold(undefined)}
        aside={<PassReady m={m} editor />}
        foot={
          <>
            {ready ? (
              <button
                type="button"
                className="btn tall primary"
                disabled={busy || status === 'offline'}
                onClick={() => send(holding)}
              >
                {tr('Send it to the others')}
              </button>
            ) : (
              <button
                type="button"
                className={covered ? 'btn tall primary' : 'btn tall soft'}
                onClick={() => window.dispatchEvent(new Event('riot:refresh'))}
              >
                {tr('Check again')}
              </button>
            )}
            <button className="btn tall soft" onClick={close}>
              {tr('Leave it for now')}
            </button>
          </>
        }
      >
        {refusal && <p role="alert">{refusal}</p>}
        <section className="night-panel held-score">
          <b>{tr('Not sent')}</b>
          <SetBoard slots={m.slots} pad={begin(holding, true)} />
          {storage && draft(storage) && <small>{tr('Kept on this device for seven days.')}</small>}
        </section>
      </ScorePage>
    )
  }
  if (correction && changing === undefined && !draft(storage) && !attempt && !conflict)
    return <WrongSet m={m} choose={choose} close={latest} />
  const offline = status === 'offline' || issue === 'offline'
  const notice = conflict ? (
    <>
      {lineChanged ? tr('The line-up changed.') : tr('That score’s changed')}{' '}
      <button onClick={latest}>{tr('Check the latest')}</button>
    </>
  ) : offline ? (
    <>
      {tr('That didn’t send.')} {tr('No signal. The score’s safe on this device.')}
    </>
  ) : refusal ? (
    <span role="alert">{refusal}</span>
  ) : null
  return (
    <ScoreStage
      title={correction ? tr('It was different') : tr('Add the score')}
      close={correction ? latest : close}
    >
      <ScorePad
        slots={m.slots}
        initial={correction ? initial : undefined}
        attempted={attempt}
        cursor={changing === -1 ? undefined : changing}
        otherOpen={changing === -1}
        challenge={correction}
        rule={
          correction
            ? (s) => scoreLine(s) !== scoreLine(m.score!) && scoreLine(s) !== scoreLine(initial!)
            : undefined
        }
        storage={storage}
        submit={send}
        notice={notice}
        label={correction ? tr('Send correction') : issue === 'offline' ? tr('Try again') : undefined}
        blocked={conflict}
      />
    </ScoreStage>
  )
}
