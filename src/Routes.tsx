import { tr } from './language'
import { useEffect, useMemo, type ReactNode } from 'react'
import { Landing } from './Landing'
import { samplePair } from './ThursdayChat'
import { standalone, showcase } from './edition'
import { useRoute } from './useRoute'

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
        if (pair) {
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
        draw={route === 'teams' ? 'teams' : route === 'draw' ? 'bench' : undefined}
      />
    )
  return children(route)
}
