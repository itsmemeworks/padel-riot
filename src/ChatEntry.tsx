import { MessageCircle, MessageCircleOff, ChevronRight } from 'lucide-react'
import { useClub } from './context'
import { type Game } from './display'
import { PlayerLink } from './PlayerLink'
import { phrase, tr } from './language'

// Chat belongs to the booking. A missing reply, a turn out or an incomplete
// line-up never hides it. When disabled, the same link explains the setting.
export function ChatButton({
  m,
  hero = false,
  count = true,
}: {
  m: Game
  hero?: boolean
  count?: boolean
}) {
  const { g, go } = useClub()
  const enabled = g.settings.chat
  const total = m.messages?.length ?? m.messageCount ?? 0
  const Icon = enabled ? MessageCircle : MessageCircleOff
  return (
    <button
      type="button"
      className={hero ? 'btn ghost' : 'btn soft'}
      title={enabled ? tr('Match chat') : tr('Chat is turned off.')}
      onClick={() => go('chat/' + m.id)}
    >
      <Icon aria-hidden="true" />
      {enabled && count && total ? phrase('Chat{0}', ' · ' + total) : tr('Chat')}
    </button>
  )
}

export function MatchConversation({ m }: { m: Game }) {
  const { g, admin, busy, move, go } = useClub()
  const count = m.messages?.length ?? m.messageCount ?? 0
  if (!g.settings.chat)
    return (
      <section className="card stack chat-off">
        <h2>
          <MessageCircleOff aria-hidden="true" />
          {tr('Match chat')}
        </h2>
        <p>
          {tr('Chat is turned off.')}{' '}
          {admin
            ? tr('All members can read the latest 60 messages per match.')
            : phrase('{0} can turn it on in Squad settings.', <PlayerLink id={g.owner} />)}
        </p>
        {admin && (
          <button
            className="btn soft"
            disabled={busy}
            onClick={() => void move({ type: 'enableChat' }, tr('Squad settings saved'))}
          >
            <MessageCircle aria-hidden="true" />
            {tr('Enable chat for all matches')}
          </button>
        )}
      </section>
    )
  return (
    <button className="link-row card conversation" onClick={() => go('chat/' + m.id)}>
      <MessageCircle aria-hidden="true" />
      <b>
        {tr('Match chat')}
        {!count && <small>{tr('Who’s bringing the balls?')}</small>}
      </b>
      {count > 0 && <span className="flag">{count}</span>}
      <ChevronRight aria-hidden="true" />
    </button>
  )
}
