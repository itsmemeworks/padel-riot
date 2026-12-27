import { counts, scoreError, type Score } from '../shared/model.js'

type Set = Score['sets'][number]
type Side = 0 | 1
export type Input =
  | 'a'
  | 'b'
  | number
  | { set: number }
  | { team: Side; n: number }
  | 'stop'
  | 'one'
  | 'level'
  | 'extra'
  | 'tie'
  | 'time'
  | 'normal'
  | 'clear'
export type Pad = {
  sets: Set[]
  cursor: number
  side: Side | null
  suggested: boolean
  tie: boolean
  clock: number | null
  half: [number | null, number | null]
  stopped: boolean
}

const winner = (pair?: Set): Side | null =>
  !pair || pair[0] === pair[1] ? null : pair[0] > pair[1] ? 0 : 1
export function begin(score?: Score, final = false): Pad {
  const sets: Set[] = []
  for (const pair of score?.sets.slice(0, 3) ?? []) {
    if (!pair[0] && !pair[1]) break
    sets.push([...pair])
  }
  const last = sets.length - 1
  const tie = !!score?.tiebreak && last >= 1
  const clock = score?.timed && !tie ? Math.min(2, Math.max(0, score.sets.length - 1)) : null
  const stopped = final && last >= 0
  const done = stopped || last === 2 || (last === 1 && winner(sets[0]) === winner(sets[1]))
  const cursor = clock ?? (done ? last : last + 1)
  const suggested = cursor === 1 && last === 0 && clock === null
  return {
    sets,
    cursor,
    tie,
    clock,
    half: clock === null ? [null, null] : (sets[clock] ?? [null, null]),
    side: winner(sets[suggested ? 0 : cursor]),
    suggested,
    stopped,
  }
}
export const result = (p: Pad): Score => ({ sets: p.sets, tiebreak: p.tie, timed: p.clock !== null })
export function forDraft(p: Pad): Score | undefined {
  if (!p.sets.length) return
  return { ...result(p), timed: p.clock === p.sets.length - 1 }
}
export const canPlayTie = (p: Pad) =>
  p.sets.length >= 2 &&
  !scoreError({ sets: p.sets.slice(0, 2), tiebreak: false, timed: false }) &&
  winner(p.sets[0]) !== winner(p.sets[1])
export function sendable(p: Pad) {
  if (p.cursor >= p.sets.length || (p.clock !== null && p.clock !== p.sets.length - 1)) return false
  const score = result(p)
  return (
    !scoreError(score) &&
    (p.stopped || p.sets.length === 3 || p.clock !== null || Math.max(...counts(score).sets) === 2)
  )
}

function replace(p: Pad, pair: Set) {
  const sets = p.sets.slice()
  sets[p.cursor] = pair
  const move =
    !p.stopped &&
    p.cursor + 1 === sets.length &&
    sets.length < 3 &&
    (sets.length === 1 || winner(sets[0]) !== winner(sets[1]))
  return {
    ...p,
    sets,
    ...(move
      ? { cursor: sets.length, suggested: sets.length === 1, side: sets.length === 1 ? p.side : null }
      : {}),
  }
}

/** A pure key press. Undo lives with the screen, never in the persisted score. */
export function step(p: Pad, key: Input): Pad {
  const { cursor, side, sets, clock } = p
  if (typeof key === 'number') {
    if (side === null || clock === cursor || !Number.isInteger(key) || key < 0) return p
    const tie = p.tie && cursor === 2
    if (key > (tie ? 97 : 6)) return p
    const high = tie ? Math.max(10, key + 2) : key < 5 ? 6 : 7
    return replace(p, side === 0 ? [high, key] : [key, high])
  }
  if (typeof key === 'object') {
    if ('set' in key) {
      const i = key.set
      if (!Number.isInteger(i) || i < 0 || i > Math.min(2, sets.length) || (clock !== null && i > clock))
        return p
      return {
        ...p,
        cursor: i,
        side: winner(sets[i]),
        suggested: false,
        stopped: p.stopped && i < sets.length,
      }
    }
    if (clock !== cursor || key.n < 0 || key.n > 6 || !Number.isInteger(key.n)) return p
    const half: Pad['half'] = [...p.half]
    half[key.team] = key.n
    const [a, b] = half
    const next = sets.slice(0, clock)
    if (a !== null && b !== null && a + b > 0) next.push([a, b])
    return { ...p, half, sets: next }
  }
  switch (key) {
    case 'a':
    case 'b': {
      if (cursor === clock) return p
      const side = key === 'a' ? 0 : 1
      const pair = sets[cursor]
      const next = sets.slice()
      if (pair && winner(pair) !== side) next[cursor] = [pair[1], pair[0]]
      return { ...p, side, suggested: false, sets: next }
    }
    case 'stop':
    case 'level':
    case 'one': {
      if (key === 'one' && !sets.length) return { ...begin(), stopped: true }
      const n = key === 'stop' ? sets.length : key === 'one' ? 1 : 2
      if (!n || n > sets.length || (key === 'level' && !canPlayTie(p))) return p
      return begin(
        { ...result(p), sets: sets.slice(0, n), tiebreak: n === 3 && p.tie, timed: clock === n - 1 },
        true,
      )
    }
    case 'extra':
    case 'tie':
      if (sets.length < 2 || clock !== null || (key === 'tie' && !canPlayTie(p))) return p
      return { ...begin(), sets: sets.slice(0, 2), tie: key === 'tie', cursor: 2 }
    case 'time': {
      const i = Math.min(sets.length, 2)
      return { ...begin(), sets: sets.slice(0, i), clock: i, cursor: i }
    }
    case 'normal':
      return begin({ sets: sets.slice(0, clock ?? 2), tiebreak: false, timed: false })
    case 'clear':
      return begin()
  }
}
