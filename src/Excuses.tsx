import { useState } from 'react'
import { Quote, Share2, Trash2 } from 'lucide-react'
import { lostMatch, bestExcuses, shortExcuse } from '../shared/excuses.js'
import { player, type Game } from '../shared/model.js'
import { useClub } from './context'
import { Avatar } from './ui'
import { StatProof } from './StatProof'
import { NightSheet } from './NightSheet'
import { confirmRemoval } from './ThreadTools'
import { pretty, name } from './display'
import { tr, phrase } from './language'
import { PlayerLink } from './PlayerLink'
import { PostFlag } from './Safety'
import './excuses.css'

export function MatchExcuse({ m, chip = false }: { m: Game; chip?: boolean }) {
  const { decide, me, g, admin, now, busy, move, status } = useClub()
  const [opened, show] = useState(false)
  if (!g.settings.chat) return null
  const post = m.messages?.find((p) => p.excuse && lostMatch(m, p.by, now))
  const eligible = lostMatch(m, me, now) && !player(g, me)?.limited
  if ((!post || chip) && !eligible) return null
  const title = tr('Excuse of the night')
  const action = !post && (
    <button
      type="button"
      aria-haspopup="dialog"
      className="open-excuse"
      onClick={() => show(true)}
    >
      {tr('What’s the excuse?')}
    </button>
  )
  return (
    <>
      {chip ? (
        action
      ) : (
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
                    disabled={busy || status === 'offline'}
                    onClick={async () => {
                      if (await confirmRemoval(decide, post.by === me, name(g, post.by)))
                        void move({ type: 'erase', game: m.id, message: post.id })
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            </>
          ) : (
            action
          )}
        </section>
      )}
      <ExcuseSheet m={m} open={opened} chip={chip} close={() => show(false)} />
    </>
  )
}

export function ExcuseSheet({m,open=true,chip=false,close,sent}:{
 m:Game
 open?:boolean
 chip?:boolean
 close:()=>void
 sent?:(words:string)=>void
}){
  const { me, g, now, busy, move, status, go } = useClub()
  const [line, setLine] = useState('')
  const [failed, fail] = useState(false)
  if(!open || !g.settings.chat) return null
  const title = tr('Excuse of the night')
  const post = m.messages?.find((p) => p.excuse && lostMatch(m, p.by, now))
  const eligible = lostMatch(m, me, now) && !player(g, me)?.limited
  const dismiss=()=>{
    fail(false)
    close()
  }
  const words = line.trim().split(/\s+/u).filter(Boolean).length
  const bad = !!line.trim() && !shortExcuse(line)
  const send = async () => {
    if (busy || status === 'offline' || !eligible || post || !shortExcuse(line)) return
    if (await move({ type: 'post', game: m.id, excuse: true, text: line.trim() })) {
      setLine('')
      sent?.(line.trim())
      close()
    } else fail(true)
  }
  return (
        <NightSheet
          kind="excuse-editor"
          title={post ? title : tr('What’s the excuse?')}
          close={dismiss}
          foot={
            post ? (
              <button
                className="btn soft"
                onClick={() => {
                  dismiss()
                  if (!chip) go('chat/' + m.id)
                }}
              >
                {tr('Back to the chat')}
              </button>
            ) : (
              <button
                className="btn primary"
                onClick={() => void send()}
                disabled={busy || !eligible || status === 'offline' || !shortExcuse(line)}
              >
                {tr('Go with that')}
              </button>
            )
          }
        >
          {post ? (
            <>
              <h3 role="status">
                {phrase('{0}’s already used it.', <PlayerLink inSentence id={post.by} />)}
              </h3>
              <p>{tr('One excuse a match. You can still blame the racket in the chat.')}</p>
            </>
          ) : (
            <>
              <div className="excuse-sign">
                <b>{phrase('{0}’s excuse of the night', <PlayerLink inSentence id={me} size={34} />)}</b>
                <textarea
                  aria-label={tr('Your excuse')}
                  value={line}
                  aria-invalid={bad}
                  maxLength={48}
                  rows={2}
                  aria-describedby={'word-count-' + m.id}
                  placeholder={tr('Six words, tops')}
                  onChange={(e) => {
                    setLine(e.target.value.replace(/[\r\n]+/gu, ' '))
                    fail(false)
                  }}
                />
              </div>
              <small id={'word-count-' + m.id} role="status" className={bad ? 'too-many' : ''}>
                {bad ? tr('{0} words. Six is the limit.', words) : tr('{0} of 6 words', words)}
                {line.length >= 36 && ' · ' + tr('{0} left', 48 - line.length)}
              </small>
              <div className="excuse-picks">
                {[tr('The glass moved.'), tr('Windy indoors.'), tr('Wrong shoes.')].map((value) => (
                  <button
                    className="btn soft compact"
                    type="button"
                    key={value}
                    aria-pressed={line === value}
                    onClick={() => {
                      setLine(value)
                      fail(false)
                    }}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <p>{tr('One per match, losers only. The best ones turn up in Wrapped.')}</p>
              {status === 'offline' ? (
                <p role="status">{tr('Offline')}</p>
              ) : (
                failed && <p role="alert">{tr('Your message is still here.')}</p>
              )}
            </>
          )}
        </NightSheet>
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
              <button type="button" onClick={() => go('match/' + x.game)}>
                <span className="sr-only">{tr('View match')}</span>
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
