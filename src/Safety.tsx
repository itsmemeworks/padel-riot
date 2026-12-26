import { Flag, ShieldCheck, ShieldOff } from 'lucide-react'
import { useClub } from './context'
import { tr } from './language'
import { cloud } from './edition'
import { player, type Player, type Game } from './display'
import { PlayerLink } from './PlayerLink'
import { Toggle } from './ui'

export function Conduct() {
  return (
    <small className="conduct">
      {tr(
        'By continuing you agree to play fair. No harassment, threats or sharing someone’s photo without permission.',
      )}
    </small>
  )
}
export function Escalate() {
  const { demo } = useClub()
  return cloud && !demo ? (
    <a className="plain" href="#help" target="_blank" rel="noreferrer">
      {tr('Contact Padel Riot privately')}
    </a>
  ) : (
    <small>{tr('Contact your host to report the organiser.')}</small>
  )
}
export function MemberSafety({ person: p, opened }: { person: Player; opened?: boolean }) {
  const { decide, g, me, admin, move, busy } = useClub()
  if (me === p.id || p.retired) return null
  const blocked = !!player(g, me)?.blocked?.includes(p.id)
  const report = async (kind: 'profile' | 'photo') => {
    if (
      await decide(
        kind === 'photo' ? tr('Report photo') : tr('Report player'),
        tr('Send this to the organiser for review?'),
      )
    )
      void move({ type: 'reportMember', player: p.id, kind }, tr('Report sent'))
  }
  return (
    <details className="member-safety" open={opened || undefined}>
      <summary>
        <ShieldCheck size={17} />
        {tr('Safety and reporting')}
      </summary>
      <div className="stack">
        <Toggle
          on={blocked}
          disabled={busy}
          onChange={(blocked) => move({ type: 'block', blocked, player: p.id })}
        >
          {tr('Block this player')}
          <small>
            {tr('Hide chat, reactions and photos both ways. You still share matches and scores.')}
          </small>
        </Toggle>
        {admin ? (
          <Moderate person={p} />
        ) : (
          p.id !== g.owner && (
            <>
              <button className="btn soft compact" disabled={busy} onClick={() => report('profile')}>
                {tr('Report player')}
              </button>
              {p.photo && (
                <button className="btn soft compact" disabled={busy} onClick={() => report('photo')}>
                  {tr('Report photo')}
                </button>
              )}
            </>
          )
        )}
        <Escalate />
      </div>
    </details>
  )
}
function Moderate({ person: p }: { person: Player }) {
  const { decide, move, busy } = useClub()
  return (
    <>
      {!!p.photo && (
        <button
          disabled={busy}
          className="btn soft compact"
          onClick={async () => {
            if (await decide(tr('Remove photo'), tr('Remove this photo for the squad?'), true))
              void move({ type: 'hidePhoto', player: p.id })
          }}
        >
          {tr('Remove photo')}
        </button>
      )}
      <Toggle
        disabled={busy}
        on={!!p.limited}
        onChange={async (limited) => {
          if (
            !limited ||
            (await decide(
              tr('Pause posting'),
              tr('Pause posts and clear this player’s photo and catchphrase?'),
            ))
          )
            void move({ type: 'restrict', player: p.id, limited })
        }}
      >
        {tr('Pause posting')}
        <small>{tr('Chat, photos and reactions')}</small>
      </Toggle>
    </>
  )
}
export function PostFlag({ m, id, by }: { m: Game; id: string; by: string }) {
  const { decide, admin, g, me, move, busy, demo } = useClub()
  if (me === by || admin) return null
  if (by === g.owner)
    return cloud && !demo ? (
      <a
        href="#help"
        className="chat-erase"
        target="_blank"
        rel="noreferrer"
        aria-label={tr('Contact Padel Riot privately')}
      >
        <Flag size={15} />
      </a>
    ) : null
  return (
    <button
      className="chat-erase"
      aria-label={tr('Report message')}
      disabled={busy}
      onClick={async () => {
        if (await decide(tr('Report message'), tr('Send this to the organiser for review?')))
          void move({ type: 'reportPost', game: m.id, message: id }, tr('Report sent'))
      }}
    >
      <Flag size={15} />
    </button>
  )
}
export function Reports() {
  const { g, admin, move, busy, go } = useClub()
  if (!g.concerns?.length || !admin) return null
  return (
    <section className="card stack">
      <h2>
        <ShieldOff />
        {tr('Reports')}
      </h2>
      {g.concerns.map((r) => {
        const p = player(g, r.player)
        return (
          <article className="stack safety-report" key={r.id}>
            <small>
              <PlayerLink id={r.from} both /> ·{' '}
              {r.kind === 'message'
                ? tr('Report message')
                : r.kind === 'photo'
                  ? tr('Report photo')
                  : tr('Report player')}
            </small>
            <PlayerLink id={r.player} both size={38} />
            {r.game && (
              <button className="btn soft compact" onClick={() => go('chat/' + r.game + '/' + r.post)}>
                {tr('Review message')}
              </button>
            )}
            {p && !p.retired && <Moderate person={p} />}
            <button
              disabled={busy}
              className="plain"
              onClick={() => move({ type: 'resolveReport', id: r.id })}
            >
              {tr('Mark reviewed')}
            </button>
          </article>
        )
      })}
    </section>
  )
}
