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

import { upstream } from '../shared/source.js'
import { version, type Update } from '../shared/release.js'
import { phrase } from './language'
export function HostRelease() {
  const { board, send, busy } = useClub()
  const [update, show] = useState<Update>()
  const [checking, set] = useState(false)
  const host = board.host
  if (!host) return null
  const check = async () => {
    set(true)
    try {
      show((await send({ op: 'checkRelease' }))?.update)
    } finally {
      set(false)
    }
  }
  const next = update?.latest
  return (
    <section className="card stack host-release">
      <div className="card-head">
        <h2>
          <RefreshCw />
          {tr('Server updates')}
        </h2>
        <b>v{host.version}</b>
      </div>
      <small>
        {phrase('Client protocol {0}', host.api)} · {phrase('Browser version {0}', version)}
      </small>
      <p>
        {tr(
          'Refreshing loads what your host has installed. The host installs server updates after a backup.',
        )}
      </p>
      {host.version !== version && (
        <p className="hint">{tr('Refresh to load the installed version.')}</p>
      )}
      <button className="btn soft" disabled={checking || busy} onClick={check}>
        {checking ? tr('Checking…') : tr('Check for updates')}
      </button>
      <small>{tr('Only this check contacts GitHub from your server. No squad details are sent.')}</small>
      {update && (
        <div className="stack release-result" role="status">
          <b>
            {!next
              ? tr('No published release found.')
              : update.newer
                ? phrase('Version {0} available', next.version)
                : tr('No newer release found.')}
          </b>
          {next && (
            <>
              <span>{phrase('Client protocol {0}', next.api)}</span>
              {next.api !== host.api && (
                <span>{tr('Check client compatibility before upgrading.')}</span>
              )}
              <a
                className="plain"
                target="_blank"
                rel="noopener noreferrer"
                href={upstream + '/releases/tag/v' + next.version}
              >
                {tr('Release notes')}
              </a>
            </>
          )}
        </div>
      )}
      <a
        className="plain align-start"
        target="_blank"
        rel="noopener noreferrer"
        href={upstream + '/blob/main/docs/upgrade.md'}
      >
        {tr('Backup and upgrade guide')}
      </a>
    </section>
  )
}
