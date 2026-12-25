// What the numbers sound like when your mates read them out.
import { locale, tr } from '../../language'
import { playerRGB } from '../../../shared/avatars.js'
import { label, memberOf, type Name } from '../league'
import { recordOf, type StatsPair } from './data'

const date = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', ...options }).format(new Date(day))
export const dayAndMonth = (day: string) => date(day, { day: 'numeric', month: 'long' })
export const shortMonth = (day: string) => date(day, { month: 'short' }).replace('.', '')
const rates = () =>
  new Intl.NumberFormat(locale(), {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
/** 63.9 becomes 63.9%, or 63,9 % where that's how it's written. */
export const percent = (value: number) => rates().format(value / 100)
/** The same, in pieces, so the sign can be set smaller than the number. */
export const figure = (value: number) => rates().formatToParts(value / 100)
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n)

/** The colour everyone has in the app. */
export const colourOf = (name: Name) =>
  '#' + playerRGB(memberOf(name).colour).toString(16).padStart(6, '0')

/** The big line over the race. `gap` is how many points clear they are. */
export function headline(top: Name, gap: number, rewound: boolean) {
  if (rewound) return tr('{0} was top.', label(top))
  return gap < 1 ? tr('{0}’s top. Just.', label(top)) : tr('{0}’s top.', label(top))
}

/** One cell of the grid, in words. */
export function pairLabel(pair: StatsPair) {
  const [won, lost] = recordOf(pair)
  const [a, b] = [label(pair.a), label(pair.b)]
  return pair.together
    ? tr('{0} with {1}: {2}–{3}', a, b, won, lost)
    : tr('{0} against {1}: {2}–{3}', a, b, won, lost)
}

export function verdict(pair: StatsPair) {
  const [won, lost] = recordOf(pair)
  const played = won + lost
  if (pair.together) {
    if (!played) return tr('Never on the same side. Somebody knows why.')
    if (won > 2 * lost) return tr('Won {0} of {1} together. Never split them up.', won, played)
    if (won >= lost) return tr('Won {0} of {1} together. It works. Mostly.', won, played)
    return tr('Won {0} of {1} together. They’ve had a word about the formation.', won, played)
  }
  if (!played) return tr('Never played each other. Both claim they’d win.')
  if (won === lost) return tr('Dead level. Neither will admit it.')
  const [top, bottom] = won > lost ? [label(pair.a), label(pair.b)] : [label(pair.b), label(pair.a)]
  const by = Math.abs(won - lost)
  if (by === 1) return tr('{0} by one. It comes up a lot.', top)
  if (by === 2) return tr('{0} leads by two. “About even,” says {1}.', top, bottom)
  if (by === 3) return tr('{0} leads by three. “About even,” says {1}.', top, bottom)
  if (by === 4) return tr('{0} leads by four. “About even,” says {1}.', top, bottom)
  if (by === 5) return tr('{0} leads by five. “About even,” says {1}.', top, bottom)
  if (by === 6) return tr('{0} leads by six. “About even,” says {1}.', top, bottom)
  if (by === 7) return tr('{0} leads by seven. “About even,” says {1}.', top, bottom)
  return tr('{0} by {1}. Best not to mention it.', top, by)
}
