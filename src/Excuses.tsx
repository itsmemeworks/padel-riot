import { useState } from 'react'
import { ChevronRight, Quote, Smile, Trash2 } from 'lucide-react'
import { lostMatch, bestExcuses, shortExcuse } from '../shared/excuses.js'
import { player, type Game } from '../shared/model.js'
import { useClub } from './context'
import { tr } from './language'
import { PlayerLink } from './PlayerLink'
import { PostFlag } from './Safety'
import './excuses.css'

export function MatchExcuse({ m }: { m: Game }) {
  const { decide, me, g, admin, now, busy, move } = useClub()
  const [line, setLine] = useState('')
  if (!g.settings.chat) return null
  const post = m.messages?.find((p) => p.excuse && lostMatch(m, p.by, now))
  if (!post && (!lostMatch(m, me, now) || player(g, me)?.limited)) return null
  const title = tr('Excuse of the night')
  return (
    <section className="card stack match-excuse">
      <h2>
        <Quote size={20} />
        {title}
      </h2>
      {post ? (
        <>
          <blockquote dir="auto">{post.text}</blockquote>
          <div className="excuse-by">
            <PlayerLink id={post.by} size={32} showForm />
            <PostFlag by={post.by} id={post.id} m={m} />
            {(admin || me === post.by) && (
              <button
                type="button"
                aria-label={tr('Remove message')}
                disabled={busy}
                onClick={async () => {
                  if (await decide(tr('Remove message'), tr('Remove this message for the squad?'), true))
                    void move({ type: 'erase', game: m.id, message: post.id })
                }}
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            if (
              !busy &&
              shortExcuse(line) &&
              (await move({ type: 'post', game: m.id, excuse: true, text: line.trim() }))
            )
              setLine('')
          }}
        >
          <p className="muted" id="excuse-help">
            {tr('Six words. Goes in match chat and Wrapped.')}
          </p>
          <div className="excuse-picks">
            {[tr('The glass moved.'), tr('Windy indoors.'), tr('Wrong shoes.')].map((value) => (
              <button
                className="btn soft compact"
                type="button"
                key={value}
                aria-pressed={line === value}
                onClick={() => setLine(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <input
            value={line}
            onChange={(e) => setLine(e.target.value)}
            maxLength={48}
            aria-label={title}
            aria-describedby="excuse-help"
            aria-invalid={!!line.trim() && !shortExcuse(line)}
            placeholder={title}
          />
          {line.trim() && !shortExcuse(line) && (
            <small role="status">{tr('Keep it to six words and 48 characters.')}</small>
          )}
          <button className="btn primary" type="submit" disabled={busy || !shortExcuse(line)}>
            {tr('Post excuse')}
          </button>
        </form>
      )}
    </section>
  )
}

export function WrappedExcuses({ games }: { games: Game[] }) {
  const { board, go } = useClub()
  const lines = bestExcuses(board, games)
  if (!lines.length) return null
  return (
    <section className="card stack wrapped-excuses">
      <h2>
        <Quote size={20} />
        {tr('Best excuses')}
      </h2>
      <p className="muted">{tr('Squad only. Left off share cards.')}</p>
      {lines.map((x) => (
        <article key={x.game}>
          <PlayerLink id={x.by} size={30} />
          <button aria-label={tr('View match') + ' · ' + x.text} onClick={() => go('match/' + x.game)}>
            <span dir="auto">{x.text}</span>
            {x.reactions > 0 && (
              <small>
                <Smile size={16} />
                {x.reactions}
              </small>
            )}
            <ChevronRight size={18} />
          </button>
        </article>
      ))}
    </section>
  )
}
