import { landingSection } from './navigation'
import { tr } from './language'
import { useEffect, type ReactNode } from 'react'
import { Landing } from './Landing'
import { standalone } from './edition'
import { useRoute } from './useRoute'

function publicRoute(path: string) {
  return landingSection(path) || /^demo(?:\/.*)?$/.test(path)
}

export function Routes({ children }: { children: (route: string) => ReactNode }) {
  const initial =
    typeof document !== 'undefined' && document.documentElement.dataset.install === 'single'
      ? 'start'
      : ''
  const route = useRoute(initial, standalone ? publicRoute : undefined)
  return <Destination route={route}>{children}</Destination>
}

export function Destination({
  route,
  children,
}: {
  route: string
  children?: (route: string) => ReactNode
}) {
  const landing = landingSection(route)
  useEffect(() => {
    if (landing) {
      const frame = requestAnimationFrame(() => {
        document.getElementById(route === 'teams' ? 'draw' : route || 'top')?.scrollIntoView()
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [route, landing])
  if (route === 'opening') return <div className="app-loader">{tr('Opening your clubhouse…')}</div>
  if (landing)
    return (
      <Landing
        section={route}
        draw={route === 'teams' ? 'teams' : route === 'draw' ? 'bench' : undefined}
      />
    )
  return children?.(route) ?? null
}
