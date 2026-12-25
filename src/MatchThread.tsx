import { MessageTools, Quote, QuickCalls, messageText } from './ThreadTools'
import { MatchConversation } from './ChatEntry'
import { PlayerLink } from './PlayerLink'
import { tr, phrase } from './language'
import { useEffect, useState, useRef } from 'react'
import { Clock, Lock, MapPin, Send, Trash2 } from 'lucide-react'
import {
  available,
  courtLabel,
  clockLabel,
  names,
  pretty,
  startLabel,
  type Game,
  localTime,
} from './display.js'
import { PostFlag } from './Safety'
import { Page } from './Club'
import { useClub } from './context'
import { Stack } from './ui.js'
import { matchDate } from './MatchAudit'
import { ReactionBar } from './Match'
import { Result, RSVP, statusOf } from './Home'
import { ReplyStep } from './AfterReply'
import { courtHours, YourTime } from './TimeZone'

function ChatMatch({ m }: { m: Game }) {
  const { g, me, now } = useClub()
  if (m.score)
    return (
      <div className="card chat-match">
        <Result m={m} location />
      </div>
    )
  const list = m.slots.length ? m.slots : available(g, m)
  return (
    <div className="chat-match">
      <ReplyStep>
        <section className="card stack">
          <div className="card-head">
            <h2>{pretty(m.day, true)}</h2>
            <span className="flag">{statusOf(g, m, me, now)}</span>
          </div>
          <div className="flex">
            <Clock aria-hidden size={18} />
            {courtHours(m)}
            <YourTime b={m} />
          </div>
          <div className="flex">
            <MapPin aria-hidden size={18} />
            {[m.venue, courtLabel(g, m)].filter(Boolean).join(' · ')}
          </div>
          {list.length > 0 && (
            <div className="flex">
              <Stack profiles g={g} list={list} size={32} limit={8} />
              {!m.slots.length && tr('{0} available', list.length)}
            </div>
          )}
          {m.starts > now && <RSVP m={m} />}
        </section>
      </ReplyStep>
    </div>
  )
}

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
  const readers = Object.keys(m.seen || {}).filter((id) => id !== me && m.seen![id] === post.id)
  return (
    <article
      tabIndex={-1}
      id={'post-' + post.id}
      className={'post ' + (post.by === me ? 'my-post' : '')}
    >
      <PlayerLink className="chat-avatar" id={post.by} size={35} faceOnly />
      <div>
        <div className="chat-author">
          <b>
            <PlayerLink id={post.by} />
          </b>
          <small title={matchDate(post.at, m.timeZone)}>{clockLabel(post.at, m.timeZone)}</small>
          {!!readers.length && (
            <span title={tr('Seen by {0}', names(g, readers, ', '))}>
              <Stack profiles g={g} size={24} list={readers} />
            </span>
          )}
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
        <div className="bubble">
          {post.replyTo !== undefined && <Quote m={m} id={post.replyTo} />}
          {post.excuse && <small className="excuse-label">{tr('Excuse of the night')}</small>}
          <span>{messageText(g, post)}</span>
        </div>
        <MessageTools post={post} m={m} open={open} toggle={toggle} reply={reply} />
      </div>
    </article>
  )
}
export function MatchChat({ m, review }: { m: Game; review?: string }) {
  const { g, go } = useClub()
  if (!g.settings.chat)
    return (
      <Page
        title={pretty(m.day)}
        subtitle={startLabel(m)}
        action={
          <button className="btn soft compact" onClick={() => go('match/' + m.id)}>
            {tr('View match')}
          </button>
        }
      >
        <div className="narrow">
          <MatchConversation m={m} />
        </div>
      </Page>
    )
  return <Thread key={m.id} m={m} review={review} />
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

function Thread({ m, review }: { m: Game; review?: string }) {
  const { me, g, move, busy, go } = useClub()
  const [text, set] = useState('')
  const [reply, setReply] = useState<string>()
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
    else if (scrollDown.current || last.by === me) box.scrollTop = box.scrollHeight
  }, [last?.id, review])
  useEffect(() => {
    const box = listEl.current
    if (!box || !last || m.seen?.[me] === last.id) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const check = () => {
      clearTimeout(timer)
      const end = box.lastElementChild?.getBoundingClientRect()
      if (
        !document.hidden &&
        !busy &&
        end &&
        end.bottom <= Math.min(box.getBoundingClientRect().bottom, window.innerHeight) + 2 &&
        end.bottom > 0
      )
        timer = setTimeout(() => {
          void move({ type: 'seen', game: m.id, message: last.id })
        }, 550)
    }
    check()
    box.addEventListener('scroll', check)
    window.addEventListener('scroll', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      box.removeEventListener('scroll', check)
      window.removeEventListener('scroll', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [last?.id, me, busy, m.seen?.[me]])
  return (
    <Page
      title={tr('Match chat')}
      subtitle={pretty(m.day) + ' · ' + startLabel(m)}
      action={
        <button className="btn soft compact" onClick={() => go('match/' + m.id)}>
          {tr('View match')}
        </button>
      }
    >
      <div className="split">
        <section className="card thread">
          <Arrivals m={m} />
          <div
            className="convo"
            ref={listEl}
            onScroll={(e) => {
              const el = e.currentTarget
              scrollDown.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 50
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
          <form
            className="compose"
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                !busy &&
                text.trim() &&
                (await move({
                  type: 'post',
                  game: m.id,
                  text: text.trim(),
                  ...(reply ? { replyTo: reply } : {}),
                }))
              ) {
                set((v) => (v === text ? '' : v))
                setReply((v) => (v === reply ? undefined : v))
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
                set((v) => [v.trimEnd(), s].filter(Boolean).join(' '))
                composer.current?.focus()
              }}
            />
            <input
              ref={composer}
              autoComplete="off"
              aria-label={tr('Message')}
              placeholder={tr('Message the squad…')}
              maxLength={300}
              value={text}
              onChange={(e) => set(e.target.value)}
            />
            <button
              className="icon-btn"
              aria-label={tr('Send message')}
              disabled={busy || !text.trim() || (!!reply && !list.some((p) => p.id === reply))}
            >
              <Send />
            </button>
          </form>
        </section>
        <aside className="stack">
          <ChatMatch m={m} />
          <ReactionBar m={m} />
          <div className="hint">
            <Lock />
            {phrase(
              'Everyone in {0} can see this chat. Small photos show who’s caught up. The last 60 messages are kept.',
              g.name,
            )}
          </div>
        </aside>
      </div>
    </Page>
  )
}
