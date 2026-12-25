// Name tags and speech bubbles: ordinary text on top of the court, so it
// stays sharp and any language fits.
import { label, NAMES, type Name } from '../league'
import type { Camera } from './camera'
import type { Clock, Running } from './clock'
import type { Player } from './players'
import { clamp } from './tools'
import type { Pane } from './types'

/** Phones on the page are scaled down from this width. Their tags follow. */
const PHONE = 390
/** Pixels per metre on a full-size phone. */
const PHONE_METRE = 14.4
const FOREVER = 2 ** 31
type Box = { left: number; top: number; right: number; bottom: number; near: number }
type Sign = {
  tag: HTMLElement
  bubble: HTMLElement
  words: HTMLElement
  talking: boolean
  hush: Running | null
  crowded: boolean
  box: Box | null
  tagSize: [w: number, h: number]
  bubbleSize: [w: number, h: number]
}
const show = (element: HTMLElement, visible: boolean) => {
  const next = visible ? '1' : '0'
  if (element.style.opacity !== next) element.style.opacity = next
}
/** How much of the smaller tag is covered. */
function overlap(a: Box, b: Box) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  if (w <= 0 || h <= 0) return 0
  const area = (box: Box) => (box.right - box.left) * (box.bottom - box.top)
  return (w * h) / Math.min(area(a), area(b))
}

/** A wrapped line leaves its box as wide as it can be. Pull the box in to the words. */
function shrink(words: HTMLElement) {
  words.style.width = ''
  const range = document.createRange()
  range.selectNodeContents(words)
  const { width } = range.getBoundingClientRect()
  // In ems, so it still fits when the text is scaled with a phone.
  words.style.width = (Math.ceil(width) + 1) / parseFloat(getComputedStyle(words).fontSize) + 'em'
}

export function createLabels(clock: Clock, camera: Camera) {
  const layer = document.createElement('div')
  layer.className = 'rw-tags'
  layer.setAttribute('aria-hidden', 'true')
  const signs = Object.fromEntries(
    NAMES.map((name) => {
      const tag = document.createElement('b')
      tag.className = 'rw-tag'
      tag.textContent = label(name)
      const bubble = document.createElement('span')
      bubble.className = 'rw-bubble'
      const words = document.createElement('span')
      bubble.appendChild(words)
      layer.appendChild(tag)
      layer.appendChild(bubble)
      const sign: Sign = {
        tag,
        bubble,
        words,
        talking: false,
        hush: null,
        crowded: false,
        box: null,
        tagSize: [0, 0],
        bubbleSize: [0, 0],
      }
      return [name, sign]
    }),
  ) as Record<Name, Sign>
  // Sizes only change with the text, the font or the scale. Reading them back
  // every frame would make the browser lay the page out every frame.
  const sizes = new ResizeObserver(measure)
  for (const { tag, bubble } of Object.values(signs)) {
    sizes.observe(tag)
    sizes.observe(bubble)
  }
  function measure() {
    for (const sign of Object.values(signs)) {
      sign.tagSize = [sign.tag.offsetWidth, sign.tag.offsetHeight]
      sign.bubbleSize = [sign.bubble.offsetWidth, sign.bubble.offsetHeight]
    }
  }

  let pane: Pane | null = null
  let racing = false
  let order = 0
  const written: Record<string, string> = {}
  const set = (name: string, value: string) => {
    if (written[name] === value) return
    written[name] = value
    layer.style.setProperty(name, value)
  }
  /** The gap between two lanes on screen, so eight names fit on eight lanes. */
  function laneHeight(players: readonly Player[]) {
    const lanes = players
      .filter((q) => q.target > 0)
      .map((q) => q.to.x)
      .sort((a, b) => a - b)
    let gap = Infinity
    for (let i = 1; i < lanes.length; i++) gap = Math.min(gap, lanes[i] - lanes[i - 1])
    return ((gap * clock.width) / camera.now.w) * Math.sin(camera.now.el)
  }
  function fit(players: readonly Player[]) {
    const inPhone = pane?.solo
    // While a phone fades in, tags shrink as the camera pulls back to fit it.
    const metre = clock.width / camera.now.w
    const scale = pane ? Math.min(1, Math.max(pane.w / PHONE, inPhone ? 0 : metre / PHONE_METRE)) : 1
    const frame = inPhone ? pane!.w : clock.width
    const full = racing && (inPhone || clock.width <= 600) ? 12 : 14
    // A racing tag is 1.45 times as tall as its text.
    const size = racing ? Math.min(full * scale, laneHeight(players) / 1.45) : full * scale
    set('--rw-tag-size', Math.max(3.5, Math.round(size * 4) / 4) + 'px')
    set(
      '--rw-bubble-size',
      Math.round((clock.width <= 900 || inPhone ? 13.5 : 15) * scale * 4) / 4 + 'px',
    )
    set('--rw-bubble-room', Math.round(Math.min(260 * scale, frame * 0.66)) + 'px')
    return scale
  }
  /** Where names would cover each other, the nearest player keeps theirs. */
  function part() {
    const shown = Object.values(signs).filter((sign) => sign.box)
    shown.sort((a, b) => b.box!.near - a.box!.near)
    shown.forEach((sign, i) => {
      const limit = sign.crowded ? 0.02 : 0.2
      sign.crowded = shown
        .slice(0, i)
        .some((other) => !other.crowded && overlap(sign.box!, other.box!) > limit)
    })
    for (const sign of Object.values(signs)) show(sign.tag, !!sign.box && !sign.crowded)
  }

  return {
    layer,
    says(name: Name, text: string | null, ms = 2600) {
      const sign = signs[name]
      sign.hush?.stop()
      sign.hush = null
      sign.talking = !!text
      if (!text) return
      sign.words.textContent = text
      // A bubble still popping up would measure too small.
      for (const move of sign.words.getAnimations()) move.cancel()
      shrink(sign.words)
      sign.bubble.style.zIndex = String(++order)
      if (!clock.still)
        sign.words.animate([{ scale: 0.5 }, { scale: 1.08 }, { scale: 1 }], { duration: 300 })
      sign.hush = clock.wait(Math.min(ms, FOREVER), () => {
        sign.talking = false
      })
      sign.bubbleSize = [sign.bubble.offsetWidth, sign.bubble.offsetHeight]
    },
    lanes(on: boolean) {
      racing = on
      layer.classList.toggle('rw-racing', on)
    },
    quiet() {
      this.lanes(false)
      for (const name of NAMES) this.says(name, null)
    },
    /** Keep tags inside a phone's screen once the court is only drawn there. */
    frame(next: Pane | null) {
      pane = next
      const clip = next?.solo
        ? `inset(${next.y}px ${clock.width - next.x - next.w}px ${clock.height - next.y - next.h}px ${next.x}px)`
        : 'none'
      if (written.clip !== clip) layer.style.clipPath = written.clip = clip
    },
    hide() {
      for (const sign of Object.values(signs)) {
        sign.box = null
        show(sign.tag, false)
        show(sign.bubble, false)
      }
    },
    /** `lift` is how high the court floats. `calm` is false while it flips over. */
    step(players: readonly Player[], lift: number, calm: boolean) {
      const scale = fit(players)
      const left = pane?.solo ? pane.x : 0
      const top = pane?.solo ? pane.y : 0
      const right = pane?.solo ? pane.x + pane.w : clock.width
      for (const q of players) {
        const sign = signs[q.name]
        const { p, size } = q
        const ready = calm && size > 0.4
        const above = p.y + lift
        // Far side: name above the head. Near side: below the feet.
        const overhead = q.to.x < -1 && !racing
        if (!ready || !q.labelled || p.y - q.to.y >= 1) sign.box = null
        else {
          const height = racing ? size : overhead ? 2.05 * size : -0.05
          const [x, y, depth] = camera.project(p.x, above + height, p.z)
          const [w, h] = sign.tagSize
          const reach = (clock.width / camera.now.w) * size + 4 * scale
          let tagX = x - w / 2
          let tagY = overhead ? y - 3 * scale - h : y + 5 * scale
          if (racing) {
            tagX = x + reach + w > right ? x - reach - w : x + reach
            tagY = y - h / 2
          }
          sign.tag.style.transform = `translate(${tagX.toFixed(1)}px,${tagY.toFixed(1)}px)`
          sign.box = { left: tagX, top: tagY, right: tagX + w, bottom: tagY + h, near: -depth }
        }
        const talks = sign.talking && ready
        show(sign.bubble, talks)
        if (!talks) continue
        const [x, y] = camera.project(p.x, above + 2.1 * size, p.z)
        const [w, h] = sign.bubbleSize
        const edge = 8 * scale
        const middle = (left + right) / 2
        const room = Math.max(0, (right - left - w) / 2 - edge)
        const bubbleX = clamp(x, middle - room, middle + room) - w / 2
        const bubbleY = y - (overhead && q.labelled ? 30 : 8) * scale - h
        sign.bubble.style.transform = `translate(${bubbleX.toFixed(1)}px,${Math.max(top + edge, bubbleY).toFixed(1)}px)`
      }
      part()
    },
  }
}
