// Days, lists and numbers, in the visitor's language.
import { locale, tr } from '../../language'
import { label, type Name } from '../league'

/** The poll runs Thursday to Sunday. These are the dates of the sample match. */
const day = (index: number) => Date.UTC(2026, 11, 17 + index)
export const dayName = (index: number, weekday: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat(locale(), { weekday, timeZone: 'UTC' }).format(day(index))

/** Weekdays and months are lower case in many languages. Sentences aren't. */
export const sentence = (text: string) => text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1)

/** “Friday evening” */
export function slotName([index, part]: readonly [day: number, part: number]) {
  const name = dayName(index)
  return part === 0
    ? tr('{0} morning', name)
    : part === 1
      ? tr('{0} afternoon', name)
      : tr('{0} evening', name)
}
export const partName = (part: number) =>
  part === 0 ? tr('Mornings') : part === 1 ? tr('Afternoons') : tr('Evenings')

/** “Jay, Finn and Zoe” */
export const list = (names: readonly Name[]) =>
  new Intl.ListFormat(locale(), { type: 'conjunction' }).format(names.map(label))

/** From 0 to 100. */
export const percent = (value: number, digits = 0) =>
  new Intl.NumberFormat(locale(), {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value / 100)

/** Turf paint is always in capitals. */
export const capitals = (text: string) => text.toLocaleUpperCase(locale())

/** “7–5”, kept on one line. */
export const score = (a: number, b: number) => `${a}\u2060–\u2060${b}`
