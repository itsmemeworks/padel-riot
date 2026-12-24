import { landingSection } from './navigation'
import { tr } from './language'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { samplePair } from './ThursdayChat'
import { standalone, showcase } from './edition'
import { useRoute } from './useRoute'
import { readEarlyReplay } from './Replay'
import { readEarlyPoll } from './TimeSample'

function publicRoute(path: string) {
  return (
    !!samplePair(path) ||
    (showcase && ['hosting', 'install', 'install/practice'].includes(path)) ||
    landingSection(path) ||
    /^demo(?:\/.*)?$/.test(path)
  )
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
  // A direct anchor visit renders the opening screen first. Capture any
  // choices from the static page before it disappears, then consume them once.
  const [early, clear] = useState(() =>
    showcase && typeof document !== 'undefined'
      ? {
          poll: readEarlyPoll(),
          replay: readEarlyReplay(),
          menu: !!document.querySelector('.site[data-static] .site-menu[open]'),
        }
      : undefined,
  )
  useEffect(() => {
    if (route !== 'opening' && early) clear(undefined)
  }, [route, early])
  const pair = useMemo(() => samplePair(route), [route])
  const landing = !!pair || landingSection(route) || (showcase && route === 'hosting')
  useEffect(() => {
    if (landing) {
      const frame = requestAnimationFrame(() => {
        if (early?.replay?.visible) {
          const board = document.querySelector('#replay .race-board')
          board?.scrollIntoView({ block: 'center', behavior: 'instant' })
          if (early.replay.focused) {
            const selector =
              early.replay.focused === 'slider'
                ? '.race-track input'
                : '.sprint-follow[aria-pressed="true"]'
            board?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
          }
        } else if (early?.poll?.visible) {
          const grid = document.querySelector('.weekend-grid')
          grid?.scrollIntoView({ block: 'center', behavior: 'instant' })
          if (early.poll.focused)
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
        section={route}
        linkedPair={pair}
        early={early?.poll}
        earlyReplay={early?.replay}
        earlyMenu={early?.menu}
        draw={route === 'teams' ? 'teams' : route === 'draw' ? 'bench' : undefined}
      />
    )
  return children?.(route) ?? null
}
