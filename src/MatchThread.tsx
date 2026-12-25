import { locale } from './language'
import { player } from './display'
import { readMessage, saveMessage, threadKey } from './chatDraft'
import './night-chat.css'
import { MessageTools, Quote, QuickCalls, messageText } from './ThreadTools'
import { PlayerLink } from './PlayerLink'
import { tr } from './language'
import { useEffect, useState, useRef } from 'react'
import { Send, Trash2 } from 'lucide-react'
import { available, clockLabel, names, pretty, type Game, localTime } from './display.js'
import { PostFlag } from './Safety'
import { useClub } from './context'
import { Stack } from './ui.js'
import { matchDate } from './MatchAudit'

function Post({
  m,
  post,
  reply,
  open,
  toggle,
}: {
  m: Game
  post: NonNullable<Game['messages']>[number]
  reply: () => void
  open: boolean
  toggle: (closeOnly?: boolean) => void
}) {
  const { decide, me, admin, g, move } = useClub()
  const start = useRef<[number, number] | null>(null)
  const readers = Object.keys(m.seen || {}).filter((id) => id !== me && m.seen![id] === post.id)
  return (
    <article
      tabIndex={-1}
      id={'post-' + post.id}
      className={'post ' + (post.by === me ? 'my-post ' : '') + (open ? 'actions-visible' : '')}
    >
      <PlayerLink className="chat-avatar" id={post.by} size={35} faceOnly />
      <div>
        <div className="chat-author">
          <b>
            <PlayerLink id={post.by} />
          </b>
          <small title={matchDate(post.at, m.timeZone)}>{clockLabel(post.at, m.timeZone)}</small>
          <PostFlag by={post.by} id={post.id} m={m} />
          {(admin || post.by === me) && (
            <button
              aria-label={tr('Remove message')}
              className="chat-erase"
              onClick={async () => {
                if (await decide(tr('Remove message'), tr('Remove this message for the squad?'), true))
                  void move({ type: 'erase', game: m.id, message: post.id })
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
        <div
          className="bubble"
          onTouchStart={(e) => {
            const t = e.touches[0]
            start.current = [t.clientX, t.clientY]
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0],
              p = start.current
            start.current = null
            if (p && t.clientX - p[0] > 60 && Math.abs(t.clientY - p[1]) < 36) reply()
          }}
        >
          {post.replyTo !== undefined && <Quote m={m} id={post.replyTo} />}
          {post.excuse && <small className="excuse-label">{tr('Excuse of the night')}</small>}
          <button type="button" className="post-content" onClick={() => toggle()} aria-expanded={open}>
            {messageText(g, post)}
          </button>
        </div>
        <MessageTools post={post} m={m} open={open} toggle={toggle} reply={reply} />
      </div>
      {!!readers.length && (
        <span className="read-by" title={tr('Seen by {0}', names(g, readers, ', '))}>
          <Stack profiles g={g} size={24} list={readers} />
        </span>
      )}
    </article>
  )
}
// Give assistive technology only the new lines. The visible history also
// changes on receipts, reactions and quote updates, none of which are speech.
function Arrivals({ m }: { m: Game }) {
  const { g, me } = useClub()
  const previous = useRef<Set<string> | undefined>(undefined)
  const [ids, announce] = useState<string[]>([])
  const posts = m.messages
  useEffect(() => {
    // The match summary can arrive before its chat history.
    if (!posts && m.messageCount) return
    const before = previous.current
    const list = posts || []
    previous.current = new Set(list.map((post) => post.id))
    if (!before || document.hidden) return
    const added = list.filter((post) => post.by !== me && !before.has(post.id))
    if (added.length) announce(added.map((post) => post.id))
  }, [posts, m.messageCount, me])
  useEffect(() => {
    if (!ids.length) return
    const timer = setTimeout(() => announce([]), 15000)
    return () => clearTimeout(timer)
  }, [ids])
  return (
    <div
      role="log"
      className="sr"
      aria-label={tr('Match chat')}
      aria-live="polite"
      aria-relevant="additions"
      aria-atomic="false"
    >
      {posts
        ?.filter((post) => ids.includes(post.id))
        .map((post) => (
          <div key={post.id}>
            {names(g, [post.by])} · {messageText(g, post)}
          </div>
        ))}
    </div>
  )
}

export function Thread({ m, review, inline = false }: { m: Game; review?: string; inline?: boolean }) {
  const { me, g, move, busy, go, status, board, demo } = useClub()
  const scope = threadKey(g.id, me, m.id)
  const [cached] = useState(() => readMessage(scope))
  const [text, set] = useState(cached.text)
  const [reply, setReply] = useState<string | undefined>(cached.reply)
  const [failed, failedSend] = useState(false)
  const [unread, mark] = useState(false)
  const [stored, persist] = useState(true)
  const paused = player(g, me)?.limited
  const offline = status === 'offline'
  const first = useRef(true)
  useEffect(() => {
    persist(saveMessage(scope, text, reply))
  }, [scope, text, reply])
  const [palette, setPalette] = useState<string>()
  const composer = useRef<HTMLInputElement>(null)
  const list = m.messages || [],
    last = list.at(-1)
  const listEl = useRef<HTMLDivElement>(null),
    scrollDown = useRef(true)
  useEffect(() => {
    const box = listEl.current
    if (!box || !last) return
    const target = review && box.querySelector('.reported')
    if (target) target.scrollIntoView({ block: 'center' })
    else if (first.current) {
      const seen = list.findIndex((p) => p.id === m.seen?.[me])
      const unread = list[seen + 1]
      const row = unread && box.querySelectorAll<HTMLElement>('.post')[seen + 1]
      if (row && last.by !== me)
        box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - 18
      else box.scrollTop = box.scrollHeight
      first.current = false
    } else if (scrollDown.current || last.by === me) box.scrollTop = box.scrollHeight
    else mark(true)
  }, [last?.id, review])
  useEffect(() => {
    const box = listEl.current
    if (!box || !last || m.seen?.[me] === last.id || offline) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const check = () => {
      clearTimeout(timer)
      const end = box.lastElementChild?.getBoundingClientRect()
      if (
        !document.hidden &&
        !document.querySelector('dialog[open]') &&
        box.getClientRects().length > 0 &&
        !busy &&
        end &&
        end.bottom <= Math.min(box.getBoundingClientRect().bottom, window.innerHeight) + 2 &&
        end.bottom > 0
      )
        timer = setTimeout(() => {
          void move({ type: 'seen', game: m.id, message: last.id })
        }, 550)
    }
    const watcher = new IntersectionObserver(check, { threshold: [0, 1] })
    if (box.lastElementChild) watcher.observe(box.lastElementChild)
    check()
    box.addEventListener('scroll', check)
    window.addEventListener('scroll', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      watcher.disconnect()
      box.removeEventListener('scroll', check)
      window.removeEventListener('scroll', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [last?.id, me, busy, m.seen?.[me], offline])
  if (!demo && board.detail !== m.id)
    return <p role="status">{offline ? tr('Reconnecting to the squad…') : tr('Opening match…')}</p>
  const thread = (
    <section
      className={'card thread room-thread' + (inline ? ' compact-room' : '')}
      aria-label={tr('Match chat')}
    >
      {inline && (
        <div className="room-title">
          <button onClick={() => go('chat/' + m.id)}>
            <b>
              {tr(
                '{0}’s chat',
                new Intl.DateTimeFormat(locale(), { weekday: 'long', timeZone: m.timeZone }).format(
                  m.starts,
                ),
              )}
            </b>
          </button>
          <Stack
            g={g}
            list={m.slots.length ? m.slots.filter(Boolean) : available(g, m)}
            size={26}
            limit={5}
          />
        </div>
      )}
      <Arrivals m={m} />
      <div
        className="convo"
        ref={listEl}
        onScroll={(e) => {
          const el = e.currentTarget
          scrollDown.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 50
          if (scrollDown.current) mark(false)
        }}
      >
        {!list.length && <p>{tr('Who’s bringing the balls?')}</p>}
        {review && !list.some((p) => p.id === review) && (
          <p>{tr('This message is no longer available.')}</p>
        )}
        {list.map((post, i) => (
          <div key={post.id} className={post.id === review ? 'reported' : ''}>
            {(!i ||
              localTime(post.at, m.timeZone).day !== localTime(list[i - 1].at, m.timeZone).day) && (
              <div className="chat-day">{pretty(localTime(post.at, m.timeZone).day)}</div>
            )}
            <Post
              post={post}
              m={m}
              open={palette === post.id}
              toggle={(closeOnly) =>
                setPalette((current) =>
                  current === post.id ? undefined : closeOnly ? current : post.id,
                )
              }
              reply={() => {
                setPalette(undefined)
                setReply(post.id)
                composer.current?.focus()
              }}
            />
          </div>
        ))}
      </div>
      <div className="room-toolbar">
        {unread && (
          <button
            className="room-jump"
            onClick={() => {
              const box = listEl.current
              if (box) box.scrollTop = box.scrollHeight
              mark(false)
            }}
          >
            {tr('New messages')}
          </button>
        )}
        {paused ? (
          <p role="status">{tr('Posting is paused for this profile.')}</p>
        ) : (
          <>
            {(failed || offline || !stored || text.length >= 280) && (
              <small role="status">
                {!stored ? tr('Storage unavailable') : failed && tr('Your message is still here.')}{' '}
                {offline && tr('Offline')} {text.length}/300
              </small>
            )}
            <form
              className="compose"
              onSubmit={async (e) => {
                e.preventDefault()
                if (
                  !busy &&
                  !offline &&
                  text.trim() &&
                  (await move({
                    type: 'post',
                    game: m.id,
                    text: text.trim(),
                    ...(reply ? { replyTo: reply } : {}),
                  }))
                ) {
                  failedSend(false)
                  if (readMessage(scope).text === text) saveMessage(scope, '')
                  set((v) => (v === text ? '' : v))
                  setReply((v) => (v === reply ? undefined : v))
                } else failedSend(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setReply(undefined)
              }}
            >
              {reply && <Quote m={m} id={reply} close={() => setReply(undefined)} />}
              <QuickCalls
                room={300 - (text.trimEnd().length ? text.trimEnd().length + 1 : 0)}
                choose={(s) => {
                  set((v) => [v.trimEnd(), s].filter(Boolean).join(' '))
                  composer.current?.focus()
                }}
              />
              <input
                ref={composer}
                autoComplete="off"
                aria-label={tr('Message')}
                placeholder={tr('Say something')}
                maxLength={300}
                value={text}
                onChange={(e) => set(e.target.value)}
              />
              <button
                className="icon-btn"
                aria-label={tr('Send message')}
                disabled={
                  busy || offline || !text.trim() || (!!reply && !list.some((p) => p.id === reply))
                }
              >
                <Send />
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  )
  return thread
}
