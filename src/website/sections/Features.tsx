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
        tr(
          'It never does. Tap the mornings, afternoons and evenings you can play, and see when four of you line up before anyone books a court.',
        ),
      ]
    case 'chat':
      return [
        tr('Sort it out in here.'),
        4.4,
        tr(
          'The chat opens with the match, before you’ve even got four. Lifts, balls and who’s running late, all in one place.',
        ),
      ]
    case 'draw':
      return [
        tr('Five yeses. Four places.'),
        5,
        tr(
          'Take turns and the longest run rests first. Or let the draw decide, so nobody has to be the one who says it.',
        ),
      ]
    case 'teams':
      return [
        tr('You’re with who?'),
        4.8,
        tr(
          'Draw the pairs, ask for a close game or pick your own. In the app everyone watches the same reveal, and one draw is all you get.',
        ),
      ]
    case 'picks':
      return [
        tr('Benched? Call it.'),
        4,
        tr(
          'Sitting out still counts. Three points for the winner, five for the exact score in sets, and the bench gets a league of its own.',
        ),
      ]
    case 'match-day':
      return [
        tr('Won the decider? Send proof.'),
        5.8,
        tr('All four can approve the score or correct it. No objections in 12 hours? It counts.'),
      ]
    case 'numbers':
      return [
        tr('Who owns who?'),
        4.4,
        tr(
          'One ball for every match between any two of you. Then put them on the same side and see who’s carrying who.',
        ),
      ]
    case 'replay':
      return [
        tr('Race to the top.'),
        4,
        tr(
          'A whole season in 12 seconds. You can almost pinpoint the week they stopped sending screenshots of the table.',
        ),
      ]
    case 'cup':
      return [
        tr('One more for the cup.'),
        5.2,
        tr(
          'Play a season and one of you lifts it. One of you gets the spoon. Everyone says they’re not bothered.',
        ),
      ]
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
