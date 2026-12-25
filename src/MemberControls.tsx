import { tr, phrase } from './language'
import { useState } from 'react'
import { KeyRound, Users } from 'lucide-react'
import { active, name } from './display.js'
import { useClub } from './context'
import { deepUrl } from './api'
import { Select, Share } from './ui.js'
import { PlayerLink } from './PlayerLink'
import { when } from './Devices'

function Reconnect({ id }: { id: string }) {
  const { board, g, send, busy, now } = useClub()
  const [open, show] = useState(false)
  const [issued, keep] = useState<{ value: string; until: number }>()
  const until = board.reconnectUntil?.[id]
  const active = until && until > now ? until : undefined
  const url = active && issued?.until === active ? deepUrl(g.id, 'recovery', issued.value) : undefined
  const person = name(g, id)
  async function issue(cancel = false) {
    const result = await send(
      { op: 'reconnect', player: id, cancel },
      cancel ? tr('Link cancelled') : undefined,
    )
    if (result) {
      keep(result.reconnect)
      show(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="btn soft"
        aria-expanded={open || !!active}
        disabled={busy || !!active}
        onClick={() => show(!open)}
      >
        <KeyRound />
        {tr('Reconnect {0}', person)}
      </button>
      {(open || active) && (
        <div className="stack">
          <p>
            {phrase(
              'Send this only to {0}. It works once for 24 hours. Using it signs out their other devices and keeps their stats.',
              <PlayerLink id={id} />,
            )}
          </p>
          {active && <small>{phrase('Expires {0}. A new link replaces this one.', when(active))}</small>}
          {url ? (
            <Share key={url} copy text={url} label={tr('Copy link')} />
          ) : (
            <button type="button" className="btn primary" disabled={busy} onClick={() => issue()}>
              {tr('Create private link')}
            </button>
          )}
          {active ? (
            <button type="button" className="plain danger" disabled={busy} onClick={() => issue(true)}>
              {tr('Cancel link')}
            </button>
          ) : (
            <button type="button" className="plain" disabled={busy} onClick={() => show(false)}>
              {tr('Cancel')}
            </button>
          )}
        </div>
      )}
    </>
  )
}

export function MemberControls() {
  const { decide, offerUndo, board, g, me, busy, demo, send, move } = useClub()
  const others = active(g).filter((p) => p.id !== me)
  const [chosen, pick] = useState(others[0]?.id || '')
  const current = others.find((p) => p.id === chosen) || others[0]

  return (
    <section className="card stack">
      <h2>
        <Users />
        {tr('Manage members')}
      </h2>
      {current ? (
        <>
          <Select
            label={tr('Manage member')}
            value={current.id}
            onChange={pick}
            options={others.map((p) => [p.id, p.name])}
          />
          {!demo && <Reconnect key={current.id} id={current.id} />}
          {!demo &&
            (board.handover ? (
              <div className="stack">
                <p>
                  {phrase(
                    '{0} can accept the organiser role until {1}.',
                    <PlayerLink id={board.handover.to} />,
                    when(board.handover.until),
                  )}
                </p>
                <button
                  className="btn soft"
                  onClick={() => send({ op: 'cancel', kind: 'handover' }, tr('Offer cancelled'))}
                >
                  {tr('Cancel handover')}
                </button>
              </div>
            ) : (
              <button
                className="btn soft"
                disabled={busy}
                onClick={async () => {
                  if (
                    await decide(
                      tr('Offer organiser role'),
                      tr(
                        'Offer the organiser role to {0}? If accepted, they control this squad and receive a fresh recovery link.',
                        current.name,
                      ),
                    )
                  )
                    if (await send({ op: 'transfer', player: current.id }))
                      offerUndo({ type: 'handover', player: current.id })
                }}
              >
                {tr('Offer organiser role')}
              </button>
            ))}
          <p>
            {tr(
              'Removing a player signs them out and frees a place. Their past scores stay in the squad.',
            )}
          </p>
          <button
            className="plain danger"
            disabled={busy}
            onClick={async () => {
              if (
                await decide(
                  tr('Remove {0}', current.name),
                  tr('Remove {0} from the squad? Their past results will remain.', current.name),
                  true,
                )
              )
                void move({ type: 'retire', player: current.id }, tr('Member removed'))
            }}
          >
            {phrase('Remove {0}', current.name)}
          </button>
        </>
      ) : (
        <p>{tr('Invite your first teammate to manage members.')}</p>
      )}
    </section>
  )
}
