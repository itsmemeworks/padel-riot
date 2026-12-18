import { useEffect, useState } from 'react'
import { RefreshCw, X } from 'lucide-react'
import { tr } from './language'
import { useClub } from './context'

// Compare the content-addressed entry on this host. No release service,
// upstream repository checks, background polling or service worker handoff.
// With no interactive entry (e.g. a dev server), there is nothing to compare.
const entry = /^\/assets\/index-[\w-]+\.js$/
const interval = 15 * 60_000
const foreground = 5 * 60_000
export function HostUpdate() {
  const { path, busy, status } = useClub()
  const [next, ready] = useState('')
  const [later, dismiss] = useState('')
  useEffect(() => {
    const current = Array.from(document.scripts, (s) => s.getAttribute('src') || '').find((s) =>
      entry.test(s),
    )
    if (!current) return
    let active = true
    let checked = Date.now()
    let probe: AbortController | undefined
    async function check(restored = false) {
      if (document.hidden || probe || (!restored && Date.now() - checked < foreground)) return
      checked = Date.now()
      const controller = new AbortController()
      probe = controller
      const timeout = setTimeout(() => controller.abort(), 6000)
      try {
        const response = await fetch('/', {
          cache: 'reload',
          mode: 'same-origin',
          redirect: 'error',
          referrerPolicy: 'no-referrer',
          signal: controller.signal,
        })
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return
        const html = await response.text()
        const candidate = html.match(/<script\b[^>]*\ssrc=["'](\/assets\/index-[\w-]+\.js)["']/)?.[1]
        if (active && candidate) ready(candidate === current ? '' : candidate)
      } catch {
        // During an outage keep the working app usable. Retry on the next check.
      } finally {
        clearTimeout(timeout)
        probe = undefined
      }
    }
    const visible = () => void check()
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) void check(true)
    }
    const timer = setInterval(visible, interval)
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('pageshow', show)
    return () => {
      active = false
      probe?.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener('pageshow', show)
    }
  }, [])
  // Home has no score or booking draft to lose. A draw makes its background inert.
  if (path || busy || status !== 'live' || !next || later === next) return null
  return (
    <div className="hint host-update" role="status">
      <span>{tr('A Padel Riot update is ready.')}</span>
      <button type="button" className="btn primary compact" onClick={() => location.reload()}>
        <RefreshCw aria-hidden="true" />
        {tr('Reload app')}
      </button>
      <button type="button" className="icon-btn" aria-label={tr('Close')} onClick={() => dismiss(next)}>
        <X aria-hidden="true" />
      </button>
    </div>
  )
}
