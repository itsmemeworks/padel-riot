import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { beat, enableSound } from './sound'
import { cues, settledAt, type Roles } from './draw-clock'
import { useClub } from './context'
import { useReducedMotion } from './ui'

// Audio, light and haptics share a clock with the faces. Only the viewer's
// deliberate pause, replay or skip can change where they join the timeline.
export function useDrawClock(roles: Roles, id: string, offset: number) {
  const { quiet, sound, pref, voices } = useClub()
  const motionOff = useReducedMotion()
  const still = quiet || motionOff
  const { teams, end } = roles
  const finish = settledAt(roles)
  const [time, seek] = useState(still ? finish : Math.min(finish, offset))
  const [paused, pause] = useState(false)
  const [repeats, repeat] = useState(0)
  const [skips, jump] = useState(0)
  const last = useRef(offset - 1)
  const dialog = useRef<HTMLDialogElement>(null)
  const audio = useRef({ sound, voices })
  audio.current = { sound, voices }
  useLayoutEffect(() => {
    const screen = dialog.current!
    const button = document.activeElement
    if (!screen.open) screen.showModal()
    screen.querySelector('button')?.focus({ preventScroll: true })
    return () => {
      screen.close()
      requestAnimationFrame(() => {
        if (
          button instanceof HTMLElement &&
          button.isConnected &&
          !document.querySelector('.arena-overlay')
        )
          button.focus({ preventScroll: true })
      })
    }
  }, [])
  const ended = time >= finish
  useEffect(() => {
    if (still) {
      seek(finish)
      return
    }
    if (paused || ended) return
    const beats = cues(teams)
    const epoch = performance.now() - time
    const deadline = Date.now() + finish - time
    let request = 0
    function step(now: number) {
      const elapsed = Math.max(now - epoch, finish + Date.now() - deadline)
      const t = Math.min(finish, Math.max(elapsed, last.current))
      if (t > last.current) {
        if (!document.hidden)
          for (const { at, kind, pitch } of beats) {
            if (at <= last.current || at > t || elapsed - at >= 110) continue
            if (audio.current.sound) {
              beat(kind, pitch)
              if (!at) audio.current.voices.play('draw', id)
              if (kind === 'payoff') audio.current.voices.play(teams ? 'teams' : 'reserve', id)
            }
            if (kind !== 'rise')
              navigator.vibrate?.(
                kind === 'tick' ? 6 : kind === 'payoff' ? [30, 55, 20] : kind === 'land' ? 18 : 25,
              )
          }
        last.current = t
        seek(t)
      }
      if (t < finish) request = requestAnimationFrame(step)
    }
    const resume = () => {
      cancelAnimationFrame(request)
      step(performance.now())
    }
    const timer = window.setTimeout(resume, Math.ceil(finish - time) + 1)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', resume)
    request = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(request)
      clearTimeout(timer)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [id, teams, paused, ended, still, repeats, skips, finish])
  const skip = () => {
    pause(false)
    if (sound && time < end) {
      beat('payoff')
      voices.play(teams ? 'teams' : 'reserve', id)
    }
    seek(finish)
    jump((x) => x + 1)
  }
  const replay = () => {
    if (sound) enableSound()
    last.current = -1
    seek(0)
    pause(false)
    repeat((n) => n + 1)
  }
  return {
    dialog,
    sound,
    time,
    skip,
    replay,
    paused,
    pause,
    done: time >= end,
    still,
    repeats,
    toggle: () => pref('sound', !sound),
  }
}
