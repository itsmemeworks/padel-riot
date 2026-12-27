import { unopened } from './matchReveal'
import { locale } from './language'
import { MatchExcuse } from './Excuses'
import { player, name } from './display'
import { readMessage, saveMessage, threadKey } from './chatDraft'
import './night-chat.css'
import {
  Reactions,
  type Choice,
  ReactionList,
  ChatAlerts,
  Quote,
  QuickCalls,
  messageText,
} from './ThreadTools'
import { PlayerLink } from './PlayerLink'
import { tr } from './language'
import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import { Send } from 'lucide-react'
import { available, clockLabel, names, pretty, type Game, localTime } from './display.js'
import { useClub } from './context'
import { Stack } from './ui.js'
import { matchDate } from './MatchAudit'

function Post({
  m,
  post,
  reply,
}: {
  m: Game
  post: NonNullable<Game['messages']>[number]
  reply: () => void
}) {
  const { me, g } = useClub()
  const [menu, open] = useState<Choice>()
  const actions = (anchor: HTMLElement) => open({ view: 'actions', anchor })
  const start = useRef<[number, number] | null>(null)
  const readers = Object.keys(m.seen || {}).filter((id) => id !== me && m.seen![id] === post.id)
  return (
    <article
      tabIndex={-1}
      id={'post-' + post.id}
      className={'post ' + (post.by === me ? 'my-post ' : '') + (menu ? 'actions-visible' : '')}
    >
      <PlayerLink className="chat-avatar" id={post.by} size={35} faceOnly />
      <div>
        <div className="chat-author">
          <b>
            <PlayerLink id={post.by} />
          </b>
          <small title={matchDate(post.at, m.timeZone)}>{clockLabel(post.at, m.timeZone)}</small>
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
          <button
            type="button"
            className="post-content"
            aria-haspopup="dialog"
            aria-expanded={!!menu}
            onClick={(e) => actions(e.currentTarget)}
            onContextMenu={(e) => {
              e.preventDefault()
              actions(e.currentTarget)
            }}
          >
            {messageText(g, post)}
          </button>
        </div>
        {post.reactions && !!Object.keys(post.reactions).length && (
          <div className="post-tools">
            <ReactionList votes={post.reactions} open={open} chat />
          </div>
        )}
        {menu && (
          <Reactions
            m={m}
            post={post}
            initial={menu}
            close={() => open(undefined)}
            reply={
              player(g, me)?.limited
                ? undefined
                : () => {
                    open(undefined)
                    reply()
                  }
            }
          />
        )}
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
  const { me, g, move, busy, go, status, board, demo, now } = useClub()
  const sealed = unopened(m, me, now)
  const scope = threadKey(g.id, me, m.id)
  const [cached] = useState(() => readMessage(scope))
  const [text, set] = useState(cached.text)
  // Remember only this writer’s edits. A receipt must not consume a new line
  // beginning with the same words, or a draft written on another tab.
  const posting = useRef<{ sent: string; latest: string; intact: boolean } | null>(null)
  function edit(line: string) {
    const pending = posting.current
    if (pending) {
      pending.intact &&= line.startsWith(pending.sent)
      pending.latest = line
    }
    set(line)
  }
  const [reply, setReply] = useState<string | undefined>(cached.reply)
  const [failed, failedSend] = useState(false)
  const [returns, returning] = useState(!!cached.text)
  const [overflow, showExcess] = useState(0)
  const another = sealed
    ? undefined
    : m.slots.find((id) => id && id !== me) || m.messages?.find((p) => p.by !== me)?.by
  const starters = m.score
    ? [
        tr(
          'Same time {0}?',
          new Intl.DateTimeFormat(locale(), { timeZone: m.timeZone, weekday: 'long' }).format(m.starts),
        ),
        tr('Rematch'),
        ...(another ? [tr('Sure, {0}', name(g, another))] : []),
      ]
    : m.paired
      ? [
          ...(another ? [tr('Bring a towel, {0}', name(g, another))] : []),
          tr('Left side’s mine'),
          tr('Loser buys chips'),
        ]
      : [tr('Who has balls?'), tr('Running late'), tr('Can we play till ten?')]
  const [unread, mark] = useState(false)
  const [stored, persist] = useState(true)
  const paused = player(g, me)?.limited
  const offline = status === 'offline'
  const first = useRef(true)
  useEffect(() => {
    persist(saveMessage(scope, text, reply))
  }, [scope, text, reply])
  const composer = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = composer.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 'px'
    }
  }, [text, board.detail, paused])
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
    const visible = () => {
      const end = box.lastElementChild?.getBoundingClientRect()
      return (
        !busy &&
        !document.hidden &&
        !document.querySelector('dialog[open]') &&
        box.getClientRects().length > 0 &&
        end &&
        end.bottom <= Math.min(box.getBoundingClientRect().bottom, window.innerHeight) + 2 &&
        end.bottom > 0
      )
    }
    const check = () => {
      clearTimeout(timer)
      if (visible())
        timer = setTimeout(() => {
          if (visible()) void move({ type: 'seen', game: m.id, message: last.id })
        }, 550)
    }
    // A modal covers the chat without changing the intersection of its last row.
    // React may detach the dialog entirely, so catch closes as well as open changes.
    const sheets = new MutationObserver((changes) => {
      if (
        changes.some(
          (item) =>
            item.target instanceof HTMLDialogElement ||
            [...item.addedNodes, ...item.removedNodes].some(
              (node) =>
                node instanceof HTMLDialogElement ||
                (node instanceof Element && node.querySelector('dialog')),
            ),
        )
      )
        check()
    })
    sheets.observe(document.body, {
      attributes: true,
      attributeFilter: ['open'],
      childList: true,
      subtree: true,
    })
    const watcher = new IntersectionObserver(check, { threshold: [0, 1] })
    if (box.lastElementChild) watcher.observe(box.lastElementChild)
    check()
    box.addEventListener('scroll', check)
    window.addEventListener('scroll', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      watcher.disconnect()
      sheets.disconnect()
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
          {!sealed && (
            <Stack
              g={g}
              list={m.slots.length ? m.slots.filter(Boolean) : available(g, m)}
              size={26}
              limit={5}
            />
          )}
          <ChatAlerts />
        </div>
      )}
      <Arrivals m={m} />
      <div
        className="convo"
        role="group"
        aria-label={tr('Chat')}
        tabIndex={0}
        ref={listEl}
        onScroll={(e) => {
          const el = e.currentTarget
          scrollDown.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 50
          if (scrollDown.current) mark(false)
        }}
      >
        {!list.length && (
          <div className="empty-chat">
            <h2>{tr('Somebody say something.')}</h2>
            <p>{tr('Lifts, balls, blame. Everyone in the squad can read it.')}</p>
          </div>
        )}
        {review && !list.some((p) => p.id === review) && (
          <p>{tr('This message is no longer available.')}</p>
        )}
        {list.map((post, i) => (
          <div key={post.id} className={post.id === review ? 'reported' : ''}>
            {(!i ||
              localTime(post.at, m.timeZone).day !== localTime(list[i - 1].at, m.timeZone).day) && (
              <div className={'chat-day' + (i === 0 ? ' sr' : '')}>
                {pretty(localTime(post.at, m.timeZone).day)}
              </div>
            )}
            <Post
              post={post}
              m={m}
              reply={() => {
                setReply(post.id)
                requestAnimationFrame(() => composer.current?.focus())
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
            {(!stored || failed || offline || overflow > 0 || returns || text.length >= 260) && (
              <small role="status">
                {!stored
                  ? tr('Storage unavailable')
                  : offline
                    ? tr('You’re offline. This stays here until you send it.')
                    : failed
                      ? tr('Your message is still here.')
                      : returns && tr('You left this here earlier')}{' '}
                {overflow > 0
                  ? tr('{0} too many', overflow)
                  : text.length >= 260 && tr('{0} left', 300 - text.length)}
              </small>
            )}
            {!text && !reply && !offline && !failed && (
              <>
                {!list.length && (
                  <small>{tr('It keeps the last 60 messages. Older ones drop off.')}</small>
                )}
                <div className="chat-starters">
                  {m.score && <MatchExcuse key={m.id} chip m={m} />}
                  {starters.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => {
                        edit(s)
                        composer.current?.focus()
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}
            <form
              className="compose"
              onSubmit={async (e) => {
                e.preventDefault()
                if (
                  busy ||
                  offline ||
                  !text.trim() ||
                  posting.current ||
                  (reply && !list.some((p) => p.id === reply))
                )
                  return
                const receipt = { sent: text, latest: text, intact: true }
                posting.current = receipt
                try {
                  const delivered = await move({
                    type: 'post',
                    game: m.id,
                    text: text.trim(),
                    ...(reply ? { replyTo: reply } : {}),
                  })
                  failedSend(!delivered)
                  if (!delivered) return
                  returning(false)
                  showExcess(0)
                  if (receipt.intact) {
                    const next = receipt.latest.slice(receipt.sent.length)
                    const saved = readMessage(scope)
                    if (saved.text === receipt.latest && saved.reply === reply) saveMessage(scope, next)
                    set((v) => (v === receipt.latest ? next : v))
                  }
                  setReply((v) => (v === reply ? undefined : v))
                } finally {
                  posting.current = null
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setReply(undefined)
              }}
            >
              {reply && <Quote m={m} id={reply} close={() => setReply(undefined)} />}
              <QuickCalls
                room={300 - (text.trimEnd().length ? text.trimEnd().length + 1 : 0)}
                choose={(s) => {
                  edit([text.trimEnd(), s].filter(Boolean).join(' '))
                  composer.current?.focus()
                }}
              />
              <textarea
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    if (!e.shiftKey) e.currentTarget.form?.requestSubmit()
                  }
                }}
                onPaste={(e) => {
                  const next = e.clipboardData.getData('text/plain').replace(/[\t\r\n]+/gu, ' ')
                  const el = e.currentTarget
                  const over = text.length + next.length - (el.selectionEnd - el.selectionStart) - 300
                  if (over > 0) {
                    e.preventDefault()
                    showExcess(over)
                  }
                }}
                ref={composer}
                autoComplete="off"
                aria-label={tr('Message')}
                placeholder={tr('Say something')}
                maxLength={300}
                value={text}
                onChange={(e) => {
                  returning(false)
                  showExcess(0)
                  failedSend(false)
                  edit(e.target.value.replace(/[\t\r\n]+/gu, ' '))
                }}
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
