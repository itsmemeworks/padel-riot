// The public website: one match night on a court you scroll through.
import { useCallback, useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react'
import { tr } from '../language'
import { routeEvent } from '../navigation'
import { Apps } from './apps/Apps'
import { direct, director, useLive } from './director'
import { Header } from './Header'
import { WorldContext, type FeatureId } from './kit'
import { readLink } from './linked'
import { sceneFor } from './scenes'
import { AnyCourt, Captions } from './sections/AnyCourt'
import { Feature } from './sections/Features'
import { Hero } from './sections/Hero'
import { Hosting } from './sections/Hosting'
import { Plans } from './sections/Plans'
import { Rest } from './sections/Rest'
import { Scene } from './sections/Scene'
import { Why } from './sections/Why'
import { SectionNav } from './SectionNav'
import { Stats } from './stats/Stats'
import { useStage } from './world/current'
import { bringCourt } from './arrive'
import './website.css'

const BEFORE: FeatureId[] = ['find-time', 'chat']
const AFTER: FeatureId[] = ['draw', 'teams', 'picks', 'match-day', 'numbers', 'replay', 'cup']

/** How the visitor got to this address, and where the page was the last time. */
export type Arrival = {
  route: string
  /** Back, Forward or a reload: return to this scroll position. */
  y?: number
  /** Followed a link on this page, which is already gliding there. */
  clicked?: boolean
  menuOpen?: boolean
}

export function Website({ arrival }: { arrival: Arrival }) {
  const court = useStage()
  const page = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const { route } = arrival

  useLayoutEffect(() => direct(page.current!, host.current!), [])
  useEffect(() => bringCourt(), [])
  useLayoutEffect(() => {
    // A link on the page has already set off. See visit().
    if (arrival.clicked) return
    readLink(route)
    if (arrival.y !== undefined) scrollTo({ top: arrival.y, behavior: 'instant' })
    else director.goto(sceneFor(route) ?? 'top', false)
  }, [arrival, route])

  // The demo and the installer open the usual way. Everything else is on the page.
  function follow(event: MouseEvent) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey)
      return
    const link = (event.target as Element).closest('a[href^="#"]')
    const path = link?.getAttribute('href')?.slice(1)
    if (path === undefined) return
    if (!sceneFor(path)) return remember()
    event.preventDefault()
    visit(path)
  }
  const step = useCallback((id: string) => visit(id, true), [])
  const next = useCallback((id: FeatureId) => visit(id), [])
  return (
    <WorldContext value={court}>
      <div
        className="rw"
        ref={page}
        data-static={typeof document === 'undefined' || undefined}
        data-flat={!court.live || undefined}
        onClick={follow}
      >
        <i className="rw-probe" aria-hidden="true" />
        <div className="rw-stage" ref={host} aria-hidden="true" />
        <Captions />
        <Header menuOpen={!!arrival.menuOpen} />
        <main>
          <Hero />
          <Why />
          {BEFORE.map((id) => (
            <Feature key={id} id={id} next={next} />
          ))}
          <AnyCourt />
          {AFTER.map((id) => (
            <Feature key={id} id={id} next={next} />
          ))}
          <Phones />
          <BigScreen />
          <Hosting />
          <Plans />
          <Rest />
        </main>
        <SectionNav visit={step} />
      </div>
    </WorldContext>
  )
}
function Phones() {
  return (
    <Scene id="apps" label={tr('The apps')}>
      <Apps live={useLive('apps')} />
    </Scene>
  )
}
function BigScreen() {
  return (
    <Scene id="stats" label={tr('Stats')}>
      <Stats live={useLive('stats')} />
    </Scene>
  )
}

function focusScene(id: string) {
  const heading = document.querySelector<HTMLElement>(
    id === 'faq' ? '#questions-title' : `[data-scene="${id}"] :is(h1, h2)`,
  )
  if (!heading) return
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}

/**
 * Go to a scene and give it an address. The entry being left remembers its
 * scroll position for Back. Stepping along the bar replaces the address
 * instead, so ten taps aren't ten presses of Back, and the arrow keeps focus.
 */
function visit(path: string, stepping = false) {
  const hash = '#' + path
  if (stepping) history.replaceState(null, '', hash)
  else if (location.hash !== hash) {
    remember()
    history.pushState(null, '', hash)
  }
  window.dispatchEvent(new CustomEvent(routeEvent, { detail: 'link' }))
  readLink(path)
  const id = path === 'faq' ? path : sceneFor(path)!
  director.goto(id)
  if (!stepping) focusScene(id)
}
const remember = () => history.replaceState({ ...history.state, y: scrollY }, '')
