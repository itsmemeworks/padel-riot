import { flushSync } from 'react-dom'

// A native fragment navigation can load a second copy of the entire page
// in iPhone Safari. Keep internal visits in the current document and let
// the browser keep the URL, shareable links and Back/Forward history.
export const routeEvent = 'riot:visit'

export function goto(path: string) {
  const hash = path.startsWith('#') ? path : '#' + path
  if (location.hash === hash) {
    document.getElementById(hash.slice(1))?.scrollIntoView()
    return
  }
  try {
    history.pushState(history.state, '', hash)
  } catch {
    // Some local file viewers do not permit pushState.
    location.hash = hash
    return
  }
  window.dispatchEvent(new Event(routeEvent))
}

export function followFragment(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  if (!(e.target instanceof Element)) return
  const a = e.target.closest('a[href^="#"]')
  if (
    !(a instanceof HTMLAnchorElement) ||
    a.hasAttribute('download') ||
    (a.target && a.target !== '_self')
  )
    return
  if (
    !a.hash ||
    a.origin !== location.origin ||
    a.pathname !== location.pathname ||
    a.search !== location.search
  )
    return
  e.preventDefault()
  // Commit the new page with the native link click. Otherwise the URL can point to
  // setup while keyboard entry or autofill still targets the admin form underneath.
  flushSync(() => goto(a.hash))
}
// A completed setup or a spent private link isn't a page to return to with Back.
export function replaceRoute(path: string) {
  history.replaceState(history.state, '', location.pathname + '#' + path)
  window.dispatchEvent(new Event(routeEvent))
}

export function landingSection(path: string) {
  return /^(top|draw|teams|find-time|numbers|replay|picks|match-day|cup|targets|faq)?$/.test(path)
}
