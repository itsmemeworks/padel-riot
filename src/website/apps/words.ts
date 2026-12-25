// Words and numbers the two phones share.
import { locale, tr } from '../../language'
import type { FeatureId } from '../kit'
import { label, pairLabel, rate, standings, type Name, type Pair, type Tally } from '../league'
import { lineText } from '../match'
import { scoreList, type Banner, type Evening, type News } from './evening'

export const nth = (n: number) =>
  [tr('1st'), tr('2nd'), tr('3rd'), tr('4th'), tr('5th'), tr('6th'), tr('7th'), tr('8th')][n - 1]
/** A pair in big letters stays on one line. */
export const pairTitle = (pair: Pair) => pairLabel(pair).replaceAll(' ', '\u00a0')
/** One decimal, the way the visitor writes them. */
export const points = (value: number, signed = false) =>
  new Intl.NumberFormat(locale(), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: signed ? 'always' : 'auto',
  }).format(value)
export const percentOf = (tally: Tally) =>
  new Intl.NumberFormat(locale(), {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rate(tally) / 100)

/** Finn's quick replies and what they earn, for the shared chat. */
export const FINN_LINES = ['I’m on the left.', 'Who’s bringing balls?', 'Can we play till ten?'] as const
export const FINN_ANSWER_LINES = ['You’re really not.', 'You are.', 'You said that last time.'] as const
/** After the match. The first two are Maya's, with the score in slot 0. */
export const RESULT_LINES = [
  '{0}. That’s {1} in a row.',
  '{0}. My shoulder was off.',
  'Net cord. Doesn’t count.',
  'Your shoulder has been off since March.',
  'Same time Thursday?',
] as const

type Said = { by: Name; text: string; args: (string | number)[] }
export function resultLines({ done, teams, numbers }: Evening): Said[] {
  if (!done || !teams) return []
  const score = scoreList(done.sets)
  const [first, second] = teams[1]
  return [
    done.won
      ? { by: 'maya', text: RESULT_LINES[0], args: [score, numbers.streak] }
      : { by: 'maya', text: RESULT_LINES[1], args: [score] },
    { by: first, text: done.won ? RESULT_LINES[2] : RESULT_LINES[3], args: [] },
    { by: second, text: RESULT_LINES[4], args: [] },
  ]
}

export function newsText(news: News) {
  switch (news.kind) {
    case 'three':
      return tr('Three in for Saturday. One more and it’s on.')
    case 'in':
      return tr('Maya’s in. That’s four.')
    case 'shy':
      return tr('Maya might be out. Fancy telling everyone you told them so?')
    case 'teams':
      return tr('The teams are out. You’re with {0}.', label(news.mate))
    case 'score':
      return tr('Maya added the score: {0}. Is that right?', scoreList(news.sets))
    case 'line':
      return tr('{0}: {1}', label(news.line.by), lineText(news.line))
  }
}
export function bannerText(what: Banner['what']) {
  if (what === 'agreed') return tr('Finn agrees with the score. Wow.')
  if (what === 'cage') return tr('Finn: It hit the cage first.')
  if (what === 'fine') return tr('Finn: Fine.')
  return tr('{0}: {1}', label(what.by), lineText(what))
}

/** The Matches tab: everything that happens round one. */
export const menu = (): [id: FeatureId, name: string, note: string][] => [
  ['find-time', tr('Find a night'), tr('Who’s free, before you book')],
  ['chat', tr('Match chat'), tr('Lifts, balls and excuses')],
  ['draw', tr('Who sits out'), tr('Turns or luck')],
  ['teams', tr('Pick the pairs'), tr('Luck, close or your call')],
  ['picks', tr('Predictions'), tr('For whoever’s benched')],
  ['match-day', tr('Score card'), tr('Agree it, then send it')],
]

/** Who's top, by how much, and whether to be smug about it. */
export function topLine(record: Record<Name, Tally>): [title: string, sub: string] {
  const [first, second] = standings(record)
  const clear = rate(record[first]) - rate(record[second])
  const gap = points(clear)
  return [
    first === 'maya'
      ? tr('You’re top. Tell {0}.', label(second))
      : clear < 1
        ? tr('{0}’s top. Just.', label(first))
        : tr('{0}’s top.', label(first)),
    second === 'maya'
      ? tr('{0} points clear of you. Win rate decides it.', gap)
      : tr('{0} points clear of {1}. Win rate decides it.', gap, label(second)),
  ]
}
