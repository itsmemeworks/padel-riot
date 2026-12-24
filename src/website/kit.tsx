// Small pieces every part of the website shares.
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { PICTURES } from './faces'
import { label, type Name } from './league'
import type { World } from './world/types'
import { idle } from './world/idle'

export const LIME = '#D8FF3E'
export const CHALK = '#F5F6FF'
export const ORANGE = '#FF5B3D'
export const NIGHT = '#0C1240'
export const BLUE = '#2148F5'

/** The page's court, or the smaller one inside a phone. */
export const WorldContext = createContext<World>(idle)
export const useWorld = () => useContext(WorldContext)

/** A decorative profile picture. The name always sits next to it or on its button. */
export function Face({ name, className = '' }: { name: Name; className?: string }) {
  const { src, tile } = PICTURES[name]
  if (!tile) return <img className={'rw-face ' + className} src={src} alt="" draggable={false} />
  return (
    <span
      className={'rw-face ' + className}
      aria-hidden="true"
      style={{
        backgroundImage: `url(${src})`,
        backgroundSize: '300% 300%',
        backgroundPosition: `${tile[0] * 50}% ${tile[1] * 50}%`,
      }}
    />
  )
}

/** One of a few choices. */
export function Choice<T extends string>({
  name,
  value,
  set,
  items,
}: {
  name: string
  value: T
  set: (value: T) => void
  items: readonly (readonly [T, ReactNode])[]
}) {
  return (
    <div className="rw-choice" role="group" aria-label={name}>
      {items.map(([key, text]) => (
        <button type="button" key={key} aria-pressed={value === key} onClick={() => set(key)}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function FaceButton({
  name,
  pressed,
  onClick,
  children,
}: {
  name: Name
  pressed: boolean
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      className="rw-face-button"
      aria-label={label(name)}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <Face name={name} />
      {children}
    </button>
  )
}

/**
 * Timers for one run of a demo. `stop` cancels everything pending, and so does
 * unmounting. With reduced motion the steps follow each other straight away.
 */
export function useRun() {
  const world = useWorld()
  const pending = useRef(new Set<number>())
  const run = useMemo(
    () => ({
      later(f: () => void, ms: number) {
        const id = window.setTimeout(
          () => {
            pending.current.delete(id)
            f()
          },
          world.still ? Math.min(ms, 30) : ms,
        )
        pending.current.add(id)
      },
      stop() {
        for (const id of pending.current) clearTimeout(id)
        pending.current.clear()
      },
    }),
    [world],
  )
  useEffect(() => run.stop, [run])
  return run
}

export type FeatureId =
  | 'find-time'
  | 'chat'
  | 'draw'
  | 'teams'
  | 'picks'
  | 'match-day'
  | 'numbers'
  | 'replay'
  | 'cup'
/**
 * Every feature is the same component on the page and inside the phone.
 * `live` is true while it owns the court: arrange players on the way in and
 * cancel anything pending on the way out. The host clears the court itself.
 */
export type FeatureProps = { live: boolean; next: (id: FeatureId) => void }
