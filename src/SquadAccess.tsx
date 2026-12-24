import { tr, phrase } from './language'
import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, Palette, ShieldCheck, UserPlus } from 'lucide-react'
import { name } from './display.js'
import { useClub } from './context'
import { useSaveSettings } from './useSaveSettings'
import { Page } from './Club'
import { FinishSetup, InvitesStep } from './Setup'
import { ShareUsage } from './Plan'
import { cloud } from './edition'
import { PhotoChoice } from './Photo'
import { LinkBox, when } from './Devices'

export function ConfirmRequests() {
  const { board, send, busy, g } = useClub()
  const [chosen, put] = useState<Record<string, string>>({})
  const [processing, reading] = useState<Record<string, boolean>>({})
  if (!board.pending.length) return null
  return (
    <section className="card stack">
      <h2>
        <UserPlus />
        {tr('Join requests')}
      </h2>
      {board.pending.map((p) => (
        <div key={p.id} data-testid="join-request" className="choice-block stack join-request">
          <div className="side-by">
            <b>{tr('{0} wants in', p.name)}</b>
            <small>{phrase('Expires {0}', when(p.until))}</small>
          </div>
          <details className="join-check-code">
            <summary>{tr('Not sure it’s them?')}</summary>
            <p>{tr('Ask them for their four digits in a private chat. Only approve if they match.')}</p>
            <strong className="confirm-code">{p.code}</strong>
          </details>
          {p.hasPhoto && <small>{tr('Player photo ready')}</small>}
          {g.settings.photos && !p.hasPhoto && (
            <PhotoChoice
              person={{ id: p.id, name: p.name }}
              starter
              photo={chosen[p.id]}
              disabled={busy}
              change={(v) => put((a) => ({ ...a, [p.id]: v }))}
              loading={(v) => reading((a) => ({ ...a, [p.id]: v }))}
            />
          )}
          <div className="button-row">
            <button
              disabled={busy || processing[p.id]}
              className="btn primary"
              onClick={() =>
                send(
                  {
                    op: 'decide',
                    id: p.id,
                    accept: true,
                    photo: g.settings.photos ? chosen[p.id] || undefined : undefined,
                  },
                  tr('{0} is in. First lob’s on you.', p.name),
                )
              }
            >
              <Check />
              {tr('Approve')}
            </button>
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => send({ op: 'decide', id: p.id, accept: false }, tr('Request declined'))}
            >
              {tr('Decline')}
            </button>
          </div>
        </div>
      ))}
    </section>
  )
}
export function StyleLink({ setup = false }: { setup?: boolean }) {
  const { go } = useClub()
  return (
    <button className="card style-link" onClick={() => go(setup ? 'style/kickoff' : 'style')}>
      <span>
        <Palette />
      </span>
      <span>
        <b>{tr('Squad style')}</b>
        <small>{tr('Badge, colours, banter and sounds')}</small>
      </span>
      <ChevronDown />
    </button>
  )
}
export function Kickoff({ feedback }: { feedback: ReactNode }) {
  const save = useSaveSettings()
  const { decide, g, me, base, status, board, busy, send } = useClub()
  const club = { name: g.name, admin: name(g, me), settings: g.settings }
  return (
    <InvitesStep
      busy={busy}
      club={club}
      base={'#' + base}
      more={
        <>
          {feedback}
          <ConfirmRequests />
          <FinishSetup
            club={club}
            busy={busy}
            save={async (settings) => {
              if (
                ((g.settings.photos && !settings.photos) || (g.settings.chat && !settings.chat)) &&
                !(await decide(
                  tr('Save settings'),
                  tr(
                    'Turning off photos or chat permanently removes that content for the squad. Continue?',
                  ),
                ))
              )
                return false
              return save(g.name, settings)
            }}
            usage={
              !cloud &&
              board.usageSharing !== undefined && (
                <ShareUsage
                  enabled={board.usageSharing}
                  disabled={busy}
                  change={(enabled) => {
                    void send({ op: 'reporting', enabled }, tr('Usage preference saved'))
                  }}
                />
              )
            }
          />
          <StyleLink setup />
        </>
      }
    >
      {status === 'offline' && (
        <div role="status" className="hint warn">
          {tr('Reconnecting. New requests may take a moment.')}
        </div>
      )}
      <LinkBox invite />
    </InvitesStep>
  )
}
export function Invite() {
  const { go } = useClub()
  return (
    <Page title={tr('Invite players')}>
      <div className="split">
        <div className="stack">
          <LinkBox invite />
          <ConfirmRequests />
        </div>
        <aside className="card stack">
          <h2>
            <ShieldCheck />
            {tr('How it works')}
          </h2>
          {!cloud && (
            <p>
              {tr(
                'If the host restricts access, each player needs permission to open the site before they can use your invite.',
              )}
            </p>
          )}
          <p>
            {tr(
              'Approve friends here or in Notifications. If you’re unsure, check their code privately first.',
            )}
          </p>
          <p>
            {tr(
              'Already joined on another phone or laptop? Create your own one-use sign-in link instead.',
            )}
          </p>
          <button className="btn soft" onClick={() => go('devices')}>
            {tr('My devices')}
          </button>
        </aside>
      </div>
    </Page>
  )
}
