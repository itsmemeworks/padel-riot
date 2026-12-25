import { z } from 'zod'

// The full name stays on the existing nickname schema. This count applies
// only to the new label used on the court.
const splitter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
export const letters = (value: string) => Array.from(splitter.segment(value), (s) => s.segment)
export const courtLimit = 6
export const courtBytes = 192
export const tidyCourt = (x: string) =>
  x
    .normalize('NFC')
    .replace(/\p{Zs}+/gu, ' ')
    .replace(/^ | $/g, '')
const courtKey = (x: string) =>
  tidyCourt(x).normalize('NFKC').toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ')
const hasText = /[\p{L}\p{N}]/u
const normal = /^[\p{L}\p{N}][\p{L}\p{N}\p{M}]*$/u
const emoji =
  /^(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?\p{Emoji_Modifier}?)*|\u{1F3F4}[\u{E0061}-\u{E007A}]+\u{E007F})$/u
const bytes = new TextEncoder()
const validLetter = (s: string) =>
  /^[ '\u2018\u2019\u2010\u2011-]$/u.test(s) ||
  (!/\p{Default_Ignorable_Code_Point}/u.test(s) && normal.test(s)) ||
  emoji.test(s)
export function validCourt(x: string) {
  if (!hasText.test(x) || bytes.encode(x).length > courtBytes) return false
  const pieces = letters(x)
  return pieces.length <= courtLimit && pieces.every(validLetter)
}
export const courtName = z.string().max(512).transform(tidyCourt).refine(validCourt)
type Label = { name: string; courtName?: string; confirmCourtName?: boolean; retired?: boolean }
export const firstCourt = (full: string) => {
  const first = full.trim().split(/\s+/u)[0]
  const result = courtName.safeParse(first)
  return result.success ? result.data : ''
}
export function usedCourts(users: readonly Label[]) {
  return new Set(users.flatMap((p) => (!p.retired && p.courtName ? [courtKey(p.courtName)] : [])))
}
export function occupied(value: string, used: ReadonlySet<string>) {
  return used.has(courtKey(value))
}
function variations(full: string) {
  const words = full.trim().split(/\s+/u),
    first = letters(words[0])
  const short =
    first.length > courtLimit
      ? [5, 3, 4]
          .map((n) => first.slice(0, n).join(''))
          .filter((x) => /[aeiouyà-ÿ]/iu.test(x) && !/[aeiou]$/iu.test(x))
          .slice(0, 2)
      : [words[0]]
  const last = words.length > 1 ? letters(words.at(-1)!)[0]?.toUpperCase() : ''
  return { short: [...short, ...(last ? [first[0]?.toUpperCase() + last] : [])], last }
}
export function courtFeedback(input: string, full: string, used: ReadonlySet<string> = new Set()) {
  const value = tidyCourt(input),
    count = letters(value).length
  const issue = !value
    ? 'empty'
    : !hasText.test(value)
      ? 'blank'
      : count > courtLimit
        ? 'long'
        : !validCourt(value)
          ? 'invalid'
          : occupied(value, used)
            ? 'taken'
            : ''
  const { last, short } = variations(full)
  const options =
    issue === 'taken'
      ? [last ? value + ' ' + last : '', value + ' 2', ...short]
      : issue === 'long'
        ? variations(value).short
        : short
  const suggestions = [...new Set(options.map(tidyCourt))]
    .filter((s) => validCourt(s) && !occupied(s, used))
    .slice(0, 3)
  return { value, count, issue, over: Math.max(0, count - courtLimit), suggestions }
}
export function nextCourt(full: string, used: ReadonlySet<string>) {
  const first = firstCourt(full)
  if (first && !occupied(first, used)) return first
  const available = courtFeedback(first, full, used).suggestions
  if (available.length) return available[0]
  const stem = letters(full.trim().split(/\s+/u)[0]).filter(validLetter).slice(0, 4)
  // This also covers historic full names made solely of punctuation.
  for (let i = 2; ; i++) {
    const number = i < 1_000_000 ? String(i) : i.toString(36).toUpperCase()
    const option = tidyCourt(stem.slice(0, Math.min(4, courtLimit - number.length)).join('') + number)
    if (validCourt(option) && !occupied(option, used)) return option
    if (!occupied(number, used) && !validCourt(option) && validCourt(number)) return number
  }
}
// A restored legacy header is upgraded on read. Its next successful compare
// and swap persists the deterministic result and the private confirmation flag.
export function assignCourts(users: Label[]) {
  if (users.every((p) => p.retired || p.courtName)) return
  const used = usedCourts(users)
  for (const p of users) {
    if (p.retired || p.courtName) continue
    p.courtName = nextCourt(p.name, used)
    p.confirmCourtName = true
    used.add(courtKey(p.courtName))
  }
}
