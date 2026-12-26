import { useEffect, useMemo, useState, useLayoutEffect, useRef } from 'react'
import { Share2, Volume2, VolumeX, X } from 'lucide-react'
import { type Badge } from '../shared/badges'
import { targets } from '../shared/stats'
import { useClub } from './context'
import { name, pretty, confirmed } from './display'
import { tr } from './language'
import { stash, Stack } from './ui'
import { Medal, useHonours } from './ClubMedal'
import { badgeAnswer } from './Achievements'
import { StatProof } from './StatProof'
import { ping } from './sound'
import './award.css'

// The seen set belongs to this player in this browser. The server owns the
// result reveal. Let it finish first, even if it takes another sync to claim.
export function Unlock({ paused, result }: { paused: boolean; result?: string }) {
  const { g, me, now } = useClub()
  const final = g.games.filter((m) => m.starts <= now && confirmed(m, now)).length
  const earned = useMemo(() => targets(g, me, now).filter((b) => b.earned), [g, me, final])
  const [fresh, show] = useState<string[]>([])
  const [visible, awake] = useState(!document.hidden)
  const [retry, tick] = useState(0)
  const justPlayed = useRef<string | undefined>(undefined)
  const baseline = useRef<string | null>(null)
  useEffect(() => {
    const sync = () => awake(!document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])
  useEffect(() => {
    if (result) justPlayed.current = result
    if (!visible || paused || result) return
    const key = 'earned:' + g.id + ':' + me
    const before = stash(key) ?? baseline.current
    const next = earned.map((b) => b.key).join(',')
    if (before === next) {
      justPlayed.current = undefined
      return
    }
    const seen = new Set(before?.split(','))
    const add = earned.filter((b) =>
      before === null ? justPlayed.current && b.game === justPlayed.current : !seen.has(b.key),
    )
    if (
      add.length &&
      (document.activeElement?.matches('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open]'))
    ) {
      const timer = window.setTimeout(() => tick((x) => x + 1), 1000)
      return () => window.clearTimeout(timer)
    }
    justPlayed.current = undefined
    baseline.current = next
    stash(key, next)
    if (add.length) show(add.map((b) => b.key))
  }, [earned, g.id, me, paused, result, visible, retry])
  if (!visible || paused || result || !fresh.length) return null
  const batch = earned.filter((t) => fresh.includes(t.key))
  return batch.length ? <Moment batch={batch} close={() => show([])} /> : null
}
function Moment({ batch, close }: { batch: Badge[]; close: () => void }) {
  const { g, me, go, quiet, sound, pref, voices, path } = useClub()
  const { owners } = useHonours(me)
  const [first, ...rest] = [...batch].sort((a, b) => owners[a.art].length - owners[b.art].length)
  const others = owners[first.art].filter((n) => n.id !== me).map((n) => n.id)
  const [sharing, share] = useState(false)
  const [touched, touch] = useState(false)
  const surface = useRef<HTMLDialogElement>(null)
  const origin = useRef(path)
  const down = useRef<{ x: number; y: number } | null>(null)
  const sounded = useRef(false)
  const still = quiet || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useLayoutEffect(() => {
    const root = surface.current!
    const old = document.activeElement
    root.showModal()
    root.querySelector('h1')?.focus({ preventScroll: true })
    return () => {
      root.close()
      if (old instanceof HTMLElement && old.isConnected) old.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    if (path !== origin.current) close()
  }, [path])
  useEffect(() => {
    if (still || touched || sharing) return
    const timer = window.setTimeout(close, 6000)
    return () => window.clearTimeout(timer)
  }, [still, touched, sharing])
  useEffect(() => {
    if (sounded.current) return
    sounded.current = true
    if (
      sound &&
      navigator.userActivation?.hasBeenActive &&
      !document.hidden &&
      !voices.play('win', first.game)
    )
      ping(true)
  }, [])
  function wall() {
    close()
    go('achievements/' + me + (rest.length ? '' : '/' + first.art))
  }
  return (
    <dialog
      ref={surface}
      aria-labelledby="earned-title"
      data-moment="draw"
      data-keep=""
      className="medal-moment"
      onKeyDown={() => touch(true)}
      onScroll={() => touch(true)}
      onCancel={(e) => {
        if (e.target !== surface.current) return
        e.preventDefault()
        close()
      }}
      onTouchStart={(e) => {
        if (sharing) return
        touch(true)
        const p = e.touches[0]
        down.current =
          e.touches.length === 1 && e.currentTarget.scrollTop <= 0
            ? { x: p.clientX, y: p.clientY }
            : null
      }}
      onTouchEnd={(e) => {
        const d = down.current,
          t = e.changedTouches[0]
        down.current = null
        if (d && t && !sharing && t.clientY - d.y > 84 && Math.abs(t.clientX - d.x) < 60) close()
      }}
      onTouchCancel={() => {
        down.current = null
      }}
      onPointerDown={() => touch(true)}
    >
      <div className="medal-body">
        <div className="q-line spread">
          <button type="button" className="q-tool" onClick={close} aria-label={tr('Close')}>
            <X />
          </button>
          <small className="sr-only">{tr('Badge unlocked')}</small>
          <button
            type="button"
            className="q-tool"
            aria-pressed={sound}
            aria-label={tr('Sound effects')}
            onClick={() => pref('sound', !sound)}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
        <div className="medal-reveal">
          <div className="medal-rays" aria-hidden>
            <svg viewBox="-100 -100 200 200">
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  d="M0 0 -9 -99 9 -99z"
                  transform={'rotate(' + i * 22.5 + ')'}
                  fill="currentColor"
                  opacity={i % 2 ? 0.14 : 0.26}
                />
              ))}
            </svg>
            <Medal goal={first} holders={owners[first.art].length} size={236} />
          </div>
          <div className="medal-words">
            <h1 id="earned-title" tabIndex={-1}>
              {tr(first.title)}
            </h1>
            <p className="night-lead">
              {tr(first.desc, first.target)} · {pretty(first.day!)}
            </p>
            <div className="q-line">
              {others.length > 0 && <Stack g={g} size={30} list={others.slice(0, 4)} profiles />}
              <b>
                {others.length === 0
                  ? tr('Nobody else has it. Do with that what you will.')
                  : others.length === 1
                    ? tr('{0} has it too.', name(g, others[0]))
                    : tr('{0} of the others have it.', others.length)}
              </b>
            </div>
            {rest.length > 0 && <p className="medal-also">{rest.map((b) => tr(b.title)).join(' · ')}</p>}
            <div className="medal-actions">
              <button className="btn primary" type="button" onClick={wall}>
                {rest.length ? tr('See the other {0}', rest.length) : tr('Put it on the wall')}
              </button>
              <button className="btn soft" type="button" onClick={() => share(true)}>
                <Share2 />
                {tr('Show it off')}
              </button>
            </div>
          </div>
        </div>
      </div>
      {sharing && (
        <StatProof
          answer={badgeAnswer(me, first, owners[first.art].length)}
          scope={pretty(first.day!)}
          close={() => share(false)}
        />
      )}
    </dialog>
  )
}
