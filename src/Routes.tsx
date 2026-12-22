import { tr } from './language'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { samplePair } from './ThursdayChat'
import { standalone, showcase } from './edition'
import { useRoute } from './useRoute'
import { readEarlyPoll } from './TimeSample'

function publicRoute(path: string) {
  return (
    !!samplePair(path) ||
    (showcase && ['hosting', 'install', 'install/practice'].includes(path)) ||
    /^(top|draw|teams|find-time|numbers|replay|picks|match-day|cup|faq|demo(?:\/.*)?)?$/.test(path)
  )
}

export function Routes({ children }: { children: (route: string) => ReactNode }) {
  const initial =
    typeof document !== 'undefined' && document.documentElement.dataset.install === 'single'
      ? 'start'
      : ''
  const route = useRoute(initial, standalone ? publicRoute : undefined)
  // Capture the static poll before React replaces it, including on a direct
  // #find-time visit where useRoute renders the opening screen first.
  const [early, clear] = useState(() =>
    showcase && typeof document !== 'undefined' ? readEarlyPoll() : undefined,
  )
  useEffect(() => {
    if (route !== 'opening' && early) clear(undefined)
  }, [route, early])
  const pair = useMemo(() => samplePair(route), [route])
  const landing =
    !!pair ||
    [
      '',
      'top',
      'draw',
      'teams',
      'find-time',
      'numbers',
      'replay',
      'picks',
      'match-day',
      'cup',
      'faq',
      ...(showcase ? ['hosting'] : []),
    ].includes(route)
  useEffect(() => {
    if (landing) {
      const frame = requestAnimationFrame(() => {
        if (early?.visible) {
          const grid = document.querySelector('.weekend-grid')
          grid?.scrollIntoView({ block: 'center', behavior: 'instant' })
          if (early.focused)
            grid
              ?.querySelector<HTMLButtonElement>('[data-current="true"]')
              ?.focus({ preventScroll: true })
        } else if (pair) {
          document
            .querySelector('#numbers .face-card')
            ?.scrollIntoView({ block: 'start', behavior: 'instant' })
        } else {
          document.getElementById(route === 'teams' ? 'draw' : route || 'top')?.scrollIntoView()
        }
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [route, landing, pair])
  if (route === 'opening') return <div className="app-loader">{tr('Opening your clubhouse…')}</div>
  if (landing)
    return (
      <Landing
        linkedPair={pair}
        early={early}
        draw={route === 'teams' ? 'teams' : route === 'draw' ? 'bench' : undefined}
      />
    )
  return children(route)
}
