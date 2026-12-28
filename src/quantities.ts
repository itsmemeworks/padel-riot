import { locale, tr } from './language'

// The number that governs a noun can follow a player name or another count.
// Translate the whole sentence so each language can choose its own word order.
export const forms = {
  '{0} matches': ['{0} match', 0],
  '{0} played.': ['{0} match played.', 0],
  '{0} played': ['{0} match played', 0],
  'You’ve played {0}.': ['You’ve played {0} match.', 0],
  'You’ve won {0}.': ['You’ve won {0} match.', 0],
  'You’ve lost {0}.': ['You’ve lost {0} match.', 0],
  '{0} victories': ['{0} win', 0],
  '{0} losses': ['{0} loss', 0],
  '{0} completed sets, excluding match tie-breaks': ['{0} completed set, excluding match tie-breaks', 0],
  '{0} more needed before you can lock the line-up.': [
    '{0} more player needed before you can lock the line-up.',
    0,
  ],
  '{0} said {1}': ['{0} player said {1}', 0],
  '{0} skipped': ['{0} row skipped', 0],
  '{0} earned': ['{0} badge earned', 0],
  '{0} taken. Four to sixteen.': ['{0} place taken. Four to sixteen.', 0],
  '{0}, {1} exact': ['{0}, {1} exact score', 1],
  '{0} sat out, by the rota': ['{0} rest by rotation', 0],
  '{0} couldn’t make it': ['{0} absence', 0],
  '{0} / {1} replies': ['{0} / {1} reply', 1],
  '{0} draws': ['{0} draw', 0],
  '{0} results': ['{0} result', 0],
  '{0} points': ['{0} point', 0],
  '{0}. {1} · {2} pts': ['{0}. {1} · {2} pt', 2],
  '{0} pts · Game difference {1}': ['{0} pt · Game difference {1}', 0],
  '+{0} pts in the second half': ['+{0} pt in the second half', 0],
  '{0} games': ['{0} game', 0],
  '{0} new badges': ['{0} new badge', 0],
  '{0} matches waiting': ['{0} match waiting', 0],
  '{0} comebacks': ['{0} comeback', 0],
  '{0} wins in a row': ['{0} win in a row', 0],
  '{0} defeats in a row': ['{0} defeat in a row', 0],
  '{0} wins from {1}': ['{0} win from {1}', 0],
  '{0} wins from {1} together.': ['{0} win from {1} together.', 0],
  'Only {0} matches': ['Only {0} match', 0],
  '{0} wins from {1} on the same side.': ['{0} win from {1} on the same side.', 0],
  '{0} · {1} wins from {2}': ['{0} · {1} win from {2}', 1],
  '{0}, {1} wins': ['{0}, {1} win', 1],
  '{0} & {1}, {2} wins': ['{0} & {1}, {2} win', 2],
  '{0} games in a match': ['{0} game in a match', 0],
  '{0} hours booked': ['{0} hour booked', 0],
  '{0}, {1} prediction points': ['{0}, {1} prediction point', 1],
  '{0} right from {1} calls, and {2} of them exact.': [
    '{0} right from {1} call, and {2} of them exact.',
    1,
  ],
  '{0} calls, {1} right, {2} exact': ['{0} call, {1} right, {2} exact', 0],
  '{0} meetings. The last one was a draw.': ['{0} meeting. The last one was a draw.', 0],
  '{0} meetings. {1} took the last one.': ['{0} meeting. {1} took the last one.', 0],
  '{0} meetings, oldest first.': ['{0} meeting, oldest first.', 0],
  '{0} wins from {1} together. The best rate of any pair with five matches.': [
    '{0} win from {1} together. The best rate of any pair with five matches.',
    0,
  ],
  '{0} more line-ups': ['{0} more line-up', 0],
  'Top for {0} matches': ['Top for {0} match', 0],
  '#{0} for the last {1} matches': ['#{0} for the last {1} match', 1],
  '{0}, {1} matches': ['{0}, {1} match', 1],
  '{0} of {1} matches': ['{0} of {1} match', 1],
  '{0} pairs pulling their weight': ['{0} pair pulling their weight', 0],
  '{0} sets to {1}': ['{0} set to {1}', 0],
  '{0} places': ['{0} place', 0],
  '{0}, {1} points, maximum {2}': ['{0}, {1} point, maximum {2}', 1],
  '{0}, {1} points, {2} won, {3} to play': ['{0}, {1} point, {2} won, {3} to play', 1],
  '{0} points clear of you. Win rate decides it.': ['{0} point clear of you. Win rate decides it.', 0],
  'After match {0}, on {1}. {2} was {3} points ahead of you.': [
    'After match {0}, on {1}. {2} was {3} point ahead of you.',
    3,
  ],
  '{0} points clear of {1}. Win rate decides it.': ['{0} point clear of {1}. Win rate decides it.', 0],
  'After match {0}, on {1}. {2} {4} points ahead of {3}.': [
    'After match {0}, on {1}. {2} {4} point ahead of {3}.',
    4,
  ],
  '{0} wins from {1} with {2}. Ask for {2}.': ['{0} win from {1} with {2}. Ask for {2}.', 0],
  '{0} awards. No speeches.': ['{0} award. No speeches.', 0],
  'Delete {0} chats': ['Delete {0} chat', 0],
  'Last sat out on {0}. {1} hours booked on court.': [
    'Last sat out on {0}. {1} hour booked on court.',
    1,
  ],
  '{0} seconds': ['{0} second', 0],
  '{0} seconds left for more': ['{0} second left for more', 0],
  'Only {0} seconds left': ['Only {0} second left', 0],
} as const

export function quantity(key: keyof typeof forms, ...args: (string | number)[]) {
  const [one, slot] = forms[key]
  const single = /^[-−+]?1(?:[.,]0{1,2})?$/.test(String(args[slot]))
  return tr(single ? one : key, ...args)
}

export function playedAndWon(played: number, won: number) {
  return played === 1 || won === 1
    ? quantity('{0} played', played) + ' · ' + quantity('{0} victories', won)
    : tr('{0} played · {1} won', played, won)
}

export function cupLineup(slots: readonly string[], paired: boolean) {
  const left = 4 - slots.filter(Boolean).length
  if (left === 1) return tr('One place open')
  if (left > 1) return tr('{0} places left', locale().startsWith('en') ? wordsFor(left) : left)
  return paired ? tr('Teams are out') : tr('Four in')
}

export function wordsFor(n: number) {
  return (
    [
      tr('Zero'),
      tr('One'),
      tr('Two'),
      tr('Three'),
      tr('Four'),
      tr('Five'),
      tr('Six'),
      tr('Seven'),
      tr('Eight'),
      tr('Nine'),
      tr('Ten'),
      tr('Eleven'),
      tr('Twelve'),
    ][n] || n.toLocaleString(locale())
  )
}
