import { useEffect, useState } from 'react'
declare const __RIOT_FREE_BETA__: boolean
import { cloud } from './edition'
import { tr } from './language'
import { Toggle } from './ui'

// No cookies, browser identifiers, group IDs, entered text or URLs. The
// self-hosted edition never runs this path, even after opting into counts.
export function stepView(step: string) {
  if (!cloud || !step) return
  void fetch('/api/step', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Riot': '1' },
    body: JSON.stringify({ platform: 'web', step }),
    referrerPolicy: 'no-referrer',
    credentials: 'omit',
    cache: 'no-store',
    keepalive: true,
    redirect: 'error',
  }).catch(() => {})
}
export function useMode() {
  // The distribution without a purchase module cannot take payments.
  // Show its actual terms on first paint, even on slow networks.
  const [mode, set] = useState(
    typeof __RIOT_FREE_BETA__ !== 'undefined' && __RIOT_FREE_BETA__ ? 'beta' : '',
  )
  useEffect(() => {
    if (!cloud) return
    const ctl = new AbortController()
    void fetch('/api/config', { cache: 'no-store', credentials: 'omit', signal: ctl.signal })
      .then(async (r) => {
        if (r.ok) {
          const body = (await r.json()) as { edition?: string; billing?: string }
          if (!ctl.signal.aborted && body.edition === 'cloud') set(String(body.billing))
        }
      })
      .catch(() => {})
    return () => ctl.abort()
  }, [])
  return mode
}
export function CloudTerms() {
  const mode = useMode()
  return (
    <span className="host-terms">
      <strong>
        {mode === 'beta' ? tr('Free beta. No automatic charges.') : tr('£1.49 per player per month.')}
      </strong>{' '}
      {mode === 'beta' ? (
        <>
          {tr('No card needed')}
          <br />
          <strong>{tr('After the beta, £1.49 per player per month.')}</strong>{' '}
          {tr(
            'Setup and bookings stay free. Each of the four on court needs their own pass to record results. One pass covers the whole month.',
          )}
        </>
      ) : (
        tr('Set up and book for free. Only the four on court need a pass to record a score.')
      )}{' '}
      {mode === 'production' && tr('Manage your player pass in the mobile app.')}
    </span>
  )
}
export function ShareUsage({
  enabled,
  change,
  disabled = false,
}: {
  enabled: boolean
  change: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <Toggle on={enabled} onChange={change} disabled={disabled}>
      {tr('Share usage counts')} · {tr('Optional')}
      <small>
        {tr(
          'Send player, device, match and feature counts to Padel Riot with a random squad ID, language and platform. No names, messages or scores. Change this in Admin.',
        )}
      </small>
    </Toggle>
  )
}
