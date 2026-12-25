import { tr } from '../../language'
import { useLive } from '../director'
import { FEATURES } from '../features'
import type { FeatureId } from '../kit'
import { Scene, Title } from './Scene'

/** Heading, how wide it likes to be, and the pitch. */
const words = (id: FeatureId): [title: string, em: number, text: string] => {
  switch (id) {
    case 'find-time':
      return [
        tr('“Any night works.”'),
        4.4,
        tr('Everyone taps when they’re free. You see where four line up.'),
      ]
    case 'chat':
      return [
        tr('Sort it out in here.'),
        4.4,
        tr('Every match has its own chat. Lifts, balls, who’s running late.'),
      ]
    case 'draw':
      return [
        tr('Five yeses. Four places.'),
        5,
        tr('The longest run rests first, or the draw decides. Nobody has to say it.'),
      ]
    case 'teams':
      return [
        tr('You’re with who?'),
        4.8,
        tr('Pure luck, a close game or your own picks. You only get one draw.'),
      ]
    case 'picks':
      return [
        tr('Benched? Call it.'),
        4,
        tr('Three points for the winner. Five for the exact score in sets.'),
      ]
    case 'match-day':
      return [
        tr('Won the decider? Send proof.'),
        5.8,
        tr('All four can correct it. No objections in 12 hours? It counts.'),
      ]
    case 'numbers':
      return [tr('Who owns who?'), 4.4, tr('One ball for every match between you. Pick any two.')]
    case 'replay':
      return [tr('Race to the top.'), 4, tr('A whole season in 12 seconds.')]
    case 'cup':
      return [tr('One more for the cup.'), 5.2, tr('One of you lifts it. One of you gets the spoon.')]
  }
}

/** The words, then the demo that plays on the court behind them. */
export function Feature({ id, next }: { id: FeatureId; next: (id: FeatureId) => void }) {
  const live = useLive(id)
  const [title, em, text] = words(id)
  const Demo = FEATURES[id]
  return (
    <Scene id={id}>
      <div className="rw-copy">
        <Title id={id} text={title} em={em} />
        <p>{text}</p>
        <Demo live={live} next={next} />
      </div>
    </Scene>
  )
}
