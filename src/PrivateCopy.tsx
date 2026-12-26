import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { tr } from './language'

// A clipboard failure must never put a bearer credential on screen, even
// briefly. The general-purpose share button has a text fallback.
export function PrivateCopy({
  text,
  label,
  primary = false,
}: {
  text: string
  label: string
  primary?: boolean
}) {
  const [state, set] = useState<'done' | 'failed'>()
  useEffect(() => {
    if (state !== 'done') return
    const timer = setTimeout(() => set(undefined), 2500)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <>
      <button
        type="button"
        className={primary ? 'btn primary' : 'btn soft compact'}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            set('done')
          } catch {
            set('failed')
          }
        }}
      >
        {state === 'done' ? <Check /> : <Copy />}
        {state === 'done' ? tr('Copied') : label}
      </button>
      {state === 'failed' && (
        <p role="alert" data-copy-error>
          {tr('Couldn’t copy it. Allow clipboard access and try again.')}
        </p>
      )}
    </>
  )
}
