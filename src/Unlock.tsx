import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { type Badge } from '../shared/badges'
import { targets } from '../shared/stats'
import { useClub } from './context'
import { tr } from './language'
import { BadgeArt } from './Prizes'
import { stash } from './ui'

// The baseline is local to this player on this browser. Opening a squad for the
// first time, or opening a demo full of old results, should always be quiet.
export function Unlock({ paused, result }: { paused: boolean; result?: string }) {
  const { g, me, now, voices, go } = useClub()
  const earned = useMemo(() => targets(g, me, now).filter((b) => b.earned), [g, me, now])
  const [fresh, show] = useState<Badge[]>([])
  const [visible, awake] = useState(!document.hidden)
  useEffect(() => {
    const sync = () => awake(!document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])
  useEffect(() => {
    if (!visible) return
    const key = 'earned:' + g.id + ':' + me
    const before = stash(key)
    if (result && before !== null) {
      // The full-screen result already shows these awards.
      const shown = earned.filter((b) => b.game === result).map((b) => b.key)
      if (shown.length) stash(key, [...new Set([...before.split(','), ...shown])].join(','))
    }
    if (paused) return
    const next = earned.map((b) => b.key).join(',')
    if (before === next) return
    stash(key, next)
    if (before === null) return
    const seen = new Set(before.split(','))
    const incoming = earned.filter((b) => !seen.has(b.key))
    if (incoming.length) show(incoming)
  }, [earned, g.id, me, paused, visible, result])
  useEffect(() => {
    if (!fresh.length || paused || !visible) return
    const timer = window.setTimeout(() => show([]), 6500)
    return () => window.clearTimeout(timer)
  }, [fresh, paused, visible])
  if (paused || !visible || !fresh.length) return null
  const [first] = fresh
  return (
    <aside className="unlock-note" role="status">
      <button
        type="button"
        className="see-unlock"
        onClick={() => {
          voices.play('win')
          show([])
          go('achievements/' + me + (fresh.length > 1 ? '' : '/' + first.art))
        }}
      >
        <BadgeArt index={first.art} />
        <span>
          <small>{tr('Badge unlocked')}</small>
          <b>
            {tr(first.title)}
            {fresh.length > 1 ? ' +' + (fresh.length - 1) : ''}
          </b>
        </span>
        <ChevronRight size={18} aria-hidden />
      </button>
      <button type="button" aria-label={tr('Close')} onClick={() => show([])}>
        <X size={18} />
      </button>
    </aside>
  )
}
