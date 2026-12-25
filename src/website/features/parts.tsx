// What the nine demos have in common.
import { RotateCcw } from 'lucide-react'
import { useEffect, useEffectEvent, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react'
import { useRun, useWorld } from '../kit'
import { pock } from '../sfx'
import { idle } from '../world/idle'

/** A choice the page and the phones share, so a demo picks up where you left it. */
export function shared<T>(first: T) {
  let value = first
  const readers = new Set<() => void>()
  return {
    first,
    get: () => value,
    set(next: Partial<T>) {
      value = { ...value, ...next }
      for (const f of readers) f()
    },
    subscribe(f: () => void) {
      readers.add(f)
      return () => {
        readers.delete(f)
      }
    },
  }
}
export const useShared = <T,>(store: ReturnType<typeof shared<T>>) =>
  useSyncExternalStore(store.subscribe, store.get, () => store.first)

/**
 * Runs `enter` each time this demo gets the court, including when the 3D turns
 * up late and replaces an idle one. Leaving cancels every step still pending.
 * `court` ignores everything while another scene has the real one.
 */
export function useCourt(live: boolean, enter: () => void, leave?: () => void) {
  const world = useWorld()
  const run = useRun()
  const onEnter = useEffectEvent(enter)
  const onLeave = useEffectEvent(() => leave?.())
  useEffect(() => {
    if (!live) return
    run.stop()
    onEnter()
    return () => {
      run.stop()
      onLeave()
    }
  }, [live, world, run])
  return { court: live ? world : idle, run, still: world.still }
}

/**
 * What just happened. `room` lists the longest things it may have to say, and
 * the line keeps enough space for them, so no outcome moves the page.
 */
export function Say({
  children,
  room,
  quiet = false,
}: {
  children: ReactNode
  room: readonly string[]
  /** For words that change several times a second. */
  quiet?: boolean
}) {
  const longest = [...new Set(room)].sort((a, b) => b.length - a.length).slice(0, 4)
  return (
    <p className="rw-say" aria-live={quiet ? 'off' : 'polite'}>
      <span>{children}</span>
      {longest.map((text) => (
        <i key={text} data-room={text} aria-hidden="true" />
      ))}
    </p>
  )
}

/** The outcome and what to do about it. Side by side on a short screen. */
export function Foot({ children, acts }: { children: ReactNode; acts: ReactNode }) {
  return (
    <div className="rw-d-foot">
      {children}
      <div className="rw-acts">{acts}</div>
    </div>
  )
}

/** A button that isn't ready keeps the focus, and says no when it's pressed. */
export function Act({
  children,
  onClick,
  off = false,
  soft = false,
  again = false,
}: {
  children: ReactNode
  onClick: () => void
  off?: boolean
  soft?: boolean
  /** Shrinks to an icon when space is short. */
  again?: boolean
}) {
  const { still } = useWorld()
  function press(e: MouseEvent<HTMLButtonElement>) {
    if (!off) return onClick()
    pock(0.6)
    if (!still)
      e.currentTarget.animate(
        [0, -5, 5, -3, 2, 0].map((x) => ({ translate: x + 'px 0' })),
        { duration: 300 },
      )
  }
  return (
    <button
      type="button"
      className={'rw-btn' + (soft ? ' soft' : '') + (again ? ' rw-d-again' : '')}
      aria-disabled={off || undefined}
      onClick={press}
    >
      {again && <RotateCcw size={20} aria-hidden="true" />}
      <span>{children}</span>
    </button>
  )
}

export function shuffle<T>(items: readonly T[]) {
  const next = [...items]
  for (let i = next.length - 1; i; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}
