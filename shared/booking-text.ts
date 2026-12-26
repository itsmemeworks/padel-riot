// Teams check a ticket against the words they pasted. Keep the source span of
// each code unit through normalisation, including CRLF and expanded 12h clocks.
// Offsets use UTF-16 everywhere (JS strings, Swift NSString and Kotlin String).
export type BookingHighlight = {
  field: 'day' | 'time' | 'venue' | 'court' | 'players'
  start: number
  end: number
}

export class BookingText {
  constructor(
    readonly text: string,
    private first?: number[],
    private last?: number[],
  ) {}

  sub(start: number, end: number) {
    return new BookingText(
      this.text.slice(start, end),
      this.first?.slice(start, end) ?? Array.from({ length: end - start }, (_, i) => i + start),
      this.last?.slice(start, end) ?? Array.from({ length: end - start }, (_, i) => i + start + 1),
    )
  }
  match(pattern: RegExp) {
    const m = this.text.match(pattern)
    if (!m || m.index === undefined) return
    return this.sub(m.index, m.index + m[0].length)
  }
  span(field: BookingHighlight['field'], start: number, end: number): BookingHighlight {
    return { field, start: this.first?.[start] ?? start, end: this.last?.[end - 1] ?? end }
  }
  // A replacement inherits the matched span. Nothing is found by searching
  // for a second occurrence of the same digit or word afterwards.
  replace(pattern: RegExp, withText: string | ((match: RegExpExecArray) => string)) {
    const first: number[] = [],
      last: number[] = []
    let cursor = 0,
      text = ''
    const copy = (end: number) => {
      text += this.text.slice(cursor, end)
      while (cursor < end) {
        first.push(this.first?.[cursor] ?? cursor)
        last.push(this.last?.[cursor] ?? cursor + 1)
        cursor++
      }
    }
    for (const m of this.text.matchAll(
      pattern.global ? pattern : new RegExp(pattern.source, pattern.flags + 'g'),
    )) {
      copy(m.index)
      const replacement = typeof withText === 'string' ? withText : withText(m)
      text += replacement
      cursor = m.index + m[0].length
      for (let i = 0; i < replacement.length; i++) {
        first.push(this.first?.[m.index] ?? m.index)
        last.push(this.last?.[cursor - 1] ?? cursor)
      }
      if (!pattern.global) break
    }
    if (!cursor) return this
    copy(this.text.length)
    return new BookingText(text, first, last)
  }

  folded() {
    return this.replace(/\p{L}\p{M}*/gu, ([letter]) =>
      letter
        .normalize('NFD')
        .replace(/\p{M}+/gu, '')
        .toLowerCase(),
    )
  }
}
