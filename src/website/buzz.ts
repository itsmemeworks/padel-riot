/** A small shake from a phone that can. */
export const buzz = (pattern: number | number[]) => {
  navigator.vibrate?.(pattern)
}
