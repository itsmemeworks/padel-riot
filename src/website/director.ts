// Scroll owns the court. Between two scenes a ball drops onto it, the next
// colour splashes out from where it lands, and the court flips to its new turf.
// Everything here runs per frame, so it writes straight to the page. React only
// hears which scene has the court and whose colours are showing.
import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { frameCourts } from './framing'
import { SCENES, SKIES, type Scene, type SceneId } from './scenes'
import { stage } from './world/current'
import type { Point, View } from './world/types'

/** What the phones on the page tell the scroll director about their screen. */
export type PhoneScreen = {
  /** The clear screen the court is drawn behind. */
  element(): HTMLElement | null
  /** Where the page's camera has to be for the court to sit right inside it. */
  view(screen: DOMRect, dt: number): View
}
type Layer = {
  scene: Scene
  el: HTMLElement
  pin: HTMLElement
  copy: HTMLElement | null
  top: number
  height: number
  /** How much taller than the screen the words are. They scroll that far, then pin. */
  over: number
  shot: View
  /** How visible it is, 0 to 1. */
  v: number
}

/** A phone on its side. page.css agrees. */
export const SIDEWAYS = '(min-width: 640px) and (max-height: 500px) and (orientation: landscape)'
/** The court sits next to the words here, and below them everywhere else. */
export const BESIDE = '(min-width: 901px), ' + SIDEWAYS

const clamp = (t: number) => Math.max(0, Math.min(1, t))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

let root: HTMLElement | undefined
let host: HTMLElement | undefined
let layers: Layer[] = []
let chips: HTMLElement[] = []
let phone: PhoneScreen | null = null
let running = false
let beside = true
let sideways = false
/** The page's own sizes. They hold still while a phone's toolbar slides away. */
let wide = 1440
let high = 900
/** The court's height, toolbar included. */
let tall = 900
let current = -1
let wanted = -1
let entering = 0
let painted = -1
let paneOn = false
/** Someone is naming their squad, so the court tips up to be read. */
let naming = false
/** Which court's caption shows where there isn't room for all five. */
let spotlight = -1

// ---------- what React may know
const readers = new Set<() => void>()
const subscribe = (f: () => void) => {
  readers.add(f)
  return () => {
    readers.delete(f)
  }
}
const tell = () => {
  for (const f of readers) f()
}
let active: SceneId | '' = ''
let shown: SceneId = 'top'
let solid = false
/** True while this scene owns the court. */
export const useLive = (id: SceneId) =>
  useSyncExternalStore(
    subscribe,
    () => active === id,
    () => false,
  )
/** The scene whose colours are up. */
export const useShown = () =>
  useSyncExternalStore(
    subscribe,
    () => shown,
    () => 'top' as const,
  )
/** True once things can pass behind the header, so it turns to glass. */
export const useSolid = () =>
  useSyncExternalStore(
    subscribe,
    () => solid,
    () => false,
  )

// ---------- layout
/** Square on and from higher up, the way the offer has it. */
const READ = { az: Math.PI / 2, el: 0.8 }
const isNaming = (scene: Scene) => naming && (scene.id === 'top' || scene.id === 'hosting')
/** How much of the window's foot an on-screen keyboard covers. */
function keyboard() {
  const seen = window.visualViewport
  return !naming || !seen || seen.scale > 1.01 ? 0 : Math.max(0, high - seen.offsetTop - seen.height)
}
const barHeight = () => {
  const bar = root?.querySelector<HTMLElement>('.rw-nav')
  // On a phone it opens over the court, so only the closed pill needs room.
  const pane = bar?.querySelector<HTMLElement>('.rw-now') ?? bar
  return bar && pane ? pane.offsetHeight + (parseFloat(getComputedStyle(bar).bottom) || 0) + 6 : 0
}
/** The court gets all of the window that the words and the two bars leave it. */
function besides(scene: Scene, copy: HTMLElement | null): View {
  if (scene.flow || scene.pane || !copy) return scene.beside
  let words = 0
  const right = (el: Element, lean: number) => {
    words = Math.max(words, el.getBoundingClientRect().right + lean * wide)
  }
  for (const el of copy.children) {
    // Headings may lean out over the court a little. The first line of the
    // opening one stands clear above it, so only the next line has to fit.
    if (!el.classList.contains('rw-title')) right(el, 0.022)
    else if (scene.id !== 'top') right(el, -0.045)
    else [...el.children].forEach((line, i) => right(line, i ? 0.015 : -0.065))
  }
  const reading = isNaming(scene)
  const keys = reading ? keyboard() : 0
  const bar = keys
    ? keys + 8
    : reading || scene.id === 'hosting'
      ? 24
      : scene.id === 'top'
        ? 0.08 * high + 56
        : barHeight() + 10
  // Captions stand on top of the five courts.
  const head = (sideways ? 58 : 84) + (scene.away ? 50 : 0)
  return frameCourts(
    reading ? { ...scene.beside, ...READ } : scene.beside,
    wide / tall,
    {
      left: Math.min(0.6, words / wide),
      right: 0.975,
      top: head / tall,
      bottom: (high - bar) / tall,
    },
    scene.away ? [[0, 0, 0], ...AWAY.map((i) => stage().awayAt(i))] : undefined,
  )
}
function shotFor({ scene, copy, over }: Layer): View {
  if (beside) return besides(scene, copy)
  if (scene.flow || scene.pane || !copy) return scene.below
  const gap = scene.away
    ? 46
    : scene.id === 'top' || scene.id === 'why' || scene.id === 'hosting'
      ? 6
      : 24
  const from = copy.offsetTop + copy.offsetHeight - over + gap
  // The front of the court slides under the glass at the bottom. The players stay clear
  // of it, and the scoreboard's tilt puts one of them right at the front.
  const under = scene.id === 'match-day' ? 0 : 26
  // The hero keeps a line of news under its court.
  const reading = isNaming(scene)
  const bar =
    (reading && keyboard()) ||
    (scene.id === 'top' && !reading ? 62 : reading || scene.id === 'hosting' ? 0 : barHeight() - under)
  const room = Math.max(110, high - bar - from)
  const need = scene.need ?? (scene.flood ? 19 : 14.5)
  return {
    ...scene.below,
    ...(reading && READ),
    w: Math.max(scene.below.w, (need * wide) / room),
    sy: (from + room / 2) / tall - 0.5,
  }
}
function fit() {
  if (!root || !running) return
  const box = root.querySelector('.rw-probe')!.getBoundingClientRect()
  const was = layers[at()]
  const kept = was && { top: was.top, height: was.height, by: lastY - was.top }
  const turned = Math.abs(box.width - wide) > 1 || Math.abs(box.height - high) > 1
  wide = box.width
  high = box.height
  tall = host?.clientHeight || high
  beside = matchMedia(BESIDE).matches
  sideways = matchMedia(SIDEWAYS).matches
  for (const l of layers) {
    const pinned = getComputedStyle(l.pin).position === 'sticky'
    l.over = Math.max(0, l.pin.offsetHeight - high)
    if (l.over < 2) l.over = 0
    l.pin.style.top = pinned && l.over ? -l.over + 'px' : ''
    if (!pinned) l.over = 0
  }
  for (const l of layers) {
    l.top = l.el.offsetTop
    l.height = l.el.offsetHeight
    l.shot = shotFor(l)
  }
  // Turning a phone or switching language moves every scene. Stay in this one.
  if (kept && was && Math.abs(was.top - kept.top) > 1 && lastY > 0) {
    const by = turned ? (kept.by / kept.height) * was.height : kept.by
    scrollTo({ top: was.top + by, behavior: 'instant' })
  }
  soon()
}

// ---------- who has the court
function quiet() {
  current = -1
  spotlight = -1
  if (active) {
    active = ''
    // Demos put their things away before the court is cleared, not after.
    flushSync(tell)
  }
  stage().clear()
  stage().S.away = 0
}
function enter(i: number) {
  if (current === i) return
  if (current >= 0) quiet()
  current = i
  active = layers[i].scene.id
  tell()
}
function ink(i: number) {
  const { scene } = layers[i]
  const cover = scrollY > 12
  const fresh = i !== painted
  if (fresh) {
    painted = i
    const court = stage()
    court.S.flood = scene.flood ?? 0
    court.S.light = scene.light ?? 1
    court.turf(scene.turf)
    const sky = SKIES[scene.sky]
    if (host) host.style.backgroundColor = sky
    // Behind the page too: phones show it past both ends and in their toolbars.
    document.documentElement.style.backgroundColor = sky
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', sky)
  }
  if (!fresh && cover === solid) return
  solid = cover
  shown = scene.id
  tell()
}

// ---------- every frame
let lastY = 0
function between(): [i: number, t: number] {
  const y = scrollY + high / 2
  for (let j = 0; j < layers.length - 1; j++) {
    const t = (y - layers[j + 1].top + high * 0.36) / (high * 0.72)
    if (t < 1) return [j, clamp(t)]
  }
  return [layers.length - 1, 0]
}
const at = () => {
  if (!layers.length) return 0
  const [i, t] = between()
  return t > 0.5 ? i + 1 : i
}
/** Words taller than the screen push the court along as they scroll. */
const slide = (l: Layer) =>
  beside || !l.over ? 0 : (l.over - Math.max(0, Math.min(l.over, scrollY - l.top))) / tall

function frame(dt = 0.016) {
  if (!running || !layers.length) return
  const court = stage()
  const { still, move } = court
  lastY = scrollY
  const [i, t] = between()
  const A = layers[i]
  const B = layers[Math.min(layers.length - 1, i + 1)]
  const e = ease(clamp((t - 0.2) / 0.75))
  const leaving = clamp(1 - (t - 0.14) / 0.26)
  const arriving = clamp((t - 0.6) / 0.25)

  // The camera. Near the phones it follows the one that borrows the court.
  const handset = A.scene.pane || B.scene.pane ? phone?.element()?.getBoundingClientRect() : undefined
  const held = !handset ? 0 : A.scene.pane ? 1 - e : e
  if (handset && phone) (A.scene.pane ? A : B).shot = phone.view(handset, dt)
  const from = A.shot
  const to = B.shot
  court.stiff(5.5 + 60 * held ** 3)
  court.view({
    az: lerp(from.az, to.az, e),
    el: lerp(from.el, to.el, e),
    w: lerp(from.w, to.w, e),
    x: lerp(from.x ?? 0, to.x ?? 0, e),
    y: lerp(from.y ?? 0.6, to.y ?? 0.6, e),
    z: lerp(from.z ?? 0, to.z ?? 0, e),
    sx: lerp(from.sx ?? 0, to.sx ?? 0, e),
    sy: lerp((from.sy ?? 0) + slide(A), (to.sy ?? 0) + slide(B), e),
  })
  court.scroll(scrollY)
  const screen = handset ? (A.scene.pane ? leaving : arriving) : 0
  if (screen > 0 || paneOn) {
    paneOn = screen > 0
    court.pane(
      paneOn && handset
        ? {
            x: handset.left + 1,
            y: handset.top + 1,
            w: handset.width - 2,
            h: handset.height - 2,
            k: screen,
            solo: held > 0.97,
          }
        : null,
    )
  }

  // The change-over: drop, splash, flip.
  const HIT = 0.4
  if (still) court.mixSky(A.scene.sky, B.scene.sky, t > 0.5 ? 9 : 0)
  else {
    const spot = court.project([0, 0, 0])
    const splash = t > HIT ? ((t - HIT) / 0.5) ** 1.3 * 2.3 * Math.max(1, wide / tall) : 0
    court.mixSky(A.scene.sky, B.scene.sky, splash, [spot[0], spot[1] > tall * 1.2 ? tall : spot[1]])
    const m = t > HIT ? ease(clamp((t - HIT) / 0.5)) : 0
    const via = m < 1 ? B.scene.via : undefined
    move.flip = via === 'flip' ? m : 0
    move.spin = via === 'spin' ? m : 0
    move.y = via === 'flip' ? Math.sin(m * Math.PI) * 5 : via === 'spin' ? -Math.sin(m * Math.PI) * 3 : 0
    if (t > 0.06 && t < 0.8 && B.scene.via) {
      court.big(2.4)
      if (t < HIT) {
        const k = (t - 0.06) / (HIT - 0.06)
        court.scrub([0, 26 * (1 - k * k) + 0.8, 0])
      } else {
        const k = (t - HIT) / 0.4
        court.scrub([k * 58, 0.8 + k * 30 - k * k * 6, k * 6])
      }
    } else {
      court.scrub(null)
      if (current < 0 || t > 0.03) court.big(layers[current]?.scene.away ? 4.2 : 1)
    }
  }
  if (t > 0.55) ink(i + 1)
  else ink(i)
  court.S.away = (A.scene.away && t < 0.5) || (B.scene.away && t > 0.3) ? 1 : 0

  // The demo in view gets the court once the scroll has settled on it.
  const next = t < 0.16 ? i : t > 0.84 ? i + 1 : -1
  if (next !== wanted) {
    wanted = next
    clearTimeout(entering)
    if (next < 0) quiet()
    else
      entering = window.setTimeout(
        () => {
          if (wanted === next && running) enter(next)
        },
        still ? 0 : 110,
      )
  }
  layers.forEach((l, j) => {
    const v = j === i ? leaving : j === i + 1 ? arriving : 0
    if (l.v === v) return
    l.v = v
    l.pin.style.opacity = String(v)
    l.pin.style.pointerEvents = v < 0.4 ? 'none' : ''
    if (l.scene.id === 'stats') l.el.style.setProperty('--v', String(v))
  })
}

/** Captions over the five courts. The main one is last. */
function caption() {
  const court = stage()
  const on =
    running && court.S.away && layers[current]?.scene.away && court.cameraWidth > (beside ? 90 : 60)
  const [w, h] = court.size()
  const roomy = wide >= 1200
  chips.forEach((chip, i) => {
    if (!on || (!roomy && i !== spotlight)) {
      chip.style.opacity = '0'
      return
    }
    const [x, y] = court.project([0, 5.5, 0], i < 4 ? AWAY[i] : undefined)
    const half = chip.offsetWidth / 2 + 10
    chip.style.opacity = '1'
    chip.style.transform = `translate(${Math.max(half, Math.min(w - half, x)).toFixed(1)}px, ${Math.max(130, Math.min(h - 40, y)).toFixed(1)}px) translate(-50%, -100%)`
  })
}
/** Which away court each caption belongs to. The fifth is the court on the page. */
const AWAY = [3, 2, 0, 1]
/** Just above the middle of a court on the booking tour. */
export function courtAt(i: number): Point {
  if (i > 3) return [0, 1.2, 0]
  const [x, y, z] = stage().awayAt(AWAY[i])
  return [x, y + 1.2, z]
}

// Without a court there is nothing to draw between scrolls.
let queued = 0
function soon() {
  if (stage().live || queued) return
  queued = requestAnimationFrame(() => {
    queued = 0
    frame()
  })
}

/** Pinned and centred, or from the top when there's more to read than fits. */
function restingPlace(l: Layer) {
  if (l === layers[0]) return 0
  if (l.scene.flow || l.over) return l.top
  return l.top + Math.max(0, (l.height - high) / 2)
}
/** Tabbing into a scene that has faded out brings it back. */
function onFocus(event: FocusEvent) {
  const target = event.target as HTMLElement
  const l = layers.find((x) => x.el.contains(target))
  // A heading only gets the focus from a link, which is already on its way.
  if (!l || !running || l.v > 0.5 || target.tabIndex < 0) return
  scrollTo({ top: restingPlace(l), behavior: 'instant' })
  target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}

export const director = {
  /** The scene that owns the court, or '' mid change-over. */
  at: (): string => active,
  goto(id: string, smooth = true) {
    const l = layers.find((x) => x.scene.id === id)
    if (!l) return
    // The quick answers live further down their scene.
    const inside = l.el.id === id ? null : document.getElementById(id)
    const top = inside ? inside.getBoundingClientRect().top + scrollY - 88 : restingPlace(l)
    // Glide next door. Any further and every colour on the way would flash past.
    const near = Math.abs(top - scrollY) < high * 2.5
    scrollTo({ top, behavior: smooth && near && !stage().still ? 'smooth' : 'instant' })
  },
  /** Hand the court to the full-screen app, and take it back. */
  pause() {
    running = false
    clearTimeout(entering)
    wanted = -1
    quiet()
    const court = stage()
    court.scrub(null)
    court.pane(null)
    paneOn = false
    court.stiff(5.5)
    Object.assign(court.move, { flip: 0, spin: 0, y: 0 })
    court.onFrame(null)
    court.afterFrame(null)
    for (const chip of chips) chip.style.opacity = '0'
  },
  resume() {
    if (!host) return
    running = true
    current = wanted = painted = -1
    // Even while the graphics are lost: the court needs its place for when
    // they come back.
    const court = stage()
    court.drift(1)
    court.mount(host)
    court.onFrame(frame)
    court.afterFrame(caption)
    court.onResize(fit)
    fit()
    frame()
  },
  /** Change courts. If the app has the screen, the page behind stays asleep. */
  swap(change: () => void) {
    const awake = running
    if (awake) director.pause()
    change()
    if (awake) director.resume()
  },
  naming(on: boolean) {
    if (naming === on) return
    naming = on
    fit()
  },
  phone(screen: PhoneScreen | null) {
    phone = screen
    if (running) fit()
  },
  /** The captions for the away courts, then the main one. */
  captions(els: HTMLElement[]) {
    chips = els
  },
  spotlight(i: number) {
    spotlight = i
  },
}

/** Take over a page that has just mounted. Returns the way to let go of it. */
export function direct(page: HTMLElement, court: HTMLElement) {
  root = page
  host = court
  lastY = 0
  layers = [...page.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => {
    const pin = el.firstElementChild as HTMLElement
    return {
      scene: SCENES.find((s) => s.id === el.dataset.scene)!,
      el,
      pin,
      copy: pin.querySelector<HTMLElement>('.rw-copy'),
      top: 0,
      height: 0,
      over: 0,
      shot: SCENES[0].beside,
      v: -1,
    }
  })
  const sizes = new ResizeObserver(fit)
  for (const l of layers) sizes.observe(l.copy ?? l.pin)
  addEventListener('resize', fit)
  addEventListener('scroll', soon, { passive: true })
  const keys = () => {
    if (naming) fit()
  }
  window.visualViewport?.addEventListener('resize', keys)
  page.addEventListener('focusin', onFocus)
  void document.fonts.ready.then(fit)
  const theme = document.querySelector('meta[name=theme-color]')
  const before = theme?.getAttribute('content')
  director.resume()
  return () => {
    director.pause()
    sizes.disconnect()
    removeEventListener('resize', fit)
    removeEventListener('scroll', soon)
    window.visualViewport?.removeEventListener('resize', keys)
    page.removeEventListener('focusin', onFocus)
    document.documentElement.style.backgroundColor = ''
    if (before) theme?.setAttribute('content', before)
    root = host = undefined
    layers = []
  }
}
