import { counts, confirmed, player, scoreLine, type Group, type Game, type Score } from '../shared/model'
import { record } from '../shared/stats'
import { resultMoment } from '../shared/moments'
import { tr, locale } from './language'
import { face } from './cards'

export type Look = 'court' | 'numbers' | 'page'
export const looks: Look[] = ['court', 'numbers', 'page']
export const lookName = (l: Look) =>
  l === 'court' ? tr('Court') : l === 'numbers' ? tr('Big score') : tr('Back page')
export function captions() {
  return [tr('Mine.'), tr('Vamos.'), tr('One more?')]
}

// Nothing downstream needs a booking or a squad. Rebuild this allow-list before
// rendering anything, including the three thumbnails, clipboard text and alt text.
export function proof(g: Group, m: Game, me: string, now: number, names: boolean, words: string) {
  const pos = m.slots.indexOf(me)
  const swap = pos >= 2 || (pos === -1 && counts(m.score!).winner === 1)
  const ids = swap ? [...m.slots.slice(2), ...m.slots.slice(0, 2)] : m.slots
  const score: Score = { ...m.score!, sets: m.score!.sets.map(([x, y]) => (swap ? [y, x] : [x, y])) }
  const { sets, reason, winner } = resultMoment(score)
  const who = names ? ids.map((id) => face(player(g, id))) : []
  const pair = (a: number) =>
    names ? tr('{0} and {1}', who[a].name, who[a + 1].name) : a === 0 ? tr('Us') : tr('Them')
  const teams = [pair(0), pair(2)]
  const kind = winner === 0 ? 'won' : winner === 1 ? 'lost' : 'draw'
  const won = kind === 'won',
    lost = kind === 'lost'
  const run =
    won && pos !== -1
      ? record(
          g.games.filter((q) => q.starts <= m.starts && confirmed(q, now)),
          me,
        ).streak
      : 0
  const date = new Date(m.day + 'T12:00:00Z').toLocaleDateString(locale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const title = lost
    ? tr('We were robbed.')
    : !won
      ? tr('Nobody won.')
      : reason === 'straight'
        ? names
          ? tr('{0}. No trouble.', teams[0])
          : tr('No trouble.')
        : names
          ? tr('{0} nick it.', teams[0])
          : tr('We nicked it.')
  const news = lost
    ? tr('Robbed. An inquiry is under way.')
    : !won
      ? tr('Nobody won. Everybody claims it.')
      : run > 1 && names
        ? tr('{0} in a row. Somebody stop {1}.', run, who[pos % 2].name)
        : title
  const line = scoreLine(score)
  const blurb =
    won && names
      ? tr(
          '{0} beat {1}, {2}. {3} couldn’t be reached for comment.',
          teams[0],
          teams[1],
          line,
          who[2].name,
        )
      : won
        ? tr('It finished {0}. The other two couldn’t be reached for comment.', line)
        : tr('It finished {0}. A rematch has been demanded.', line)
  const caption = captions().includes(words) ? words : ''
  const text = [tr('{0} vs {1}', ...teams), line, date, caption].filter(Boolean).join('\n')
  return {
    text,
    kind,
    title,
    news,
    blurb,
    caption,
    line,
    date,
    score,
    sets,
    teams,
    who,
    ribbon: run > 1 ? tr('{0} in a row', run) : '',
  } as const
}
export type Proof = ReturnType<typeof proof>
