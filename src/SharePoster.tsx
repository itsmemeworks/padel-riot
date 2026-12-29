import { useEffect, useRef, useState } from 'react'
import { Copy, Download, Share2, Image, X } from 'lucide-react'
import { Toggle } from './ui'
import { tr, locale } from './language'
import { useArt } from './useCardArt'
import { useTransfer } from './useTransfer'
import { canCopyImage, canOffer, copyImage, offer, saveImage as savePNG } from './pictureTransfer'
import { useClub } from './context'
import './proof.css'
import './poster.css'

export type CardSubject = { text: string }
type Options = { night: boolean; tall: boolean }
export function SharePoster<T extends CardSubject>({
  title,
  square,
  tall: vertical,
  privacy,
  prepare,
  paint,
  initial = true,
  fixedStyle = false,
  close,
}: {
  title: string
  square?: string
  tall?: string
  privacy: string
  prepare: (personal: boolean, vertical: boolean) => T
  paint: (d: T, menu: Options) => Promise<File>
  initial?: boolean
  fixedStyle?: boolean
  close?: () => void
}) {
  const { back } = useClub()
  const [personal, set] = useState(initial),
    [night, lights] = useState(false),
    [tall, shape] = useState(false)
  const [tries, retry] = useState(0)
  const d = prepare(personal, tall),
    key = JSON.stringify([locale(), d, night, tall, tries])
  const art = useArt(key, () => paint(d, { night, tall }))
  const { note, begin } = useTransfer(key)
  const file = art?.file,
    url = art?.url
  const canShare = canOffer(file)
  function save() {
    if (!url || !file) return
    const report = begin()
    report(
      savePNG(url, file.name)
        ? tr('Download started.')
        : tr('The picture didn’t save. Try again, or copy the words.'),
    )
  }
  async function send() {
    if (!file) return
    const report = begin()
    report(
      (await offer(file)) === 'returned'
        ? tr('Still here if you want it.')
        : tr('Save the card and attach it in WhatsApp.'),
    )
  }
  async function picture() {
    if (!file) return
    const report = begin()
    try {
      await copyImage(file)
      report(tr('Copied. Paste it anywhere.'))
    } catch {
      report(tr('Save the card and attach it in WhatsApp.'))
    }
  }
  async function copy() {
    const report = begin()
    try {
      await navigator.clipboard.writeText(d.text)
      report(tr('Copied. Paste it anywhere.'))
    } catch {
      report(tr('Select and copy the text.'), true)
    }
  }
  const leave = close ?? back
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    box.current?.focus({ preventScroll: true })
  }, [])
  return (
    <section
      className="result-share poster-export"
      tabIndex={-1}
      ref={box}
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.preventDefault()
          leave()
        }
      }}
    >
      <header>
        <button type="button" onClick={leave} aria-label={tr('Close')}>
          <X aria-hidden />
        </button>
        <h1>{title}</h1>
      </header>
      <div className="poster-layout">
        <div className="poster-art">
          {art?.failed ? (
            <div className="proof-error">
              <p role="alert">{tr('Image unavailable. You can still copy the text.')}</p>
              <button type="button" className="btn soft" onClick={() => retry((n) => n + 1)}>
                {tr('Try the picture again')}
              </button>
            </div>
          ) : (
            <div className="league-card" data-tall={tall || undefined} aria-busy={!art}>
              {url ? (
                <img alt={d.text} src={url} width={1080} height={tall ? 1920 : 1080} />
              ) : (
                <span role="status">{tr('Making the picture')}</span>
              )}
            </div>
          )}
        </div>
        <div className="night-panel poster-tools">
          <div className="proof-menu">
            {!fixedStyle && (
              <>
                <fieldset>
                  <legend>{tr('Colours')}</legend>
                  <div>
                    <button type="button" aria-pressed={!night} onClick={() => lights(false)}>
                      {tr('Club colours')}
                    </button>
                    <button type="button" aria-pressed={night} onClick={() => lights(true)}>
                      {tr('Night')}
                    </button>
                  </div>
                </fieldset>
                <fieldset>
                  <legend>{tr('Shape')}</legend>
                  <div>
                    <button type="button" aria-pressed={!tall} onClick={() => shape(false)}>
                      {square ?? tr('Square')}
                    </button>
                    <button type="button" aria-pressed={tall} onClick={() => shape(true)}>
                      {vertical ?? tr('Tall')}
                    </button>
                  </div>
                </fieldset>
              </>
            )}
            <Toggle on={personal} onChange={set}>
              {tr('Names and faces')}
            </Toggle>
            <small>{personal ? tr('First names and photos') : tr('Numbers only')}</small>
          </div>
          <small>{privacy}</small>
        </div>
        <footer className="poster-output">
          {canShare && (
            <button type="button" className="btn primary" onClick={send}>
              <Share2 aria-hidden />
              {tr('Send it')}
            </button>
          )}
          {!art?.failed && (
            <button
              type="button"
              className={'btn ' + (canShare ? 'soft' : 'primary')}
              disabled={!url}
              onClick={save}
            >
              <Download aria-hidden />
              {tr('Save the picture')}
            </button>
          )}
          {!canShare && file && canCopyImage() && (
            <button type="button" className="btn soft" onClick={picture}>
              <Image aria-hidden />
              {tr('Copy image')}
            </button>
          )}
          <button type="button" className={'btn ' + (art?.failed ? 'primary' : 'soft')} onClick={copy}>
            <Copy aria-hidden />
            {tr('Copy it as text')}
          </button>
          {note && <p role="status">{note.words}</p>}
          {note?.manual && (
            <textarea
              readOnly
              aria-label={tr('Copy it as text')}
              value={d.text}
              onFocus={(e) => e.target.select()}
            />
          )}
        </footer>
      </div>
    </section>
  )
}
