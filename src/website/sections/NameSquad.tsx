// The way in: type your squad's name, see it across the court, carry on in Cloud.
import { Pencil } from 'lucide-react'
import { proposal } from '../proposal'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { cloudSite } from '../../../shared/source'
import { tr } from '../../language'
import { hostedLink } from '../../siteSamples'
import { director } from '../director'
import { CHALK, LIME, useRun, useWorld } from '../kit'
import { NAMES } from '../league'
import type { Places } from '../world/types'

/** Everyone along the back glass, waiting to see what you call it. */
const lineUp = (rim = CHALK): Places =>
  Object.fromEntries(NAMES.map((n, i) => [n, [-7.6, 8.4 - i * 2.4, 0, rim, 0.8]]))

/** Kept for as long as the tab is open, so a look at the other way doesn't lose it. */
let kept = ''
let asked = false
// The static form disappears before useRoute opens this section. Carry its
// prepared fragment into the first render for copy, long press and new tabs.
let prepared = { name: '', fragment: '' }
export function keepOffer(name: string, hash: string) {
  if (name && /^#create\?squad=[a-zA-Z0-9_-]{342}$/.test(hash)) {
    prepared = { name, fragment: hash.slice('#create'.length) }
  }
}

/** Someone pressed Start free. True when the field was right there to go to. */
export function askForName() {
  asked = director.at() !== 'hosting'
  if (!asked) document.querySelector<HTMLInputElement>('.rw-name input')?.focus()
  return !asked
}

export function NameSquad({ live }: { live: boolean }) {
  const world = useWorld()
  const run = useRun()
  const [squad, setSquad] = useState(
    () =>
      kept ||
      (typeof history !== 'undefined' &&
      typeof history.state?.riotLabel === 'string' &&
      Date.now() - history.state.riotLabelTime < 3600000
        ? history.state.riotLabel.slice(0, 42)
        : ''),
  )
  const [typing, type] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const start = useRef<HTMLAnchorElement>(null)
  const name = squad.trim()
  const base = hostedLink(cloudSite, 'create')
  const [ready, setReady] = useState(prepared)
  useEffect(() => {
    prepared = { name: '', fragment: '' }
  }, [])
  const pending = useRef<{ name: string; result: Promise<string> } | undefined>(undefined)
  function prepare(value: string) {
    if (pending.current?.name !== value) {
      pending.current = { name: value, result: proposal(value).catch(() => '') }
    }
    return pending.current.result
  }
  useEffect(() => {
    let active = true
    if (name)
      void prepare(name).then((fragment) => {
        if (active) setReady({ name, fragment })
      })
    return () => {
      active = false
    }
  }, [name])
  const to = base + (ready.name === name ? ready.fragment : '')
  useEffect(() => {
    const save = () => {
      if (live)
        history.replaceState(
          { ...history.state, riotLabel: field.current?.value ?? '', riotLabelTime: Date.now() },
          '',
        )
    }
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [live])
  useEffect(() => {
    if (!live) return
    world.stand(lineUp(), false)
    // Ready to type, unless that would throw a keyboard over the offer.
    if (asked && matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true })
    asked = false
    return run.stop
  }, [live, world, run])
  useEffect(() => {
    director.typing(typing)
    return () => director.typing(false)
  }, [typing])
  useEffect(() => {
    if (live) world.sign((name || tr('Your name here')).toLocaleUpperCase(), name ? LIME : undefined)
  }, [live, world, name])

  function edit(next: string) {
    // One of them jumps for every letter, along the line and back to the start.
    if (live && next.length > squad.length) world.jump(NAMES[(next.length - 1) % NAMES.length], 8)
    kept = next
    setSquad(next)
  }
  /** A moment to enjoy it, then straight on. */
  function go(event: MouseEvent<HTMLAnchorElement>) {
    if (!live || !name) return
    // Restore only this field on Back, even if the browser evicts the page.
    history.replaceState({ ...history.state, riotLabel: squad, riotLabelTime: Date.now() }, '')
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const next = prepare(name)
    const open = () => void next.then((fragment) => location.assign(base + fragment))
    if (world.still) return open()
    world.stand(lineUp(LIME), false)
    for (const n of NAMES) world.jump(n, 14)
    world.burst(0, 0, 0, 60)
    world.shake(1)
    world.rain(60)
    run.later(open, 700)
  }
  return (
    <form
      className="rw-name"
      onSubmit={(event) => {
        event.preventDefault()
        start.current?.click()
      }}
    >
      <label data-words={tr('Name your squad')}>
        <Pencil size={20} aria-hidden="true" />
        <input
          ref={field}
          maxLength={42}
          aria-label={tr('Squad name')}
          placeholder={tr('Name your squad')}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="go"
          value={squad}
          onFocus={() => type(true)}
          onBlur={() => type(false)}
          onChange={(event) => edit(event.currentTarget.value)}
        />
      </label>
      <a
        className="rw-btn new-squad"
        ref={start}
        href={to}
        rel="noreferrer"
        // The keyboard stays up, so the button is still there when the finger lifts.
        onMouseDown={(event) => event.preventDefault()}
        onClick={go}
      >
        {tr('Start free')}
      </a>
    </form>
  )
}
