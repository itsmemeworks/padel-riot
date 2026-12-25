// The way in: type your squad's name, see it across the court, carry on in Cloud.
import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { tr } from '../../language'
import { director } from '../director'
import { CHALK, LIME, useRun, useWorld } from '../kit'
import { NAMES } from '../league'
import { nameSquad, useSquad, useStartLink } from '../squad'
import type { Places } from '../world/types'

/** Everyone along the back glass, waiting to see what you call it. */
const lineUp = (rim = CHALK): Places =>
  Object.fromEntries(NAMES.map((n, i) => [n, [-7.6, 8.4 - i * 2.4, 0, rim, 0.8]]))

/**
 * `live` while the scene around it has the court. `on` once the name should be
 * across it: the hero keeps its own show going until someone starts typing.
 */
export function NameSquad({
  live,
  always = false,
  taken,
}: {
  live: boolean
  always?: boolean
  taken?: (on: boolean) => void
}) {
  const world = useWorld()
  const run = useRun()
  const squad = useSquad()
  const to = useStartLink()
  const [typing, type] = useState(false)
  const start = useRef<HTMLAnchorElement>(null)
  const name = squad.trim()
  const on = live && (always || typing || !!name)
  useEffect(() => taken?.(on), [taken, on])
  useEffect(() => {
    if (!on) return
    world.play(null)
    world.paint(null, null)
    for (const n of NAMES) world.hold(n, false)
    world.stand(lineUp(), false)
    director.naming(true)
    return () => {
      run.stop()
      world.sign(null)
      director.naming(false)
    }
  }, [on, world, run])
  useEffect(() => {
    if (on) world.sign((name || tr('Your name here')).toLocaleUpperCase(), name ? LIME : undefined)
  }, [on, world, name])

  function edit(next: string) {
    // One of them jumps for every letter, along the line and back to the start.
    if (on && next.length > squad.length) world.jump(NAMES[(next.length - 1) % NAMES.length], 8)
    nameSquad(next)
  }
  /** A moment to enjoy it, then straight on. */
  function go(event: MouseEvent<HTMLAnchorElement>) {
    if (!on || !name || world.still) return
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    world.stand(lineUp(LIME), false)
    for (const n of NAMES) world.jump(n, 14)
    world.burst(0, 0, 0, 60)
    world.shake(1)
    world.rain(60)
    run.later(() => location.assign(to), 700)
  }
  return (
    <form
      className="rw-name"
      onSubmit={(event) => {
        event.preventDefault()
        start.current?.click()
      }}
    >
      <label>
        <Pencil size={20} aria-hidden="true" />
        <input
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
