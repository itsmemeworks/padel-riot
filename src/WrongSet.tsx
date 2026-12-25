import { Timer, Users } from 'lucide-react'
import { type Game } from './display'
import { tr, phrase } from './language'
import { PlayerLink } from './PlayerLink'
import { ScoreStage } from './ScorePad'
import { PaintedResult, scoreWords } from './ScoreReview'
import { Row } from './FirstHome'
export function WrongSet({
  m,
  choose,
  close,
}: {
  m: Game
  choose: (index: number) => void
  close: () => void
}) {
  const author = m.review?.change?.by ?? m.review?.by
  const score = m.review?.change?.score ?? m.score!
  return (
    <ScoreStage title={tr('It was different')} close={close}>
      <div className="ask-score">
        <header>
          <h1 className="night-title">{tr('Which set’s wrong?')}</h1>
          {author && (
            <p>
              {phrase(
                '{0} said {1}. Press the one that isn’t.',
                <PlayerLink id={author} />,
                scoreWords(score),
              )}
            </p>
          )}
        </header>
        <div className="wrong-set">
          {score.sets.map((s, i) => (
            <button type="button" onClick={() => choose(i)} key={i}>
              <small>{tr('Set {0}', i + 1)}</small>
              <b>{s.join('–')}</b>
            </button>
          ))}
        </div>
        <PaintedResult m={m} score={score} />
        <div className="night-panel flush">
          <Row
            icon={Timer}
            title={tr('It ended another way')}
            detail={tr('A super tie-break, or you ran out of time')}
            tap={() => choose(-1)}
          />
          <Row
            icon={Users}
            title={tr('Who played?')}
            detail={tr('Match details')}
            to={'match/' + m.id}
          />
        </div>
      </div>
    </ScoreStage>
  )
}
