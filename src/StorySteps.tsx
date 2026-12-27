import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import { tr } from './language'
import { useClub } from './context'
import { useReducedMotion } from './ui'
import './story-steps.css'

/** Each player controls their own story. Tapping or switching apps pauses it. */
export function useStorySteps(count: number, exit: () => void, seconds = 6) {
  const { quiet } = useClub()
  const reduce = useReducedMotion() || quiet
  const [index, mark] = useState(0)
  const [play, run] = useState(!reduce)
  const [progress, set] = useState(0)
  const elapsed = useRef(0)
  const step = Math.max(0, Math.min(index, count - 1))
  const last = step === count - 1
  const pause = () => run(false)
  function seek(n: number, auto = false) {
    elapsed.current = 0
    set(0)
    mark(Math.min(Math.max(0, n), count - 1))
    run(auto)
  }
  const toggle = () => {
    if (play) pause()
    else if (progress === 1 && last) seek(0, true)
    else run(true)
  }
  useEffect(() => {
    if (reduce) run(false)
  }, [reduce])
  useEffect(() => {
    if (!play || count < 1) return
    function gone() {
      if (document.hidden) run(false)
    }
    gone()
    const start = performance.now() - elapsed.current
    const tick = window.setInterval(() => {
      if (document.hidden) return
      const time = performance.now() - start
      elapsed.current = time
      if (time >= seconds * 1000) {
        if (step < count - 1) {
          elapsed.current = 0
          set(0)
          mark(step + 1)
        } else {
          set(1)
          run(false)
        }
      } else set(time / (seconds * 1000))
    }, 50)
    document.addEventListener('visibilitychange', gone)
    window.addEventListener('pagehide', pause)
    return () => {
      window.clearInterval(tick)
      window.removeEventListener('pagehide', pause)
      document.removeEventListener('visibilitychange', gone)
    }
  }, [play, step, count, seconds])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]')
      )
        return
      const target = e.target as Element | null
      if (target?.closest('input,select,textarea,[contenteditable],.poster-export')) return
      if (e.key === 'Escape') exit()
      else if (e.key === 'ArrowRight') seek(step + 1)
      else if (e.key === 'ArrowLeft') seek(step - 1)
      else if (e.code === 'Space' && !target?.closest('button,a')) toggle()
      else return
      e.preventDefault()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  return { step, count, last, play, progress, seek, toggle, pause, reduce }
}
type Logic = ReturnType<typeof useStorySteps>
export function Beats({ steps }: { steps: Logic }) {
  const { count, step, progress } = steps
  return (
    <div
      className="prize-track"
      role="progressbar"
      aria-label={tr('Progress')}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={step + 1}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} data-at={i} aria-current={i === step ? 'step' : undefined}>
          <i
            style={
              { '--fraction': i < step ? 1 : i === step ? Math.max(0.03, progress) : 0 } as CSSProperties
            }
          />
        </span>
      ))}
    </div>
  )
}
export function StoryControls({ steps }: { steps: Logic }) {
  const { step, last, play, seek, toggle, progress } = steps
  const replay = last && progress === 1
  const Icon = play ? Pause : replay ? RotateCcw : Play
  return (
    <div className="story-buttons">
      <button
        type="button"
        className="icon-btn"
        aria-label={tr('Previous')}
        onClick={() => seek(step - 1)}
        disabled={!step}
      >
        <ChevronLeft aria-hidden />
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={play ? tr('Pause') : replay ? tr('Replay') : tr('Play')}
        onClick={toggle}
      >
        <Icon aria-hidden />
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={tr('Next')}
        onClick={() => seek(step + 1)}
        disabled={last}
      >
        <ChevronRight aria-hidden />
      </button>
    </div>
  )
}
export function advanceStory(e: React.MouseEvent<HTMLElement>, steps: Logic) {
  if ((e.target as Element).closest('button,a')) {
    steps.pause()
    return
  }
  const { x, width } = e.currentTarget.getBoundingClientRect()
  const factor = (e.clientX - x) / width
  if (factor < 1 / 3 && steps.step > 0) steps.seek(steps.step - 1)
  else if (factor > 2 / 3 && !steps.last) steps.seek(steps.step + 1)
  else steps.pause()
}
