import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Share2, X } from 'lucide-react'
import { useClub } from './context'
import { useReducedMotion } from './ui'
import { Medal } from './ClubMedal'
import { WrappedProof } from './WrappedProof'
import { type Badge } from '../shared/badges'
import { type Book, type Fact, periodLabel, facts } from './wrapped-year'
import { storyArt, splashOrigin, type Identity, yearPeople } from './story-art'
import { tr, locale } from './language'

type View = {
  book: Book
  badges: Badge[]
  owners: number[]
  identity: Identity
  change: Dispatch<SetStateAction<Identity>>
  close: () => void
  manual: boolean
  at: number
  step: (i: number) => void
}
type Start = { x: number; y: number; top: number; at: number }

// CSS minification may express the same token in seconds (4.5s) or
// milliseconds (4500ms). requestAnimationFrame always measures ms.
function ms(el: Element, key: 'story' | 'coin', fallback: number) {
  const t = getComputedStyle(el)
    .getPropertyValue('--pr-time-' + key)
    .trim()
  if (!t.endsWith('s')) return fallback
  return parseFloat(t) * (t.endsWith('ms') ? 1 : 1000) || fallback
}
function Figure({
  item,
  book,
  identity,
  still,
  owners,
}: {
  item: Fact
  book: Book
  identity: Identity
  still: boolean
  owners: number[]
}) {
  const art = useRef<HTMLCanvasElement>(null)
  // A fresh copy of the squad can arrive while the same chapter is still
  // playing. Redraw any new data at this frame’s current point in time.
  const entered = useRef<number | undefined>(undefined)
  const { g } = useClub()
  const [failed, fail] = useState(false)
  useEffect(() => {
    const node = art.current
    if (!node) return
    const pen = node.getContext('2d')
    if (!pen) return
    let live = true,
      token = 0
    const render = async () => {
      const length = ms(node, 'coin', 900)
      const painter = await storyArt(item, yearPeople(g, book, identity))
      const start = (entered.current ??= performance.now())
      const tick = (ms: number) => {
        if (!live) return
        const pct = still ? 1 : Math.min(1, (ms - start) / length)
        pen.clearRect(0, 0, node.width, node.height)
        pen.save()
        pen.scale(3, 3)
        painter(pen, pct)
        pen.restore()
        if (pct < 1) token = requestAnimationFrame(tick)
      }
      tick(performance.now())
    }
    void render().catch(() => {
      if (live) fail(true)
    })
    return () => {
      live = false
      cancelAnimationFrame(token)
    }
  }, [item.title, item.figure, identity, book, still])
  if (item.medals?.length) {
    const cols = item.total > 20 ? 8 : item.total > 6 ? 5 : 3
    return (
      <div
        className="wrap-graphic wrap-medals"
        style={{ '--across': cols } as CSSProperties}
        aria-hidden
      >
        {item.medals.map((t) => (
          <Medal key={t.key} goal={t} size={64} holders={owners[t.art]} />
        ))}
      </div>
    )
  }
  if (failed) return <span className="wrap-graphic wrap-missing">{item.short}</span>
  return <canvas ref={art} width={1260} height={900} className="wrap-graphic" aria-hidden />
}
function BigNumber({ item, still }: { item: Fact; still: boolean }) {
  const out = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = out.current!
    el.textContent = item.amount
    if (still || !Number.isInteger(item.total) || item.key === 'rivals') return
    const start = performance.now()
    let token = 0
    const number = new Intl.NumberFormat(locale())
    const tick = (ms: number) => {
      const d = Math.min(1, (ms - start) / 500)
      el.textContent =
        d === 1
          ? item.amount
          : number.format(Math.round((1 - Math.pow(1 - d, 3)) * item.total)) +
            (item.key === 'rate' ? '%' : '')
      if (d < 1) token = requestAnimationFrame(tick)
    }
    tick(start)
    return () => cancelAnimationFrame(token)
  }, [item.total, item.amount, still])
  const len = [...item.amount].reduce(
    (n, c) => n + (c === '%' ? 2.45 : c === '–' || c === ',' ? 0.75 : 1),
    0,
  )
  return (
    <>
      <span
        aria-hidden
        className="wrap-total"
        ref={out}
        style={{ '--run': Math.max(2.5, len) } as CSSProperties}
      >
        {item.amount}
      </span>
      <span className="sr-only">{item.amount}</span>
    </>
  )
}

export function YearShow({ book, badges, owners, identity, change, manual, at, step, close }: View) {
  const { g, quiet } = useClub()
  const calm = useReducedMotion() || quiet
  const [paused, pause] = useState(manual)
  const [held, hold] = useState(false)
  const [sharing, share] = useState(false)
  const [background, hide] = useState(document.hidden)
  const [stalled, reading] = useState(false)
  const previous = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDialogElement>(null),
    content = useRef<HTMLDivElement>(null)
  const start = useRef<Start | null>(null),
    drag = useRef<Start | null>(null)
  const fuel = useRef(0),
    bar = useRef<HTMLSpanElement>(null)
  const labels = yearPeople(g, book, identity)
  const frames = facts(g, book, (id) => labels(id).name, badges, owners)
  const index = Math.min(Math.max(at, 0), frames.length)
  // Bringing motion back can resume the clock, but the current chapter
  // has already shown its final number and artwork. Animate the next one.
  const [settledAt, settleAt] = useState<number | null>(calm ? index : null)
  const settled = calm || settledAt === index
  const nextSettledAt = settled ? index : null
  if (settledAt !== nextSettledAt) settleAt(nextSettledAt)
  const item = frames[index],
    end = !item,
    part = periodLabel(book.period)
  const manualOnly = calm || manual || stalled
  const running = !!item && !paused && !manualOnly && !background && !sharing && !held
  const ref = useRef(running)
  const periodName = book.me
    ? tr('Your {0}', part)
    : identity.names
      ? tr('{0}, {1}', g.name, part)
      : part
  function move(n: number) {
    const next = Math.max(0, Math.min(n, frames.length))
    const current = content.current?.parentElement
    if (next !== index && item && !calm && current && previous.current) {
      // Preserve the actual painting. Remounting a second Figure would
      // replay the drawing and start a second set of timers.
      const copy = current.cloneNode(true) as HTMLDivElement
      copy.classList.remove('spreading')
      for (const marker of copy.querySelectorAll('[data-frame]')) {
        marker.removeAttribute('data-frame')
        marker.removeAttribute('data-chapter')
        marker.removeAttribute('data-figure')
      }
      const art = current.querySelector<HTMLCanvasElement>('canvas.wrap-graphic')
      const painting = copy.querySelector<HTMLCanvasElement>('canvas.wrap-graphic')
      if (art && painting) painting.getContext('2d')?.drawImage(art, 0, 0)
      const ink = getComputedStyle(current)
      copy.style.setProperty('--ph', ink.color)
      copy.style.setProperty('--page', ink.backgroundColor)
      previous.current.replaceChildren(copy)
      const scroller = copy.querySelector('.wrap-content')
      if (scroller) scroller.scrollTop = content.current!.scrollTop
      const rect = art?.getBoundingClientRect() ?? current.getBoundingClientRect()
      const scale = Math.min(rect.width / 420, rect.height / 300)
      const pos = splashOrigin(item)
      const box = current.getBoundingClientRect()
      const x = rect.left + rect.width / 2 + (pos.x - 210) * scale - box.left
      const y = rect.bottom + (pos.y - 300) * scale - box.top
      current.style.setProperty('--origin-x', x + 'px')
      current.style.setProperty('--origin-y', y + 'px')
      // The circle reaches the last corner at the end of the splash.
      const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))
      current.style.setProperty('--splash-radius', Math.ceil(radius) + 'px')
    }
    step(next)
    hold(false)
  }
  useLayoutEffect(() => {
    const current = content.current!.parentElement!
    const still = previous.current!
    current.classList.remove('spreading')
    if (calm || sharing) {
      still.replaceChildren()
      return
    }
    if (still.firstElementChild) {
      void current.offsetWidth
      current.classList.add('spreading')
    }
  }, [index, calm, sharing])
  useLayoutEffect(() => {
    const dlg = root.current!
    const old = document.activeElement
    dlg.showModal()
    dlg.focus({ preventScroll: true })
    return () => {
      dlg.close()
      if (old instanceof HTMLElement && old.isConnected) old.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    const sync = () => {
      hide(document.hidden)
      start.current = null
      drag.current = null
      hold(false)
    }
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('blur', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('blur', sync)
    }
  }, [])
  useLayoutEffect(() => {
    fuel.current = 0
    if (bar.current) bar.current.style.transform = 'scaleX(0)'
    const pane = content.current!
    // Selecting a chapter removes the entire index, including its focused
    // row. Keep the next keystroke within the new frame in that case.
    if (document.activeElement === document.body) root.current?.focus({ preventScroll: true })
    pane.scrollTop = 0
    const observe = () => reading(pane.scrollHeight > pane.clientHeight + 2)
    const size = new ResizeObserver(observe)
    size.observe(pane)
    if (pane.firstElementChild) size.observe(pane.firstElementChild)
    observe()
    return () => size.disconnect()
  }, [index, identity])
  useLayoutEffect(() => {
    ref.current = running
    if (!running) return
    let prev = performance.now(),
      id = 0
    const length = ms(root.current!, 'story', 4500)
    function tick(ms: number) {
      if (!ref.current) return
      fuel.current += Math.max(0, Math.min(ms - prev, 160))
      prev = ms
      if (bar.current) bar.current.style.transform = 'scaleX(' + Math.min(1, fuel.current / length) + ')'
      if (fuel.current >= length) {
        move(index + 1)
        return
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [running, index])
  const begin = (x: number, y: number): Start => ({
    x,
    y,
    top: content.current?.scrollTop ?? 0,
    at: performance.now(),
  })
  const endGesture = (p: Start, x: number, y: number) => {
    hold(false)
    const dx = x - p.x,
      dy = y - p.y
    if (dy >= 80 && Math.abs(dx) < 55 && p.top === 0) {
      close()
      return
    }
    if (Math.abs(dx) >= 54 && Math.abs(dx) > Math.abs(dy)) {
      move(index + (dx < 0 ? 1 : -1))
      return
    }
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12 || performance.now() - p.at > 260) return
    if (!end) move(index + (x < root.current!.clientWidth / 3 ? -1 : 1))
  }
  const control = (e: EventTarget) =>
    e instanceof Element && e.closest('button, input,select,textarea, a,dialog:not(.wrap-show)')
  const shade = item?.sky ?? (book.period.length === 4 ? 'var(--pr-c-chalk)' : 'var(--pr-c-lilac)')
  const inverse = !!item?.inverse
  const actions = (
    <div className="wrap-buttons">
      <button type="button" className="btn primary" onClick={() => share(true)}>
        <Share2 />
        {tr('Share')}
      </button>
      <button
        type="button"
        className="btn soft"
        onClick={() => {
          move(0)
          pause(false)
        }}
      >
        <RotateCcw />
        {tr('Again')}
      </button>
    </div>
  )
  return (
    <dialog
      ref={root}
      className={'wrap-show' + (settled ? ' still' : '')}
      aria-label={tr('Play Wrapped')}
      data-manual={manualOnly}
      style={
        { '--page': shade, '--ph': inverse ? 'var(--pr-c-chalk)' : 'var(--pr-c-night)' } as CSSProperties
      }
      onCancel={(e) => {
        if (e.target !== root.current) return
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (sharing) return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          move(index + (e.key === 'ArrowRight' ? 1 : -1))
        } else if (e.key === ' ' && !control(e.target) && !manualOnly && !end) {
          e.preventDefault()
          pause((v) => !v)
        } else if (e.key === 'Tab') pause(true)
      }}
    >
      <div className="wrap-previous" inert aria-hidden ref={previous} />
      <div
        className="wrap-scene"
        data-inverse={inverse}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && e.animationName === 'wrap-splash') {
            e.currentTarget.classList.remove('spreading')
            previous.current?.replaceChildren()
          }
        }}
      >
        <header>
          <div className="wrap-progress" aria-hidden>
            {frames.map((f, i) => (
              <i key={f.key}>
                <span ref={i === index ? bar : undefined} data-full={i < index} />
              </i>
            ))}
          </div>
          <div className="q-line">
            <b>{periodName}</b>
            {!manualOnly && !end && (
              <button
                type="button"
                className="q-tool"
                onClick={() => pause(!paused)}
                aria-label={paused ? tr('Play') : tr('Pause')}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            )}
            {!end && (
              <button
                aria-label={tr('Share')}
                type="button"
                className="q-tool"
                onClick={() => share(true)}
              >
                <Share2 />
              </button>
            )}
            <button type="button" className="q-tool" onClick={close} aria-label={tr('Close')}>
              <X />
            </button>
          </div>
        </header>
        <div
          ref={content}
          className="wrap-content"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || control(e.target)) return
            start.current = begin(e.clientX, e.clientY)
            if (e.pointerType !== 'touch') e.currentTarget.setPointerCapture(e.pointerId)
            hold(true)
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'touch') return
            const d = start.current
            start.current = null
            if (d) endGesture(d, e.clientX, e.clientY)
          }}
          onPointerCancel={() => {
            start.current = null
            hold(false)
          }}
          onTouchStart={(e) => {
            const t = e.touches[0]
            drag.current =
              !control(e.target) && e.touches.length === 1 ? begin(t.clientX, t.clientY) : null
          }}
          onTouchEnd={(e) => {
            const d = drag.current,
              t = e.changedTouches[0]
            drag.current = null
            start.current = null
            hold(false)
            if (d && t) endGesture(d, t.clientX, t.clientY)
          }}
          onTouchCancel={() => {
            drag.current = null
            hold(false)
          }}
          onContextMenu={(e) => {
            if (!control(e.target)) e.preventDefault()
          }}
        >
          {item ? (
            <div
              className="wrap-slide"
              data-chapter={item.title}
              data-figure={item.figure}
              data-frame={item.key}
              key={item.key}
              aria-live={running ? 'off' : 'polite'}
            >
              <div className="wrap-item">
                <h2>
                  <BigNumber item={item} still={settled} />
                  {item.heading}
                </h2>
                <p>{item.detail}</p>
                {item.credit && <span className="sr-only">{item.credit}</span>}
                <span className="sr-only">{tr('{0} of {1}', index + 1, frames.length)}</span>
              </div>
              <div className="wrap-image">
                <Figure item={item} still={settled} owners={owners} identity={identity} book={book} />
              </div>
            </div>
          ) : (
            <div className="wrap-finale">
              <div>
                <h2>{tr('That was {0}.', part)}</h2>
                {actions}
              </div>
              <div className="wrap-facts">
                {frames.map((f, i) => (
                  <button type="button" key={f.key} onClick={() => move(i)}>
                    <i style={{ background: f.sky }} />
                    <b>{f.short}</b>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {end ? (
          <footer className="wrap-again">{actions}</footer>
        ) : (
          <footer className="q-line spread">
            <button
              type="button"
              className="q-tool"
              aria-label={tr('Back')}
              disabled={index === 0}
              onClick={() => move(index - 1)}
            >
              <ChevronLeft />
            </button>
            <span className="wrap-pause" role="status">
              {held || (paused && !manualOnly) ? tr('Paused') : ''}
            </span>
            <button
              type="button"
              className="q-tool"
              aria-label={tr('Next')}
              onClick={() => move(index + 1)}
            >
              <ChevronRight />
            </button>
          </footer>
        )}
      </div>
      {sharing && (
        <WrappedProof
          book={book}
          initial={index}
          close={() => share(false)}
          identity={identity}
          change={change}
          badges={badges}
          owners={owners}
        />
      )}
    </dialog>
  )
}
