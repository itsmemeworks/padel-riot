import { Download, Share2, Image, Check } from 'lucide-react'
import { useArt } from './useCardArt'
import { useTransfer } from './useTransfer'
import { canCopyImage, canOffer, copyImage, offer, saveImage as savePNG } from './pictureTransfer'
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
  const { note, begin } = useTransfer(art)
  const message = note?.words
  const share = canOffer(art?.file)
  const copy = canCopyImage()
  async function send() {
    if (!art?.file) return
    const report = begin()
    if (share) {
      report(
        (await offer(art.file)) === 'returned'
          ? tr('Still here if you want it.')
          : tr('Save the card and attach it in WhatsApp.'),
      )
      return
    }
    try {
      await copyImage(art.file)
      report(tr('Copied'))
    } catch {
      report(tr('Save the card and attach it in WhatsApp.'))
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
          if (!art?.url || !art.file) return
          const report = begin()
          report(
            savePNG(art.url, filename || art.file.name)
              ? tr('Download started.')
              : tr('The picture didn’t save. Try again, or copy the words.'),
          )
        }}
      >
        <Download />
        {tr('Save card')}
      </button>
      {message && <small role="status">{message}</small>}
    </>
  )
}
