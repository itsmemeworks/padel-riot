import { useEffect, useState } from 'react'
import { Download, Share2, Image, Check, Eye } from 'lucide-react'
import { type Game, confirmed } from '../shared/model.js'
import { useArt, useResultArt } from './useCardArt'
import { useClub } from './context'
import { Page } from './Club'
import { Share } from './ui'
import { CardStyle, useCardStyle } from './CardStyle'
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

export function MatchCard({
  m,
  anonymous = false,
  night = false,
}: {
  m: Game
  anonymous?: boolean
  night?: boolean
}) {
  const { g, now, go } = useClub()
  const style = useCardStyle(!anonymous, night)
  const ready = confirmed(m, now) && m.slots.length === 4
  const { art, text } = useResultArt(g, m, style.personal, ready, style.night, style.caption)
  if (!ready)
    return (
      <Page title={tr('Final score')}>
        <button className="btn soft" onClick={() => go('match/' + m.id)}>
          {tr('View match')}
        </button>
      </Page>
    )
  return (
    <Page title={tr('Share result')}>
      <div className="result-share">
        <div className="card-art" aria-busy={!art}>
          {art?.url ? (
            <img src={art.url} alt={text} width={1080} height={1080} />
          ) : (
            <div role="status">{art?.failed ? text : tr('Preparing card…')}</div>
          )}
        </div>
        <section className="card stack">
          <h2>
            <Eye />
            {tr('WhatsApp preview')}
          </h2>
          <p>
            {tr('Only the card is shared. The court, time, chat and private links stay in your squad.')}
          </p>
          <CardStyle style={style} />
          <ImageActions art={art} />
          <Share key={text} text={text} credit copy label={tr('Copy for WhatsApp')} />
        </section>
      </div>
    </Page>
  )
}
