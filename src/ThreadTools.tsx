import { useState, type ReactNode } from 'react'
import {
  Reply,
  SmilePlus,
  MessageSquareQuote,
  Smile,
  X,
  Plus,
  Copy,
  Flag,
  Trash2,
  Keyboard,
  Bell,
  BellOff,
} from 'lucide-react'
import { callOptions, personalPhrases } from '../shared/identity.js'
import { isEmoji } from '../shared/play.js'
import { type Game, type ChatPost, type Group, name, names, player } from './display'
import { useClub } from './context'
import { tr } from './language'
import { Avatar, Stack, Toggle } from './ui'
import { PlayerLink } from './PlayerLink'
import { NightSheet } from './NightSheet'
import './reaction.css'

const quick = ['🔥', '👏', '😂', '🏆', '💀']
const more =
  '🤣 😅 😍 😎 😭 🫡 😬 🙃 🥹 😳 😴 🫠 🥶 🤔 🙈 🥳 💪 🤝 🙌 👀 👍 👎 🤫 🫶 🦾 💨 🎾 🥎 💥 🚀 🥇 🎉 🧱 🐐 🍩 🩹 🥨 👑 🥲 ❤️ 💙 💜 💚 🧡'.split(
    ' ',
  )

export const messageText = (g: Group, post: ChatPost) =>
  g.id === 'sample' && ['one', 'two', 'three'].includes(post.id) ? tr(post.text) : post.text

function favourites(g: Group, me: string) {
  const p = player(g, me)
  return [...new Set([...(p ? personalPhrases(p) : []), ...callOptions(g, p)])]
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

export function ChatAlerts({ menu = false }: { menu?: boolean } = {}) {
  const { g, me, go, busy, move, status } = useClub()
  const on = !player(g, me)?.muteChat
  const [show, set] = useState(false)
  const Icon = on ? Bell : BellOff
  return (
    <>
      <button
        type="button"
        className={menu ? 'alert-chat' : 'icon-btn alert-chat'}
        aria-label={tr('Chat alerts')}
        aria-haspopup="dialog"
        onClick={() => set(true)}
      >
        <Icon />
        {menu && tr('Chat alerts')}
      </button>
      {show && (
        <NightSheet title={tr('Chat alerts')} close={() => set(false)}>
          <div className="react-options">
            <Toggle
              on={on}
              disabled={busy || status === 'offline'}
              onChange={(next) => void move({ type: 'muteChat', muted: !next })}
            >
              <Icon aria-hidden />
              <span>
                {tr('Chat in your inbox')}
                <small>{on ? tr('New messages show up there') : tr('Muted for {0}', g.name)}</small>
              </span>
            </Toggle>
          </div>
          <p>
            {tr(
              'Chat never buzzes your phone, muted or not. This only decides whether it shows in your inbox.',
            )}
          </p>
          <button className="plain" onClick={() => go('alerts')}>
            {tr('All your alerts')}
          </button>
        </NightSheet>
      )}
    </>
  )
}

export function confirmRemoval(decide: import('./Decision').Decide, own: boolean, subject: string) {
  const heading = own ? tr('Remove your message?') : tr('Remove {0}’s message?', subject)
  return decide(
    tr('Remove it'),
    heading +
      ' ' +
      tr('It goes for everyone, and can’t come back. Replies stay, without the bit they’re quoting.'),
    true,
    tr('Keep it'),
    'compact',
  )
}

type View = 'actions' | 'who' | 'emoji'
export type Choice = { view: View; anchor?: HTMLElement }

// Reactions identify the people who pressed them. A phrase can outlive a
// saved favourite so it must stay readable and removable, even after edits.
export function Reactions({
  m,
  post,
  reply,
  initial,
  close,
}: {
  m: Game
  post?: ChatPost
  reply?: () => void
  initial: Choice
  close: () => void
}) {
  const { g, me, admin, busy, move, go, toast, decide, status } = useClub()
  const [view, show] = useState<View>(initial.view)
  const [manual, setManual] = useState(false)
  const [failure, fail] = useState(false)
  const votes = post ? (post.reactions ?? {}) : m.reactions
  const own = post?.by === me
  const subject = post && name(g, post.by)
  const disabled = busy || status === 'offline'
  const paused = !!player(g, me)?.limited
  const title =
    view === 'who'
      ? post
        ? tr('Who reacted')
        : tr('Who said what')
      : view === 'emoji'
        ? tr('Any emoji')
        : !post
          ? tr('React to the match')
          : own
            ? tr('Your message')
            : post.excuse
              ? tr('{0}’s excuse', subject!)
              : tr('{0}’s message', subject!)
  const react = async (value: string) => {
    if (
      disabled ||
      (paused && votes[me] !== value) ||
      !value ||
      (!isEmoji(value) && !callOptions(g, player(g, me)).includes(value) && votes[me] !== value)
    )
      return
    const emoji = votes[me] === value ? '' : value
    const ok = await move({ type: 'react', game: m.id, ...(post && { message: post.id }), emoji })
    if (ok) close()
    else fail(true)
  }
  const copy = async () => {
    if (!post) return
    try {
      await navigator.clipboard.writeText(messageText(g, post))
      toast(tr('Copied'))
      close()
    } catch {
      setManual(true)
    }
  }
  const erase = async () => {
    if (!post) return
    if (!(await confirmRemoval(decide, own, subject!))) return
    if (await move({ type: 'erase', game: m.id, message: post.id })) close()
    else fail(true)
  }
  const pick = (value: string, content?: ReactNode) => (
    <button
      key={value}
      type="button"
      aria-pressed={votes[me] === value}
      className={isEmoji(value) ? undefined : 'call-reaction'}
      disabled={disabled || (paused && votes[me] !== value)}
      aria-label={value}
      onClick={() => void react(value)}
    >
      {content}
      {value}
    </button>
  )
  const current = votes[me]
  const phrases = favourites(g, me)
  const extras = current && !quick.includes(current) && !phrases.includes(current) ? [current] : []
  const text = post && messageText(g, post)
  const back =
    view === 'emoji'
      ? () => show('actions')
      : view === initial.view
        ? undefined
        : () => show(initial.view)
  return (
    <NightSheet
      key={view}
      title={title}
      kind="react-sheet"
      beside={initial.anchor}
      close={close}
      back={back}
      foot={
        view === 'who' && (!post || initial.view === 'who') ? (
          <button className="btn soft" onClick={() => show('actions')}>
            {current ? tr('Change yours') : tr('Add yours')}
          </button>
        ) : null
      }
    >
      {post && (
        <div className="react-quote">
          <PlayerLink id={post.by} faceOnly size={40} />
          <div>
            <PlayerLink id={post.by} />
            <p dir="auto">{text}</p>
          </div>
        </div>
      )}
      {view === 'who' ? (
        <div className="react-options who-reacted">
          {Object.entries(votes).map(([id, emoji]) => (
            <div className="react-owner" key={id}>
              <PlayerLink id={id} size={40} />
              <b dir="auto">{emoji}</b>
            </div>
          ))}
          {!Object.keys(votes).length && <p>{tr('No reactions yet.')}</p>}
        </div>
      ) : view === 'emoji' ? (
        <>
          <div className="more-icons">{more.map((value) => pick(value))}</div>
          <div className="keyboard-emoji">
            <Keyboard aria-hidden />
            {tr('From your keyboard')}
            <EmojiKey send={(value) => void react(value)} disabled={disabled || paused} />
          </div>
        </>
      ) : (
        <>
          <div className="quick-icons" role="group" aria-label={tr('Quick reactions')}>
            {quick.map((value) => pick(value))}
            <button type="button" aria-label={tr('Any emoji')} onClick={() => show('emoji')}>
              <Plus />
            </button>
          </div>
          {(phrases.length > 0 || !!extras.length) && (
            <div className="call-picks">
              {[...extras, ...phrases].map((value) => {
                const holder = g.players.find(
                  (p) => !p.retired && !p.limited && personalPhrases(p).includes(value),
                )
                return pick(value, holder && <Avatar p={holder} size={24} decorative />)
              })}
            </div>
          )}
          {!post ? (
            <p className="react-note">
              {tr('One each. Picking another swaps it, pressing it again takes it off.')}
            </p>
          ) : (
            <div className="react-options">
              {reply && (
                <button type="button" onClick={reply}>
                  <Reply />
                  {tr('Reply')}
                </button>
              )}
              <button type="button" onClick={() => void copy()}>
                <Copy />
                {tr('Copy')}
              </button>
              {manual && (
                <textarea
                  aria-label={tr('Copy')}
                  readOnly
                  value={text}
                  autoFocus
                  onFocus={(e) => e.currentTarget.select()}
                />
              )}
              {!!Object.keys(votes).length && (
                <button type="button" onClick={() => show('who')}>
                  <Smile />
                  {tr('Who reacted')}
                </button>
              )}
              {!own && !admin ? (
                <button type="button" onClick={() => go('chat/' + m.id + '/report/' + post.id)}>
                  <Flag />
                  <span>
                    {tr('Report it')}
                    <small>
                      {post.by === g.owner
                        ? tr('Contact your host to report the organiser.')
                        : tr('Privately, to {0}', name(g, g.owner))}
                    </small>
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="erase-line"
                  disabled={busy || status === 'offline'}
                  onClick={() => void erase()}
                >
                  <Trash2 />
                  <span>
                    {own ? tr('Remove it') : tr('Remove it for everyone')}
                    {!own && <small>{tr('Because you’re the organiser')}</small>}
                  </span>
                </button>
              )}
            </div>
          )}
        </>
      )}
      {paused && <p role="status">{tr('Posting is paused for this profile.')}</p>}
      {status === 'offline' ? (
        <p role="status">{tr('Offline')}</p>
      ) : (
        failure && <p role="alert">{tr('Try again')}</p>
      )}
    </NightSheet>
  )
}

function EmojiKey({ send, disabled }: { send: (value: string) => void; disabled: boolean }) {
  const [value, set] = useState('')
  const [composing, compose] = useState(false)
  const valid = !!value.trim() && isEmoji(value.trim())
  return (
    <span>
      <input
        value={value}
        aria-label={tr('Custom reaction')}
        autoComplete="off"
        placeholder="+"
        maxLength={24}
        onChange={(e) => set(e.target.value)}
        onCompositionStart={() => compose(true)}
        onCompositionEnd={() => compose(false)}
        aria-invalid={!!value && !composing && !valid}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && valid && !composing && !disabled) send(value.trim())
        }}
      />
      <button
        className="btn soft"
        disabled={disabled || composing || !valid}
        onClick={() => send(value.trim())}
      >
        {tr('React')}
      </button>
      {!!value && !valid && !composing && <small role="alert">{tr('Choose one emoji.')}</small>}
    </span>
  )
}

export function ReactionList({
  votes,
  open,
  chat = false,
}: {
  votes: Record<string, string>
  open: (choice: Choice) => void
  chat?: boolean
}) {
  const { g, me } = useClub()
  return (
    <>
      {[...new Set(Object.values(votes))].map((value) => {
        const ids = Object.keys(votes).filter((key) => votes[key] === value)
        return (
          <button
            key={value}
            type="button"
            className={
              chat ? 'message-vote' : isEmoji(value) ? 'match-vote' : 'match-vote call-reaction'
            }
            aria-pressed={votes[me] === value}
            aria-haspopup="dialog"
            aria-label={
              value +
              (ids.length > 4 ? ' ' + ids.length : '') +
              ' · ' +
              names(g, ids, ', ') +
              ' · ' +
              (chat ? tr('Who reacted') : tr('Who said what'))
            }
            onClick={(event) => open({ view: 'who', anchor: chat ? event.currentTarget : undefined })}
          >
            {value}
            <Stack g={g} list={ids.slice(0, 4)} size={22} />
            {ids.length > 4 && <small>{ids.length}</small>}
          </button>
        )
      })}
    </>
  )
}

export function ReactionBar({ m, compact = false }: { m: Game; compact?: boolean }) {
  const [choice, open] = useState<Choice>()
  const empty = !Object.keys(m.reactions).length
  const label = (empty ? tr('React') + ' · ' : '') + tr('Match reactions')
  return (
    <section
      className="night-panel reaction-strip"
      data-compact={compact || undefined}
      aria-label={label}
    >
      <div className="button-row reacts">
        <ReactionList votes={m.reactions} open={open} />
        <button
          type="button"
          className="react-trigger"
          aria-haspopup="dialog"
          aria-expanded={!!choice}
          aria-label={label}
          onClick={() => open({ view: 'actions' })}
        >
          <SmilePlus size={20} />
          {empty && !compact && tr('React')}
        </button>
      </div>
      {choice && <Reactions m={m} initial={choice} close={() => open(undefined)} />}
    </section>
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
