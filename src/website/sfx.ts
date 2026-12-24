// Court sounds, made on the spot. Silent until a visitor turns them on.
import { useSyncExternalStore } from 'react'

let audio: AudioContext | undefined
let on = false
const readers = new Set<() => void>()
const subscribe = (f: () => void) => {
  readers.add(f)
  return () => {
    readers.delete(f)
  }
}
export const useSound = () =>
  useSyncExternalStore(
    subscribe,
    () => on,
    () => false,
  )
export function setSound(next: boolean) {
  on = next
  if (on) {
    try {
      audio ??= new AudioContext()
      void audio.resume().catch(() => {})
    } catch {
      /* Some browsers block audio altogether. The page works without it. */
    }
  }
  for (const f of readers) f()
}
function tone(
  from: number,
  to: number,
  s: number,
  gain = 0.16,
  type: OscillatorType = 'sine',
  wait = 0,
) {
  if (!on || audio?.state !== 'running') return
  const at = audio.currentTime + wait
  const source = audio.createOscillator()
  const volume = audio.createGain()
  source.type = type
  source.frequency.setValueAtTime(from, at)
  source.frequency.exponentialRampToValueAtTime(to, at + s)
  volume.gain.setValueAtTime(gain, at)
  volume.gain.exponentialRampToValueAtTime(0.001, at + s)
  source.connect(volume).connect(audio.destination)
  source.start(at)
  source.stop(at + s)
}
/** Ball on racket. Higher k, higher note. */
export function pock(k = 1) {
  tone(520 * k, 150 * k, 0.11, 0.2, 'triangle')
  tone(1500 * k, 500, 0.03, 0.06, 'square')
}
export const thud = () => tone(130, 45, 0.3, 0.32)
export const cheer = () =>
  [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.1, 'triangle', i * 0.09))
export const groan = () =>
  [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.34, 0.1, 'triangle', i * 0.17))
export const buzz = (pattern: number | number[]) => {
  navigator.vibrate?.(pattern)
}
