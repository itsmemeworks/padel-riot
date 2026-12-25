// Time on the court. It stops while the tab is hidden, so nobody comes back
// to a pile of half-finished moves.
import { slowInOut } from './tools'

export type Running = { stop(): void }
type Job = {
  start: number
  ms: number
  step: ((t: number) => void) | null
  end?: () => void
  ease: (t: number) => number
}
export function createClock(still: boolean) {
  const jobs = new Set<Job>()
  let ms = 0
  const add = (job: Job): Running => {
    jobs.add(job)
    return { stop: () => void jobs.delete(job) }
  }
  const clock = {
    /** Seconds since the court opened, and since the last frame. */
    now: 0,
    dt: 0,
    still,
    width: 1,
    height: 1,
    /** Runs `step` from 0 to 1. With reduced motion it goes straight to 1. */
    tween(length: number, step: (t: number) => void, end?: () => void, ease = slowInOut): Running {
      if (!clock.still) return add({ start: ms, ms: length, step, end, ease })
      step(1)
      end?.()
      return { stop() {} }
    },
    /** A plain delay, which reduced motion doesn't shorten. */
    wait: (length: number, end: () => void) =>
      add({ start: ms, ms: length, step: null, end, ease: slowInOut }),
    advance(seconds: number) {
      clock.dt = Math.min(0.034, seconds)
      clock.now += clock.dt
      ms += Math.min(0.1, seconds) * 1000
      for (const job of jobs) {
        const t = Math.max(0, Math.min(1, (ms - job.start) / job.ms))
        job.step?.(job.ease(t))
        if (t >= 1 && jobs.delete(job)) job.end?.()
      }
    },
    /** The visitor asked for less motion: finish every move now. */
    settle() {
      for (const job of jobs) {
        if (!job.step || !jobs.delete(job)) continue
        job.step(1)
        job.end?.()
      }
    },
  }
  return clock
}
export type Clock = ReturnType<typeof createClock>
