import { useEffect, useLayoutEffect, useState } from 'react'
import { RefreshCw, X } from 'lucide-react'
import { tr } from './language'
import { useClub } from './context'

// Compare the content-addressed entry on this host. The normal squad
// response signals an upgrade. A visible tab also checks for rebuilds.
// An interactive development server has no deployed entry to compare.
const entry = /^\/assets\/index-[\w-]+\.js$/
// Also catch a host rebuilding the same release, or rolling back the frontend.
const interval = 2 * 60_000
const foreground = 20_000
const remembered = 'riot:later'
function deferred() {
  try {
    return localStorage.getItem(remembered) || ''
  } catch {
    return ''
  }
}

// Use only the current entry. There is no need to save a route, squad or identity.
// The lazy page can arrive after the frame, so wait for the scroll range to grow.
function useReadingPlace(path: string) {
  useLayoutEffect(() => {
    const { riotReadingPlace: y, ...rest } = window.history.state ?? {}
    if (!Number.isFinite(y) || y < 1) return
    let stopped = false
    const restore = () => {
      if (stopped) return
      window.scrollTo(0, y)
      if (Math.abs(window.scrollY - y) < 2) stop()
    }
    const observer = new ResizeObserver(restore)
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    const timer = setTimeout(stop, 5000)
    function stop() {
      if (stopped) return
      stopped = true
      observer.disconnect()
      clearTimeout(timer)
      for (const event of events) window.removeEventListener(event, stop)
    }
    const frame = requestAnimationFrame(() => {
      try {
        window.history.replaceState(rest, '')
      } catch {
        /* browsing in a restricted frame */
      }
      observer.observe(document.body)
      restore()
    })
    for (const event of events) window.addEventListener(event, stop, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      stop()
    }
  }, [path])
}
export function HostUpdate() {
  const { path, busy, status } = useClub()
  const [next, ready] = useState('')
  useReadingPlace(path)
  const [later, dismiss] = useState(deferred)
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    setEditing(false)
    function edit(e: Event) {
      if (e.target instanceof Element && e.target.closest('.app-section')) setEditing(true)
    }
    document.addEventListener('input', edit, true)
    return () => document.removeEventListener('input', edit, true)
  }, [path])
  useEffect(() => {
    const current = Array.from(document.scripts, (s) => s.getAttribute('src') || '').find((s) =>
      entry.test(s),
    )
    if (!current) return
    let active = true
    let checked = Date.now()
    let lastHint = 0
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
        if (active && candidate) {
          ready(candidate === current ? '' : candidate)
          const seen = deferred()
          if (seen) dismiss(seen)
        }
      } catch {
        // During an outage keep the working app usable. Retry on the next check.
      } finally {
        clearTimeout(timeout)
        probe = undefined
      }
    }
    const visible = () => void check()
    // Long polls may complete together. Verify the entry exactly once
    // and back off if the matching assets haven't reached this edge yet.
    const signalled = () => {
      if (document.hidden || probe || Date.now() - lastHint < 60_000) return
      lastHint = Date.now()
      void check(true)
    }
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) void check(true)
    }
    const timer = setInterval(visible, interval)
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('pageshow', show)
    window.addEventListener('riot:release', signalled)
    window.addEventListener('online', visible)
    return () => {
      active = false
      probe?.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener('pageshow', show)
      window.removeEventListener('riot:release', signalled)
      window.removeEventListener('online', visible)
    }
  }, [])
  // A score can change without any native input event. Keep the offer
  // read-only in editors even when a hardware keyboard or a stepper is used.
  const score = /^(?:match\/[^/]+\/)?(score|correct|dispute|ruling)(\/|$)/.test(path)
  const reading =
    !path ||
    /^(matches|match|chat|stats|squad|player|achievements|wrapped|inbox|cup|alerts)(\/|$)/.test(path)
  const wait = score || editing || !reading || busy
  if (status !== 'live' || !next || later === next) return null
  function laterOn() {
    dismiss(next)
    try {
      localStorage.setItem(remembered, next)
    } catch {
      /* Stay dismissed for this session. */
    }
  }
  function reload() {
    if (wait || document.querySelector('dialog[open]')) return
    try {
      history.replaceState({ ...history.state, riotReadingPlace: window.scrollY }, '')
    } catch {
      /* Keep this URL. */
    }
    location.reload()
  }
  return (
    <div className="signal-strip host-update" role="status">
      <span>
        {score
          ? tr('There’s a new version. We’ll wait till your score’s sent.')
          : wait
            ? tr('There’s a new version. Finish here first.')
            : tr('There’s a new version.')}
      </span>
      {!wait && (
        <button type="button" aria-label={tr('Reload app')} onClick={reload}>
          {tr('Reload')}
        </button>
      )}
      <button type="button" aria-label={tr('Close')} onClick={laterOn}>
        <X aria-hidden />
      </button>
    </div>
  )
}

import { upstream } from '../shared/source.js'
import { version, type Update } from '../shared/release.js'
import { phrase } from './language'
export function HostRelease() {
  const { board, send, busy, status } = useClub()
  const [failed, fail] = useState(false)
  const [update, show] = useState<Update>()
  const [checking, set] = useState(false)
  const host = board.host
  if (!host) return null
  const check = async () => {
    if (busy || checking || status === 'offline') return
    set(true)
    fail(false)
    show(undefined)
    try {
      const next = (await send({ op: 'checkRelease' }))?.update
      show(next)
      fail(!next)
    } catch {
      fail(true)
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
      <button className="btn soft" disabled={checking || busy || status === 'offline'} onClick={check}>
        {checking ? tr('Checking…') : failed ? tr('Try again') : tr('Check for updates')}
      </button>
      {failed && <p role="alert">{tr('Check your signal and try again.')}</p>}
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
