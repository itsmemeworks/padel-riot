import { useState } from 'react'
import { Check, ChevronRight, Image, Plus, X } from 'lucide-react'
import { call, palettes, sameName, type Style } from '../shared/identity'
import { tr } from './language'
import { useClub } from './context'
import { thumbnail } from './thumbnail'
import { StyleBadge } from './StylePreview'
import { firstLongLine } from './style-lab'

export type Editing = { style: Style; patch: (changes: Partial<Style>) => void }
export function BadgeEditor({
  style,
  patch,
  label,
  portraits,
  wait,
}: Editing & {
  label: string
  portraits: () => void
  wait: (v: boolean) => void
}) {
  const { toast } = useClub()
  const names = {
    riot: tr('Riot'),
    electric: tr('Electric'),
    clay: tr('Clay'),
    mint: tr('Mint'),
    violet: tr('Violet'),
  }
  const [reading, read] = useState(false)
  return (
    <>
      <section className="settings-block">
        <h2>{tr('Colours')}</h2>
        <div className="palette-picks" role="group" aria-label={tr('Colours')}>
          {palettes.map((p) => (
            <button
              key={p}
              type="button"
              data-palette={p}
              aria-pressed={p === style.palette}
              onClick={() => patch({ palette: p })}
            >
              <i>{p === style.palette && <Check size={24} strokeWidth={3} />}</i>
              <b>{names[p]}</b>
            </button>
          ))}
        </div>
      </section>
      <div className="settings-box">
        <div className="setting-line badge-upload">
          <StyleBadge style={style} label={label} />
          <span className="setting-name">
            <b>{tr('Badge')}</b>
            <small>{tr('A square picture. Without one, it’s your first letter.')}</small>
          </span>
          <label className="btn soft compact file">
            {reading ? tr('Reading on this device…') : tr('Choose')}
            <input
              disabled={reading}
              type="file"
              aria-label={tr('Upload badge')}
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                read(true)
                wait(true)
                try {
                  patch({ badge: await thumbnail(f) })
                } catch (error) {
                  toast((error as Error).message, true)
                } finally {
                  read(false)
                  wait(false)
                }
              }}
            />
          </label>
          {style.badge && (
            <button
              className="icon-btn"
              type="button"
              disabled={reading}
              aria-label={tr('Remove badge')}
              onClick={() => patch({ badge: '' })}
            >
              <X />
            </button>
          )}
        </div>
        <button className="setting-line" type="button" onClick={portraits}>
          <span className="setting-icon">
            <Image />
          </span>
          <span className="setting-name">
            <b>{tr('Starter photos')}</b>
            <small>{tr('For people who haven’t joined yet')}</small>
          </span>
          <span className="setting-value">{style.starters.length}</span>
          <ChevronRight className="setting-arrow" />
        </button>
      </div>
      <small>
        {tr('Only the squad sees this. The app icon, buttons and warnings stay the same for everyone.')}
      </small>
    </>
  )
}
export function Words({
  style,
  patch,
  typing,
  setText,
}: Editing & { typing: string; setText: (v: string) => void }) {
  const [extra, add] = useState(false)
  const text = typing.trim()
  const ready =
    call.safeParse(text).success &&
    style.calls.length < 8 &&
    !style.calls.some((line) => sameName(line, text))
  function send() {
    if (!ready) return
    patch({ calls: [...style.calls, text] })
    setText('')
    add(false)
  }
  return (
    <>
      {(['greetings', 'lines'] as const).map((field) => {
        const title = field === 'greetings' ? tr('Greetings') : tr('One-liners')
        const limit = field === 'greetings' ? 50 : 110
        const max = field === 'greetings' ? 48 : 100
        const lines = style[field]
        const size = lines.filter((a) => a.trim()).length
        const long = firstLongLine(lines, limit)
        return (
          <label key={field} className="kit-lines">
            <span className="voice-used">
              {title}
              <small>{field === 'greetings' ? tr('{0} of 48', size) : tr('{0} of 100', size)}</small>
            </span>
            <textarea
              aria-label={title}
              rows={field === 'greetings' ? 3 : 4}
              maxLength={max * (limit + 3)}
              value={lines.join('\n')}
              aria-invalid={!!long || size > max}
              placeholder={
                field === 'greetings' ? tr('Ready, {name}?') : tr('That was going out. Probably.')
              }
              onChange={(e) => patch({ [field]: e.target.value.split('\n') })}
            />
            {long > 0 ? (
              <small className="error" role="alert">
                {tr('Line {0} is over {1} characters. Lose a few words.', long, limit)}
              </small>
            ) : (
              <small>
                {field === 'greetings'
                  ? tr('One per line. {name} becomes whoever’s looking.')
                  : tr('Up to {0} characters per line.', limit)}
              </small>
            )}
          </label>
        )
      })}
      <div className="settings-block">
        <div className="voice-used">
          <b>{tr('Squad reactions')}</b>
          <small>{tr('{0} of 8', style.calls.length)}</small>
        </div>
        <div className="kit-banter">
          {style.calls.map((line, i) => (
            <button
              className="btn soft compact"
              key={line}
              type="button"
              aria-label={tr('Remove {0}', line)}
              onClick={() => patch({ calls: style.calls.filter((_, j) => j !== i) })}
            >
              {line}
              <X size={15} />
            </button>
          ))}
          {style.calls.length < 8 &&
            (extra || typing ? (
              <div className="kit-call">
                <input
                  aria-label={tr('Squad reactions')}
                  maxLength={10}
                  value={typing}
                  placeholder={tr('Mine!')}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault()
                      send()
                    }
                  }}
                />
                <button type="button" className="btn soft compact" onClick={send} disabled={!ready}>
                  {tr('Add')}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={tr('Cancel')}
                  onClick={() => {
                    add(false)
                    setText('')
                  }}
                >
                  <X />
                </button>
              </div>
            ) : (
              <button type="button" className="btn soft compact" onClick={() => add(true)}>
                <Plus />
                {tr('Add')}
              </button>
            ))}
        </div>
        <small>{tr('Two words, ten characters. Everyone can react with these.')}</small>
        {text && !ready && (
          <small role="status" className="error">
            {tr(
              'Use up to eight different catchphrases, each with at most two words and ten characters.',
            )}
          </small>
        )}
      </div>
    </>
  )
}
