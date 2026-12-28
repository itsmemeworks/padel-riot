import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Session } from './context'
import { player } from './display'
import { tr } from './language'
import { record } from '../shared/stats'
import { Avatar, FormDots } from './ui'
import { AdminMark } from './PlayerLink'

// Only the player under the pointer or keyboard focus needs a lookup. One
// listener also covers a long match history and newly arrived chat posts.
export function FormHint() {
  const club = useContext(Session)!
  const [anchor, show] = useState<HTMLElement>()
  const hint = useRef<HTMLDivElement>(null)
  const press = useRef<{ id: number; x: number; y: number } | null>(null)
  const id = anchor?.dataset.formPlayer
  const person = id ? player(club.g, id) : undefined
  useEffect(() => {
    let current: HTMLElement | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    function clear() {
      clearTimeout(timer)
      timer = undefined
      if (current?.getAttribute('aria-describedby') === 'riot-form-hint')
        current.removeAttribute('aria-describedby')
      current = undefined
      show(undefined)
    }
    function find(el: EventTarget | null) {
      return el instanceof Element ? el.closest<HTMLElement>('.club [data-form-player]') : null
    }
    function enter(el: HTMLElement | null, event?: PointerEvent) {
      if (el === current || (!el && !current)) return
      clear()
      if (!el) return
      current = el
      const display = () => {
        timer = undefined
        // A scroll can finish just after the mouse stops moving.
        // Check where the pointer actually landed before opening a pending hint.
        if (event && find(document.elementFromPoint(event.clientX, event.clientY)) !== el) {
          clear()
          return
        }
        if (el.isConnected && el === current) {
          if (!el.hasAttribute('aria-describedby')) el.setAttribute('aria-describedby', 'riot-form-hint')
          show(el)
        }
      }
      if (!event) display()
      else timer = setTimeout(display, 280)
    }
    function down(e: PointerEvent) {
      press.current = e.pointerType === 'mouse' ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
      clear()
    }
    function leave() {
      press.current = null
      clear()
    }
    function readingWithKeys() {
      return current === document.activeElement && current?.matches(':focus-visible')
    }
    function hover(e: PointerEvent) {
      // WebKit can send a new move at the same click point when a different
      // player appears beneath it. Keep keyboard focus and other inputs live.
      const point = press.current
      if (
        point &&
        e.pointerType === 'mouse' &&
        e.pointerId === point.id &&
        e.clientX === point.x &&
        e.clientY === point.y
      )
        return
      press.current = null
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      const player = find(e.target)
      if (player || !readingWithKeys()) enter(player, e)
    }
    function scroll() {
      if (timer === undefined) clear()
    }
    function exit(e: PointerEvent) {
      // A background element leaving the cursor does not move keyboard focus.
      if (!readingWithKeys() && find(e.relatedTarget) !== current) clear()
    }
    function focus(e: FocusEvent) {
      const el = find(e.target)
      if (el?.matches(':focus-visible')) enter(el)
    }
    function key(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      // Leave the current screen in place while dismissing its visible hint.
      if (hint.current) e.preventDefault()
      clear()
    }
    // A new page or a scrolling table can move an avatar under a stationary
    // mouse. Only deliberate pointer movement should start its hover timer.
    document.addEventListener('pointermove', hover)
    document.addEventListener('pointerout', exit)
    document.addEventListener('pointerdown', down, true)
    document.documentElement.addEventListener('pointerleave', leave)
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', clear)
    document.addEventListener('keydown', key, true)
    window.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', clear)
    window.addEventListener('blur', leave)
    return () => {
      clear()
      document.removeEventListener('pointermove', hover)
      document.removeEventListener('pointerout', exit)
      document.removeEventListener('pointerdown', down, true)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', clear)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', clear)
      window.removeEventListener('blur', leave)
    }
  }, [club.path])
  useLayoutEffect(() => {
    const box = hint.current
    if (!box || !anchor) return
    if (!anchor.isConnected) {
      show(undefined)
      return
    }
    const a = anchor.getBoundingClientRect()
    const { width, height } = box.getBoundingClientRect()
    // Large buttons span some tables. Keep the card next to the face.
    const face = anchor.querySelector('.avatar')?.getBoundingClientRect() ?? a
    const top = a.top > height + 16 ? a.top - height - 9 : a.bottom + 9
    box.style.left =
      Math.max(8, Math.min(innerWidth - width - 8, face.left + (face.width - width) / 2)) + 'px'
    box.style.top = Math.max(8, Math.min(innerHeight - height - 8, top)) + 'px'
  })
  if (!person || !anchor) return null
  const line = record(club.games, person.id)
  return (
    <div ref={hint} className="form-hint" role="tooltip" id="riot-form-hint">
      <div>
        <Avatar p={person} size={36} decorative />
        <b>
          {person.courtName ?? person.name}
          <AdminMark id={person.id} />
        </b>
        {!!line.total && <strong>{line.rate}%</strong>}
      </div>
      {line.total ? (
        <>
          <small>
            {tr('All time')} · {line.total} {tr('Played').toLocaleLowerCase()} · {line.wins}
            {tr('W')} {line.draws}
            {tr('D')} {line.losses}
            {tr('L')}
          </small>
          <small>
            {tr(
              'Sets {0}–{1} · Games {2}–{3}',
              line.setsFor,
              line.setsAgainst,
              line.gamesFor,
              line.gamesAgainst,
            )}
          </small>
          <div>
            <span>{tr('Recent form')}</span>
            <FormDots values={line.form} />
          </div>
        </>
      ) : (
        <small>{tr('No results yet for this player.')}</small>
      )}
    </div>
  )
}
