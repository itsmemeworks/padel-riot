import { useEffect, useState } from 'react'
import { Download, Share2, Image, Check, Eye } from 'lucide-react'
import { type Game, type Group, confirmed, player, scoreLine } from '../shared/model.js'
import { resultMoment } from '../shared/moments.js'
import { face, caption, resultImage } from './cards'
import { useClub } from './context'
import { Page } from './Club'
import { Share, Toggle } from './ui'
import { locale, tr } from './language'
import './scorecard.css'

// Render before the tap. Mobile browsers require the share sheet to open
// during the original user gesture. Never keep a URL for a stale preview.
export function useArt(key: string, render: () => Promise<File>) {
  const [ready, set] = useState<{ key: string; file?: File; url?: string; failed?: boolean }>()
  useEffect(() => {
    let active = true,
      href = ''
    if (key)
      void render()
        .then((file) => {
          if (!active) return
          href = URL.createObjectURL(file)
          set({ key, file, url: href })
        })
        .catch(() => {
          if (active) set({ key, failed: true })
        })
    return () => {
      active = false
      if (href) URL.revokeObjectURL(href)
    }
  }, [key])
  return ready?.key === key ? ready : undefined
}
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

export function cardFaces(g: Group, m: Game, personal: boolean) {
  return m.slots.map((id, i) =>
    personal ? face(player(g, id)) : { name: (i < 2 ? 'A' : 'B') + ((i % 2) + 1) },
  )
}
export function MatchCard({ m }: { m: Game }) {
  const { g, now, go } = useClub()
  const [personal, toggle] = useState(true)
  const faces = cardFaces(g, m, personal)
  const ready = confirmed(m, now) && m.slots.length === 4
  const key = ready ? JSON.stringify([locale(), m.id, m.score, faces, personal]) : ''
  const art = useArt(key, () => resultImage(faces, m.score!))
  if (!ready)
    return (
      <Page title={tr('Final score')}>
        <button className="btn soft" onClick={() => go('match/' + m.id)}>
          {tr('View match')}
        </button>
      </Page>
    )
  const team = (i: number) =>
    faces
      .slice(i, i + 2)
      .map((p) => p.name)
      .join(' & ')
  const text = [
    tr('{0} vs {1}', team(0), team(2)),
    scoreLine(m.score!),
    caption(resultMoment(m.score!)),
  ].join('\n')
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
          <Toggle on={personal} onChange={toggle}>
            {tr('Names and avatars')}
          </Toggle>
          <ImageActions art={art} />
          <Share text={text} credit copy label={tr('Copy for WhatsApp')} />
        </section>
      </div>
    </Page>
  )
}
