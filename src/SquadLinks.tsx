import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useClub } from './context'
import { liveEntry } from './edition'
import { Avatar } from './ui'
import { player } from './display'
import { tr } from './language'
import type { Lobby } from '../shared/protocol'

// Use the same authenticated lobby as the squad picker. The response never
// enters storage or the standalone demo, and is discarded on a host change.
export function SquadLinks({ rail = false }: { rail?: boolean }) {
  const { g, me, go, loadSquads, demo, base } = useClub()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, show] = useState(false)
  const [others, setOthers] = useState<Lobby['groups']>([])
  const load = useRef(loadSquads)
  load.current = loadSquads
  useEffect(() => {
    if (!open && !rail) return
    if (rail && !window.matchMedia('(min-width:1100px)').matches) return
    const ctl = new AbortController()
    load
      .current?.(ctl.signal)
      .then((groups) => {
        if (!ctl.signal.aborted) setOthers(groups?.filter((item) => item.id !== g.id) ?? [])
      })
      .catch(() => {
        if (!ctl.signal.aborted) setOthers([])
      })
    return () => ctl.abort()
  }, [g.id, open, rail])
  useEffect(() => {
    if (!open) return
    function away(e: Event) {
      if (!panel.current?.contains(e.target as Node)) show(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        show(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  const current = player(g, me)
  const links = (
    <>
      <b>{tr('Your squads')}</b>
      <a href={'#' + base} onClick={() => show(false)} aria-current="true">
        <i>{Array.from(g.name)[0]}</i>
        <span>{g.name}</span>
      </a>
      {others.map((item) => (
        <a key={item.id} href={'#s/' + item.id}>
          <i>{Array.from(item.name)[0]}</i>
          <span>
            {item.name}
            {item.pending ? ' · ' + tr('Waiting') : ''}
          </span>
        </a>
      ))}
      {!demo && <a href={liveEntry}>{tr('Switch squad or link a device')}</a>}
      <button
        onClick={() => {
          show(false)
          go('settings')
        }}
      >
        <Avatar p={current} size={32} />
        <span>{current?.name}</span>
      </button>
    </>
  )
  if (rail) return <div className="rail-person">{links}</div>
  return (
    <div className="squad-picker" ref={panel}>
      <button
        ref={trigger}
        className="change-squad"
        aria-expanded={open}
        aria-label={tr('Switch squads')}
        onClick={() => show(!open)}
      >
        <ChevronDown size={18} />
      </button>
      {open && <div className="rail-person">{links}</div>}
    </div>
  )
}
