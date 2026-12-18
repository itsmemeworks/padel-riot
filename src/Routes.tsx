import { useLanguage, tr } from './language'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { samplePair } from './ThursdayChat'
import { standalone, showcase } from './edition'
import { followFragment, routeEvent } from './navigation'
export function Routes({ children }: { children: (route: string) => ReactNode }) {
  // Re-render the route without remounting a form, replay or demo session.
  useLanguage()
  const [route, set] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.install === 'single'
      ? 'opening'
      : '',
  )
  useEffect(() => {
    const onHash = (event?: Event) => {
      // A fragment visit can dispatch popstate, then hashchange. Once a private
      // URL has been scrubbed, the second event belongs to a superseded URL.
      if (event instanceof HashChangeEvent && event.newURL !== location.href) return
      const path =
        location.hash.slice(1) || (document.documentElement.dataset.install === 'single' ? 'start' : '')
      if (
        standalone &&
        !samplePair(path) &&
        !(showcase && ['hosting', 'install', 'install/practice'].includes(path)) &&
        !/^(top|draw|numbers|replay|picks|cup|faq|demo(?:\/.*)?)?$/.test(path)
      ) {
        history.replaceState({}, '', location.pathname + '#top')
        set('top')
      } else set(path)
    }
    document.addEventListener('click', followFragment)
    window.addEventListener(routeEvent, onHash)
    window.addEventListener('popstate', onHash)
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => {
      document.removeEventListener('click', followFragment)
      window.removeEventListener(routeEvent, onHash)
      window.removeEventListener('popstate', onHash)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])
  const pair = useMemo(() => samplePair(route), [route])
  const landing =
    !!pair ||
    [
      '',
      'top',
      'draw',
      'numbers',
      'replay',
      'picks',
      'cup',
      'faq',
      ...(showcase ? ['hosting'] : []),
    ].includes(route)
  useEffect(() => {
    if (landing) {
      const frame = requestAnimationFrame(() => {
        if (pair) {
          document
            .querySelector('#numbers .face-card')
            ?.scrollIntoView({ block: 'start', behavior: 'instant' })
        } else {
          document.getElementById(route || 'top')?.scrollIntoView()
        }
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [route, landing, pair])
  if (route === 'opening') return <div className="app-loader">{tr('Opening your clubhouse…')}</div>
  if (landing) return <Landing linkedPair={pair} />
  return children(route)
}
