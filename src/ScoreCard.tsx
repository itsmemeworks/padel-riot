import { useEffect, useState } from 'react'
import { Download, Share2, Image, Check } from 'lucide-react'
import { useArt } from './useCardArt'
import { tr } from './language'
import './scorecard.css'

export function ImageActions({
  art,
  filename,
  compact = false,
}: {
  art: ReturnType<typeof useArt>
  filename?: string
  compact?: boolean
}) {
  const [message, note] = useState('')
  useEffect(() => {
    note('')
  }, [art])
  const share =
    art?.file && typeof navigator.share === 'function' && navigator.canShare?.({ files: [art.file] })
  const copy = typeof navigator.clipboard?.write === 'function' && typeof ClipboardItem !== 'undefined'
  async function send() {
    if (!art?.file) return
    try {
      if (share) await navigator.share({ files: [art.file] })
      else {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': art.file })])
        note(tr('Copied'))
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') note(tr('Save the card and attach it in WhatsApp.'))
    }
  }
  if (art?.failed) return <p role="alert">{tr('Image unavailable. You can still copy the text.')}</p>
  return (
    <>
      {(share || copy) && (
        <button
          type="button"
          className={'btn primary card-export' + (compact ? ' compact' : '')}
          onClick={send}
          disabled={!art?.file}
        >
          {share ? <Share2 /> : message === tr('Copied') ? <Check /> : <Image />}
          {share ? tr('Share card') : tr('Copy image')}
        </button>
      )}
      <button
        className={
          'btn card-export ' + (share || copy ? 'soft' : 'primary') + (compact ? ' compact' : '')
        }
        type="button"
        disabled={!art?.url}
        onClick={() => {
          if (!art?.url) return
          const a = document.createElement('a')
          a.href = art.url
          a.download = filename || art.file!.name
          document.body.appendChild(a)
          a.click()
          a.remove()
        }}
      >
        <Download />
        {tr('Save card')}
      </button>
      {message && <small role="status">{message}</small>}
    </>
  )
}
