import { useState } from 'react'
import { Quote, Share2, Trash2 } from 'lucide-react'
import { lostMatch, bestExcuses, shortExcuse } from '../shared/excuses.js'
import { player, type Game } from '../shared/model.js'
import { useClub } from './context'
import { Avatar } from './ui'
import { StatProof } from './StatProof'
import { pretty } from './display'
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

export function WrappedExcuses({ games, year }: { games: Game[]; year: string }) {
  const { board, g, go } = useClub()
  const [preview, open] = useState(false)
  const lines = bestExcuses(board, games)
  if (!lines.length) return null
  const title = tr('Best excuses of {0}', year)
  return (
    <section className="wrap-excuses q-col">
      <div className="q-line spread">
        <h2>{title}</h2>
        <button className="q-text" type="button" onClick={() => open(true)}>
          <Share2 size={18} />
          {tr('Share')}
        </button>
      </div>
      <div className="night-panel flush">
        {lines.map((x) => {
          const p = player(g, x.by),
            m = games.find((m) => m.id === x.game)
          return (
            <div className="excuse-line" key={x.game}>
              <button
                type="button"
                className="excuse-player"
                onClick={() => go('player/' + x.by)}
                aria-label={p?.courtName ?? p?.name ?? tr('Former player')}
              >
                <Avatar p={p} size={42} decorative />
              </button>
              <button
                type="button"
                onClick={() => go('match/' + x.game)}
                aria-label={tr('View match') + ' · ' + x.text}
              >
                <span>
                  <b dir="auto">{tr('“{0}”', x.text)}</b>
                  <small>
                    {p?.courtName ?? p?.name} · {m && pretty(m.day)}
                  </small>
                </span>
                <span>
                  <b className="night-number">{x.reactions}</b>
                  <small>{tr('reactions')}</small>
                </span>
              </button>
            </div>
          )
        })}
      </div>
      <small>{tr('Squad only. Left off share cards.')}</small>
      {preview && (
        <StatProof
          answer={{
            kind: 'excuses',
            title,
            words: (f) =>
              [title, ...lines.map((x) => f(x.by) + ' · ' + x.reactions + ' ' + tr('reactions'))].join(
                '\\n',
              ),
            entries: lines.map((x) => ({
              id: x.by,
              value: String(x.reactions),
              detail: tr('reactions'),
            })),
          }}
          scope={year}
          close={() => open(false)}
        >
          <p>{tr('Only the reaction totals. The quotes stay in your squad.')}</p>
        </StatProof>
      )}
    </section>
  )
}
