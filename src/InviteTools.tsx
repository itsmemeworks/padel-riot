import { useState } from 'react'
import { Mail, Share2 } from 'lucide-react'
import { tr } from './language'
import { Share } from './ui'

export function invitation(name: string) {
  return (
    tr(
      '🎾 Join {0} on Padel Riot! Let’s pick teams, track our scores and settle who’s carrying who.',
      name,
    ) +
    '\n\n' +
    tr('Choose a nickname, then send me your four-digit code privately. I’ll let you in.')
  )
}

export function InviteTools({ name, url }: { name: string; url: string }) {
  const [expanded, expand] = useState(false)
  const text = invitation(name) + '\n\n' + url
  const available =
    typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare({ text }))
  async function share() {
    if (available) {
      try {
        await navigator.share({ text })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    expand((v) => !v)
  }
  return (
    <div className="invite-tools">
      <div className="invite-send">
        <button
          className="btn primary"
          type="button"
          onClick={share}
          aria-expanded={!available || expanded ? expanded : undefined}
        >
          <Share2 />
          {tr('Share invite')}
        </button>
        <Share copy text={url} label={tr('Copy link')} />
        <Share copy text={text} label={tr('Copy message')} />
      </div>
      {expanded && (
        <div className="invite-preview">
          <label>
            {tr('Text to share')}
            <textarea
              aria-label={tr('Text to share')}
              readOnly
              value={text}
              rows={6}
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
          <div className="button-row">
            <Share copy label={tr('Copy for WhatsApp')} text={text} />
            <a
              className="btn soft compact"
              href={
                'mailto:?subject=' +
                encodeURIComponent(tr('Private squad invite') + ' · Padel Riot') +
                '&body=' +
                encodeURIComponent(text)
              }
            >
              <Mail />
              {tr('Email invite')}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
