// The public site only loads these fictional screens after an explicit visit.
// The portable, offline edition has its own single-file entry in standalone.tsx.
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { extendWords, prepareLanguage, tr } from './language'
import './index.css'
import { Site } from './website/Site'

const InstallGuide = lazy(async () => ({ default: (await import('./InstallGuide')).InstallGuide }))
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
extendWords((code) => siteWords['./website/locales/' + code + '.json']())

void prepareLanguage().then(() => {
  const root = document.getElementById('root')!
  // The static page is already readable, and may already be in use.
  // Someone still where their link put them follows the link, not the pixels:
  // other languages take up more room than the English page they arrived on.
  const linked = document.querySelector(':target')?.getBoundingClientRect().top ?? Infinity
  const early = {
    y: Math.abs(linked) < 120 ? 0 : scrollY,
    menuOpen: !!root.querySelector('.rw-menu[open]'),
  }
  createRoot(root).render(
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
            {route === 'install' || route === 'install/practice' ? (
              <InstallGuide practice={route === 'install/practice'} />
            ) : (
              <Demo path={route.slice(5)} />
            )}
          </Suspense>
        </Preview>
      )}
    </Site>,
  )
})
