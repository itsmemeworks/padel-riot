// What the visitor's link asked for: #numbers/rivals/maya/finn puts those two
// on court, #targets opens the cup with the badges out.
import { useSyncExternalStore } from 'react'
import { NAMES, type Name } from './league'

export type LinkedPair = { a: Name; b: Name; together: boolean }
export type Linked = { pair?: LinkedPair; prize?: 'badge' }

const nothing: Linked = {}
let linked: Linked = nothing
const readers = new Set<() => void>()
const subscribe = (f: () => void) => {
  readers.add(f)
  return () => {
    readers.delete(f)
  }
}
const theLink = () => linked
export const useLinked = () => useSyncExternalStore(subscribe, theLink, () => nothing)

/** The two players in a shareable link, if it names two of them. */
export function pairIn(path: string): LinkedPair | undefined {
  const [, mode, a, b] = /^numbers\/(partners|rivals)\/([a-z]+)\/([a-z]+)$/.exec(path) ?? []
  const known = (n: string): n is Name => (NAMES as readonly string[]).includes(n)
  if (!mode || a === b || !known(a) || !known(b)) return
  return { a, b, together: mode === 'partners' }
}
export const pairPath = ({ a, b, together }: LinkedPair) =>
  `numbers/${together ? 'partners' : 'rivals'}/${a}/${b}`

/** Read the address. Only the page's router calls this. */
export function readLink(path: string) {
  const pair = pairIn(path)
  linked = pair ? { pair } : path === 'targets' ? { prize: 'badge' } : nothing
  for (const f of readers) f()
}

/**
 * The visitor chose another pair. If they arrived on a pair's own link, the
 * address follows their choice so that sharing it again shows the same two.
 */
export function linkPair(pair: LinkedPair) {
  if (!linked.pair) return
  const { a, b, together } = linked.pair
  if (a === pair.a && b === pair.b && together === pair.together) return
  linked = { pair }
  history.replaceState(history.state, '', '#' + pairPath(pair))
  for (const f of readers) f()
}
