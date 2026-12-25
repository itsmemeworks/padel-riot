// What every screen on Maya's phone can ask of the phone it's on.
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  type Dispatch,
} from 'react'
import { NAMES } from '../league'
import { BLUE } from '../kit'
import type { World } from '../world/types'
import { idle } from '../world/idle'
import type { Action, Evening } from './evening'
import { skyOf, type Look } from './looks'
import { clearCourt } from './phoneWorld'

/**
 * How a screen frames the court. `w` metres have to fit across the room the
 * words leave, and `tall` metres down it, whatever language they're in.
 */
export type Shot = {
  w: number
  tall?: number
  /** The floodlights are up, and nine metres tall. */
  lit?: boolean
  /** Only worth drawing when the sheet is beside the words, not under them. */
  aside?: boolean
  /** Somebody at the back has something to say. */
  talk?: boolean
  az?: number
  el?: number
  x?: number
  y?: number
  z?: number
}
export type Phone = {
  world: World
  /** This phone has the court and time is running. */
  live: boolean
  /** The full-screen app rather than the phone on the page. */
  full: boolean
  /** Leave the full-screen app to name a squad. */
  start?: () => void
  evening: Evening
  send: Dispatch<Action>
  shoot(shot: Shot): void
  setLook(look: Look): void
  announce(text: string): void
  /** Tell the phone when this piece of screen changes size. */
  watch(el: Element): () => void
}
export const PhoneContext = createContext<Phone | null>(null)
export function usePhone() {
  const phone = useContext(PhoneContext)
  if (!phone) throw Error('Only for screens on the phone')
  return phone
}

/** Timers that keep their length with reduced motion: they're for reading. */
export function useTimers() {
  const pending = useRef(new Set<number>())
  const timers = useMemo(
    () => ({
      after(ms: number, f: () => void) {
        const id = window.setTimeout(() => {
          pending.current.delete(id)
          f()
        }, ms)
        pending.current.add(id)
      },
      stop() {
        for (const id of pending.current) clearTimeout(id)
        pending.current.clear()
      },
    }),
    [],
  )
  useEffect(() => timers.stop, [timers])
  return timers
}
export type Timers = ReturnType<typeof useTimers>

/**
 * Set the court for a screen, and clear it on the way out. Runs again when the
 * phone gets the court back, when the 3D arrives late and when `scene` changes.
 */
export function useScene(scene: string, enter: (world: World, timers: Timers) => void) {
  const { world, live } = usePhone()
  const timers = useTimers()
  const onEnter = useEffectEvent(enter)
  useEffect(() => {
    if (!live) return
    onEnter(world, timers)
    return () => {
      timers.stop()
      clearCourt(world, NAMES)
    }
  }, [live, world, timers, scene])
  return { court: live ? world : idle, timers, still: world.still }
}

/** Colour, floodlights and turf. */
export function useLook(look: Look, { flood = 0, light = 1, turf = BLUE } = {}) {
  const { world, live, full, setLook } = usePhone()
  useLayoutEffect(() => setLook(look), [look, setLook])
  useEffect(() => {
    if (live || !full) world.setSky(skyOf(look))
  }, [world, live, full, look])
  useEffect(() => {
    if (!live) return
    world.S.flood = flood
    world.S.light = light
    world.turf(turf)
  }, [world, live, flood, light, turf])
}
export function useShot(shot: Shot) {
  const { shoot } = usePhone()
  const aim = useEffectEvent(() => shoot(shot))
  const key = JSON.stringify(shot)
  useLayoutEffect(() => aim(), [key, shoot])
}
