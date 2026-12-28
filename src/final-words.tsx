import { counts, finalResult, name, type Game, type Group, type ID } from './display'
import { phrase, tr } from './language'
import { PlayerLink } from './PlayerLink'

// Reopening the court and opening its result must credit the same pair
// and explain the same decision, including imported or ruled games.
export function finalWords(m: Game, g: Group, me: ID) {
  const { score, slots } = finalResult(m.slots, m.score!)
  const r = m.review
  const result = counts(score)
  const won = result.winner
  const winners = slots.slice(0, 2)
  const mate = winners.includes(me) ? name(g, winners.find((x) => x !== me)!) : undefined
  const pair = () => tr('{0} and {1}', name(g, winners[0]), name(g, winners[1]))
  const hi = Math.max(...result.sets),
    lo = Math.min(...result.sets)
  const headline = () => {
    if (won < 0) return hi ? tr('A set each. Nobody won.') : tr('A draw. Dead level.')
    if (score.tiebreak)
      return tr('{0}, on a super tie-break.', mate === undefined ? pair() : tr('You and {0}', mate))
    // Some languages conjugate the verb differently when one of the winners is reading.
    if (hi === 2 && lo === 1)
      return mate === undefined
        ? tr('{0} won, two sets to one.', pair())
        : tr('You and {0} won, two sets to one.', mate)
    const sets = score.sets.flatMap((set, i) => [
      i ? ', ' : '',
      <span key={i} className="set-total">
        {set.join('–')}
      </span>,
    ])
    return mate === undefined
      ? phrase('{0} won, {1}.', pair(), sets)
      : phrase('You and {0} won, {1}.', mate, sets)
  }
  const settled = !!r?.settledByOrganiser
  const by = m.imported
    ? tr('Added from the squad’s old results')
    : settled
      ? phrase('{0} settled it as organiser', <PlayerLink id={r!.by} />)
      : r?.acceptedAt
        ? tr('All four agreed')
        : tr('Nobody argued for 12 hours')
  return { score, slots, result, title: headline(), settled, by }
}
