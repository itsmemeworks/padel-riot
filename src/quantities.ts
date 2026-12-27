import { tr } from './language'

// The number that governs a noun can follow a player name or another count.
// Translate the whole sentence so each language can choose its own word order.
export const forms = {
  '{0} matches': ['{0} match', 0],
  '{0} draws': ['{0} draw', 0],
  '{0} results': ['{0} result', 0],
  '{0} points': ['{0} point', 0],
  '{0} games': ['{0} game', 0],
  '{0} new badges': ['{0} new badge', 0],
  '{0} matches waiting': ['{0} match waiting', 0],
  '{0} comebacks': ['{0} comeback', 0],
  '{0} wins in a row': ['{0} win in a row', 0],
  '{0} defeats in a row': ['{0} defeat in a row', 0],
  '{0} wins from {1}': ['{0} win from {1}', 0],
  'Only {0} matches': ['Only {0} match', 0],
  '{0} wins from {1} on the same side.': ['{0} win from {1} on the same side.', 0],
  '{0} · {1} wins from {2}': ['{0} · {1} win from {2}', 1],
  '{0}, {1} wins': ['{0}, {1} win', 1],
  '{0} & {1}, {2} wins': ['{0} & {1}, {2} win', 2],
  '{0} games in a match': ['{0} game in a match', 0],
  '{0} hours booked': ['{0} hour booked', 0],
  '{0}, {1} prediction points': ['{0}, {1} prediction point', 1],
  '{0} right from {1} calls, and {2} of them exact.': ['{0} right from {1} call, and {2} of them exact.', 1],
  '{0} calls, {1} right, {2} exact': ['{0} call, {1} right, {2} exact', 0],
  '{0} meetings. The last one was a draw.': ['{0} meeting. The last one was a draw.', 0],
  '{0} meetings. {1} took the last one.': ['{0} meeting. {1} took the last one.', 0],
  '{0} meetings, oldest first.': ['{0} meeting, oldest first.', 0],
  '{0} wins from {1} together. The best rate of any pair with five matches.': ['{0} win from {1} together. The best rate of any pair with five matches.', 0],
  '{0} more line-ups': ['{0} more line-up', 0],
  'Top for {0} matches': ['Top for {0} match', 0],
  '#{0} for the last {1} matches': ['#{0} for the last {1} match', 1],
  '{0}, {1} matches': ['{0}, {1} match', 1],
  '{0} of {1} matches': ['{0} of {1} match', 1],
  '{0} pairs pulling their weight': ['{0} pair pulling their weight', 0],
  '{0} sets to {1}': ['{0} set to {1}', 0],
  '{0} places': ['{0} place', 0],
} as const

export function quantity(key: keyof typeof forms, ...args: (string | number)[]) {
  const [one, slot] = forms[key]
  const n = String(args[slot]).replace(/^[-−+]/, '')
  return tr(n === '1' ? one : key, ...args)
}
