import { useState, useRef, useEffect } from 'react'
import { Reply, SmilePlus, X, MessageSquareQuote } from 'lucide-react'
import { callOptions, personalPhrases } from '../shared/identity.js'
import { isEmoji } from '../shared/play.js'
import { type Game, type ChatPost, type Group, names, player } from './display'
import { useClub } from './context'
import { tr } from './language'
import { Stack } from './ui'
import { PlayerLink } from './PlayerLink'

const quick = ['😂', '🔥', '👏', '👍', '❤️', '🫡']
export const messageText = (g: Group, post: ChatPost) =>
  g.id === 'sample' && ['one', 'two', 'three'].includes(post.id) ? tr(post.text) : post.text

function favourites(g: Group, me: string) {
  const p = player(g, me)
  return [...new Set([...(p ? personalPhrases(p) : []), ...callOptions(g)])]
}

export function Quote({ m, id, close }: { m: Game; id: string; close?: () => void }) {
  const { g } = useClub()
  const post = m.messages?.find((v) => v.id === id)
  const jump = () => {
    const el = document.getElementById('post-' + id)
    if (!el) return
    el.scrollIntoView({ block: 'center', inline: 'nearest' })
    el.focus({ preventScroll: true })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ background: 'var(--tint)' }, { background: 'transparent' }], { duration: 1100 })
  }
  return (
    <div className={'thread-quote' + (close ? ' replying' : '')}>
      <Reply size={16} aria-hidden="true" />
      {post ? (
        <div>
          <PlayerLink id={post.by} />
          <button type="button" onClick={jump} className="quoted-text">
            {messageText(g, post)}
          </button>
        </div>
      ) : (
        <span>{tr('Message unavailable.')}</span>
      )}
      {close && (
        <button className="quote-close" type="button" onClick={close} aria-label={tr('Cancel')}>
          <X size={17} />
        </button>
      )}
    </div>
  )
}

export function MessageTools({
  m,
  post,
  reply,
  open,
  toggle,
}: {
  m: Game
  post: ChatPost
  reply: () => void
  open: boolean
  toggle: (closeOnly?: boolean) => void
}) {
  const { g, me, busy, move } = useClub()
  const [own, set] = useState('')
  const tray = useRef<HTMLDivElement>(null)
  const votes = post.reactions ?? {}
  const counts = [...new Set(Object.values(votes))]
  const choices = open || counts.length ? favourites(g, me) : []
  const select = async (emoji: string) => {
    if (busy) return
    if (
      await move({
        type: 'react',
        game: m.id,
        message: post.id,
        emoji: votes[me] === emoji ? '' : emoji,
      })
    ) {
      set('')
      if (open) toggle(true)
    }
  }
  useEffect(() => {
    if (open) tray.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [open])
  return (
    <>
      <div className="post-tools">
        {counts.map((o) => {
          const voters = Object.keys(votes).filter((id) => votes[id] === o)
          return (
            <button
              type="button"
              key={o}
              className="message-vote"
              title={names(g, voters, ', ')}
              aria-pressed={votes[me] === o}
              disabled={busy || (!isEmoji(o) && !choices.includes(o) && votes[me] !== o)}
              onClick={() => void select(o)}
            >
              {o}
              <Stack g={g} list={voters} size={20} limit={4} />
              {voters.length > 4 && <small>{voters.length}</small>}
            </button>
          )
        })}
        <button
          type="button"
          aria-label={tr('React to message')}
          title={tr('React to message')}
          aria-expanded={open}
          onClick={() => toggle()}
        >
          <SmilePlus size={17} />
        </button>
        <button type="button" aria-label={tr('Reply')} title={tr('Reply')} onClick={reply}>
          <Reply size={17} />
        </button>
      </div>
      {open && (
        <div
          className="post-palette"
          ref={tray}
          onKeyDown={(e) => {
            if (e.key === 'Escape') toggle()
          }}
        >
          <div className="quick-icons">
            {quick.map((o) => (
              <button
                type="button"
                key={o}
                disabled={busy}
                aria-pressed={votes[me] === o}
                onClick={() => void select(o)}
              >
                {o}
              </button>
            ))}
          </div>
          {choices.length > 0 && (
            <div className="quick-calls">
              {choices.map((o) => (
                <button
                  key={o}
                  aria-pressed={votes[me] === o}
                  disabled={busy}
                  onClick={() => void select(o)}
                >
                  {o}
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (own.trim() && isEmoji(own.trim())) void select(own.trim())
            }}
          >
            <input
              value={own}
              aria-label={tr('Custom reaction')}
              placeholder={tr('Any emoji')}
              autoComplete="off"
              maxLength={24}
              onChange={(e) => set(e.target.value)}
            />
            <button
              type="submit"
              className="btn soft compact"
              disabled={busy || !own.trim() || !isEmoji(own.trim())}
            >
              {tr('React')}
            </button>
          </form>
        </div>
      )}
    </>
  )
}

export function QuickCalls({ choose, room }: { choose: (s: string) => void; room: number }) {
  const { g, me } = useClub()
  const [open, toggle] = useState(false)
  const options = favourites(g, me)
  if (!options.length) return null
  return (
    <>
      {open && (
        <div className="quick-calls">
          {options.map((s) => (
            <button
              type="button"
              key={s}
              disabled={s.length > room}
              onClick={() => {
                choose(s)
                toggle(false)
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        title={tr('Catchphrases')}
        className="compose-tools"
        aria-expanded={open}
        aria-label={tr('Catchphrases')}
        onClick={() => toggle(!open)}
      >
        {open ? <X size={18} /> : <MessageSquareQuote size={19} />}
      </button>
    </>
  )
}
