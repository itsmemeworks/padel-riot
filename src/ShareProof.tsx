import { useState } from 'react'
import { Check, ChevronRight, Copy, Download, Image, Lock, Pencil, Share2, X } from 'lucide-react'
import { confirmed, type Game } from '../shared/model'
import { useClub } from './context'
import { tr, locale } from './language'
import { stash, Toggle } from './ui'
import { NightSheet } from './NightSheet'
import { useArt } from './useCardArt'
import { useWidth } from './useWidth'
import { captions, looks, lookName, proof, type Proof, type Look } from './proof-data'
import { drawProof } from './draw-proof'
import './proof.css'

function LookButton({
  d,
  night,
  look,
  selected,
  choose,
}: {
  d: Proof
  night: boolean
  look: Look
  selected: boolean
  choose: () => void
}) {
  const art = useArt(JSON.stringify([locale(), d, look, night]), () =>
    drawProof(d, look, night, false, true),
  )
  return (
    <button type="button" aria-pressed={selected} onClick={choose}>
      <span>{art?.url && <img src={art.url} alt="" width={360} height={360} />}</span>
      {lookName(look)}
    </button>
  )
}
function chooseLook() {
  const pick = stash('proof-look')
  return looks.find((l) => l === pick) ?? 'court'
}
export function MatchCard({
  m,
  anonymous,
  night: initialNight,
}: {
  m: Game
  anonymous: boolean
  night: boolean
}) {
  const { g, now, me, path, go, back } = useClub()
  const wide = useWidth(900)
  const [names, identify] = useState(!anonymous),
    [night, lights] = useState(initialNight),
    [tall, shape] = useState(false),
    [cap, caption] = useState(-1),
    [look, choose] = useState<Look>(chooseLook)
  const [round, retry] = useState(0)
  const [note, say] = useState({ key: '', words: '', manual: false })
  const ready = confirmed(m, now) && m.slots.length === 4
  const root = path.split('/').slice(0, 3).join('/')
  const d = ready ? proof(g, m, me, now, names, captions()[cap]) : undefined
  const key = d ? JSON.stringify([locale(), d, look, night, tall, round]) : ''
  const art = useArt(key, () => drawProof(d!, look, night, tall))
  if (!d)
    return (
      <button className="btn primary" onClick={() => go('match/' + m.id)}>
        {tr('View match')}
      </button>
    )
  const file = art?.file,
    url = art?.url,
    text = d.text
  const share = !!file && !!navigator.share && navigator.canShare?.({ files: [file] })
  const canCopy =
    typeof navigator.clipboard?.write === 'function' && typeof ClipboardItem !== 'undefined'
  const report = (words: string, manual = false) => say({ key, words, manual })
  const save = () => {
    if (!file || !url) return
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    report(tr('Download started.'))
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      report(tr('Copied. Paste it anywhere.'))
    } catch {
      report(tr('Select and copy the text.'), true)
    }
  }
  async function send() {
    if (!file) return
    try {
      await navigator.share({ files: [file] })
      report(tr('Still here if you want it.'))
    } catch (e) {
      report(
        (e as Error).name === 'AbortError'
          ? tr('Still here if you want it.')
          : tr('Save the card and attach it in WhatsApp.'),
      )
    }
  }
  async function image() {
    if (!file) return
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
      report(tr('Copied. Paste it anywhere.'))
    } catch {
      report(tr('Save the card and attach it in WhatsApp.'))
    }
  }
  const preview = (
    <div className={'card-art' + (tall ? ' tall' : '')} aria-busy={!art}>
      {url ? (
        <img src={url} width={1080} height={tall ? 1920 : 1080} alt={d.text} />
      ) : (
        <span role="status">{tr('Making the picture')}</span>
      )}
    </div>
  )
  const settings = (
    <div className="proof-menu">
      <fieldset>
        <legend>{tr('Colours')}</legend>
        <div>
          <button aria-pressed={!night} onClick={() => lights(false)}>
            {tr('Club colours')}
          </button>
          <button aria-pressed={night} onClick={() => lights(true)}>
            {tr('Night')}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>{tr('Shape')}</legend>
        <div>
          <button aria-pressed={!tall} onClick={() => shape(false)}>
            {tr('Square')}
          </button>
          <button aria-pressed={tall} onClick={() => shape(true)}>
            {tr('Tall')}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>{tr('Say something')}</legend>
        <div className="proof-words">
          {[tr('No words'), ...captions()].map((word, i) => (
            <button key={i} aria-pressed={i - 1 === cap} onClick={() => caption(i - 1)}>
              {word}
            </button>
          ))}
        </div>
      </fieldset>
      <Toggle
        on={names}
        onChange={(on) => {
          identify(on)
          if (!on) caption(-1)
        }}
      >
        {tr('Names and faces')}
      </Toggle>
    </div>
  )
  const privacy = (
    <section className="proof-privacy">
      <p>
        <Check />
        {names
          ? tr('In the picture: first names, faces, the score, the date.')
          : tr('In the picture: the score and the date. No names or faces.')}
      </p>
      <p>
        <Lock />
        {tr('Not in it: where you play, the chat, or any link to your squad.')}
      </p>
    </section>
  )
  const style = path.endsWith('/style')
  const dismiss = () => go(root)
  const copyText = (
    <button className={'btn ' + (art?.failed ? 'primary' : 'soft')} onClick={copy}>
      <Copy />
      {tr('Copy it as text')}
    </button>
  )
  const saveImage = (
    <button className={'btn ' + (share && !wide ? 'soft' : 'primary')} disabled={!file} onClick={save}>
      <Download />
      {art ? tr('Save the picture') : tr('Making the picture')}
    </button>
  )
  const shareImage = share && (
    <button className={'btn ' + (wide ? 'soft' : 'primary')} onClick={send}>
      <Share2 />
      {tr('Send it')}
    </button>
  )
  return (
    <section
      className="result-share"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented && !style) back()
      }}
    >
      <header>
        <button type="button" onClick={style ? dismiss : back} aria-label={tr('Close')}>
          <X />
        </button>
        <h1>
          {d.kind === 'won'
            ? tr('Send the proof')
            : d.kind === 'lost'
              ? tr('Own up to it')
              : tr('Send it anyway')}
        </h1>
      </header>
      <div className="proof-layout">
        <div className="proof-stage">
          {art?.failed ? (
            <div className="proof-error">
              <Image />
              <h2>{tr('The picture didn’t come out.')}</h2>
              <p>{tr('The words still work, and they’re quicker to read:')}</p>
              <p className="proof-text">{text}</p>
              <button className="plain" onClick={() => retry((i) => i + 1)}>
                {tr('Try the picture again')}
              </button>
            </div>
          ) : (
            preview
          )}
        </div>
        {!art?.failed && (
          <div className="proof-rail" role="group" aria-label={tr('Card style')}>
            {looks.map((l) => (
              <LookButton
                key={l}
                night={night}
                look={l}
                selected={l === look}
                d={d}
                choose={() => {
                  choose(l)
                  stash('proof-look', l)
                }}
              />
            ))}
          </div>
        )}
        <div className="proof-tools">
          {wide ? (
            <>
              {settings}
              {privacy}
            </>
          ) : (
            <>
              <button className="proof-adjust" onClick={() => go(root + '/style')}>
                <Pencil />
                <span>
                  {tr('Make it yours')}
                  <small>
                    {[
                      night ? tr('Night') : tr('Club colours'),
                      tall ? tr('tall') : tr('square'),
                      names ? tr('names on') : tr('names off'),
                    ].join(', ')}
                  </small>
                </span>
                <ChevronRight />
              </button>
              {style && (
                <NightSheet
                  kind="proof-options"
                  title={tr('Make it yours')}
                  close={dismiss}
                  foot={
                    <button className="btn primary" onClick={dismiss}>
                      {tr('Done')}
                    </button>
                  }
                >
                  {!art?.failed && preview}
                  {settings}
                </NightSheet>
              )}
              {privacy}
            </>
          )}
        </div>
      </div>
      <div className="proof-output">
        {!art?.failed && canCopy && (
          <button className="btn soft" disabled={!file} onClick={image}>
            <Image />
            {tr('Copy image')}
          </button>
        )}
        {!art?.failed && (wide ? shareImage : share && saveImage)}
        {!art?.failed && copyText}
        {key === note.key && note.manual && <p className="proof-text">{text}</p>}
        <div className="proof-foot">
          {key === note.key && (
            <div role="status" className="proof-note">
              {note.words}
            </div>
          )}
          {art?.failed ? copyText : wide || !share ? saveImage : shareImage}
        </div>
      </div>
    </section>
  )
}
