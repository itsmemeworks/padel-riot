// The public site only loads these fictional screens after an explicit visit.
// The portable, offline edition has its own single-file entry in standalone.tsx.
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { extendWords, prepareLanguage, tr } from './language'
import { deployment } from './edition'
import { renew } from './website/renew'
import './index.css'
import { Site } from './website/Site'
import { keepOffer } from './website/sections/NameSquad'

const InstallGuide = lazy(async () => ({ default: (await import('./InstallGuide')).InstallGuide }))
const SelfHost = lazy(async () => ({ default: (await import('./website/setup/SelfHost')).SelfHost }))
const Demo = lazy(async () => ({ default: (await import('./Demo')).Demo }))

class Preview extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app-loader">
        <button className="btn primary" onClick={() => location.reload()}>
          {tr('Reload app')}
        </button>
      </main>
    )
  }
}
const siteWords = import.meta.glob<Record<string, string>>('./website/locales/*.json', {
  import: 'default',
})
extendWords((code) => siteWords['./website/locales/' + code + '.json'](), renew)

void prepareLanguage().then(async () => {
  const pressed = document.querySelector('.rw-name a[data-pressed]')
  if (pressed)
    await new Promise<void>((resolve) =>
      pressed.addEventListener('riot:released', () => resolve(), { once: true }),
    )
  const root = document.getElementById('root')!
  // The static page is already readable, and may already be in use.
  // Someone still where their link put them follows the link, not the pixels:
  // other languages take up more room than the English page they arrived on.
  // Links land partway into a scene. Safari can miss that by a screen on the first visit.
  const target = document.querySelector(':target')
  const linked = target
    ? target.getBoundingClientRect().top - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0)
    : Infinity
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const slack = visit?.type === 'navigate' ? innerHeight * 1.5 : 120
  const early = {
    y: Math.abs(linked) < slack ? 0 : scrollY,
    menuOpen: !!root.querySelector('.rw-menu[open]'),
  }
  // The translated page can be ready for typing before the interactive court.
  // Keep just that field when React replaces the static form.
  const field = root.querySelector<HTMLInputElement>('.rw-name input')
  const earlyLabel = field?.value
  const cursor =
    field && field === document.activeElement
      ? ([field.selectionStart, field.selectionEnd] as const)
      : undefined
  if (earlyLabel) {
    keepOffer(earlyLabel.trim(), root.querySelector<HTMLAnchorElement>('.rw-name a')?.hash ?? '')
    history.replaceState(
      { ...history.state, riotLabel: earlyLabel.slice(0, 42), riotLabelTime: Date.now() },
      '',
    )
  }
  // A concurrent first render leaves a window between reading the name and
  // replacing its field. Keep that change within this browser event.
  document.dispatchEvent(new Event('riot:interactive'))
  const app = createRoot(root)
  flushSync(() =>
    app.render(
      <Site early={early}>
        {(route) => (
          <Preview>
            <Suspense
              fallback={
                <main className="app-loader" role="status">
                  {tr('Opening your clubhouse…')}
                </main>
              }
            >
              {route.startsWith('install') && deployment ? (
                <SelfHost route={route} />
              ) : route.startsWith('install') ? (
                <InstallGuide practice={route === 'install/practice'} />
              ) : (
                <Demo path={route.slice(5)} />
              )}
            </Suspense>
          </Preview>
        )}
      </Site>,
    ),
  )
  if (cursor) {
    const next = root.querySelector<HTMLInputElement>('.rw-name input')
    next?.focus({ preventScroll: true })
    next?.setSelectionRange(...cursor)
  }
})
