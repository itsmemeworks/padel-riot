import { useOffer } from './offer'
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
  return useOffer().mode
}
export function CloudTerms() {
  const { mode, firstMonthFree } = useOffer()
  return (
    <span className="host-terms">
      {firstMonthFree ? (
        <>
          <strong>{tr('First month free. No automatic charges.')}</strong> {tr('No card needed')}
          <br />
          <strong>{tr('Then £1.49 per player per month if you opt in.')}</strong>
        </>
      ) : (
        <>
          <strong>{tr('£1.49 per player per month.')}</strong>{' '}
          {tr('Nothing’s charged unless you choose it.')}
        </>
      )}{' '}
      {tr('Set up and book for free. Only the four on court need a pass to record a score.')}{' '}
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
