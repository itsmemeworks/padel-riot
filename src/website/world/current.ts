// The court arrives after the words. Until then everyone talks to an idle one.
import { useSyncExternalStore } from 'react'
import { idle } from './idle'
import type { Stage } from './types'

let current: Stage = idle
const readers = new Set<() => void>()
const subscribe = (f: () => void) => {
  readers.add(f)
  return () => {
    readers.delete(f)
  }
}
export const stage = () => current
export const useStage = () => useSyncExternalStore(subscribe, stage, () => idle)
export function raise(next: Stage) {
  current = next
  for (const f of readers) f()
}
