import { tr } from './language'
import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, Palette, ShieldCheck, UserPlus } from 'lucide-react'
import { name, active } from './display.js'
import { freeName } from '../shared/play'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { GateRow, NumberCheck } from './Gate'
import { Avatar } from './ui'
import { useClub } from './context'
import { useSaveSettings } from './useSaveSettings'
import { Page } from './Club'
import { FinishSetup, InvitesStep } from './Setup'
import { ShareUsage } from './Plan'
import { cloud } from './edition'
import { PhotoChoice } from './Photo'
import { LinkBox, when } from './Devices'

export function ConfirmRequests({ hero = false }: { hero?: boolean }) {
  const { board, send, busy, g, dark, go, status } = useClub()
  const [chosen, put] = useState<Record<string, string>>({})
  const [processing, reading] = useState<Record<string, boolean>>({})
  const [decline, ask] = useState('')
  const [photo, edit] = useState('')
  const list = [...board.pending].sort((a, b) => a.until - b.until)
  if (!list.length)
    return hero ? (
      <div className="night-panel stack">
        <h2>{tr('Nobody’s waiting.')}</h2>
        <button className="btn primary" onClick={() => go('invite')}>
          {tr('Send the invite again')}
        </button>
      </div>
    ) : null
  const people = active(g)
  const full = !!g.settings.capacity && people.length >= g.settings.capacity
  const first = list[0],
    label = first.courtName || first.name
  const face = Array.from({ length: 4 }, (_, i) => people[i])
  return (
    <section className={hero ? 'gate-hero' : 'gate-requests'}>
      {hero ? (
        <div className="gate-story">
          <h1 className="night-shout">
            {list.length > 1 ? tr('{0} at the gate.', list.length) : tr('{0}’s at the gate.', label)}
          </h1>
          <p className="night-lead">
            {list.length > 1
              ? tr('Let in the ones you know. They’re told straight away.')
              : tr('The request runs out {0}.', when(first.until))}
          </p>
          <NightCourt
            players={[
              ...face,
              { id: 'pending', name: first.name, courtName: first.courtName, photo: chosen[first.id] },
            ]}
            night={dark}
            layout="gate"
            scale={2.1}
            inscription={g.name}
            moment="five"
            label={(p) => (p.id === 'pending' ? label : '')}
          />
        </div>
      ) : (
        <h2>
          <UserPlus />
          {tr('Join requests')}
        </h2>
      )}
      <div className="gate-requests">
        {list.map((p) => {
          const who = p.courtName || p.name,
            photoOK = g.settings.photos && !p.hasPhoto
          const clash = !freeName(g, p.name)
          const blocked = busy || status !== 'live'
          const refuse = () => {
            void send({ op: 'decide', id: p.id, accept: false }, tr('Request declined'))
          }
          return (
            <article key={p.id} data-testid="join-request" className="gate-card night-panel">
              <div className="gate-person">
                <Avatar
                  p={{ id: p.id, name: p.name, courtName: p.courtName, photo: chosen[p.id] }}
                  size={48}
                  decorative
                />
                <span>
                  <b>{p.name}</b>
                  {who !== p.name && <small>{who}</small>}
                  <small>{tr('Expires {0}', when(p.until))}</small>
                </span>
              </div>
              {clash && (
                <p role="status">
                  {tr(
                    'There’s already a {0} in the squad. If it’s somebody new, ask them to try again with a different court name.',
                    who,
                  )}
                </p>
              )}
              {full && <p role="status">{tr('This squad is full.')}</p>}
              {!clash && (
                <div className="gate-box">
                  <NumberCheck code={p.code} person={who} />
                  {photoOK && (
                    <GateRow
                      icon={<Palette aria-hidden />}
                      title={
                        chosen[p.id] ? tr('Player photo ready') : tr('Give them a photo to start with')
                      }
                      note={tr('They can change it, or use their initial')}
                      open={() => edit(photo === p.id ? '' : p.id)}
                    />
                  )}
                </div>
              )}
              {p.hasPhoto && <small>{tr('Player photo ready')}</small>}
              {photoOK && photo === p.id && (
                <PhotoChoice
                  person={{ id: p.id, name: p.name, courtName: p.courtName }}
                  starter
                  photo={chosen[p.id]}
                  disabled={busy}
                  change={(v) => put((a) => ({ ...a, [p.id]: v }))}
                  loading={(v) => reading((a) => ({ ...a, [p.id]: v }))}
                />
              )}
              <div className="gate-actions">
                {!clash && !full && (
                  <button
                    disabled={blocked || processing[p.id]}
                    className="btn primary"
                    onClick={() =>
                      send(
                        {
                          op: 'decide',
                          id: p.id,
                          accept: true,
                          photo: photoOK ? chosen[p.id] || undefined : undefined,
                        },
                        tr('{0} is in. First lob’s on you.', who),
                      )
                    }
                  >
                    <Check />
                    {tr('Let {0} in', who)}
                  </button>
                )}
                <button className="btn soft" disabled={blocked} onClick={() => ask(p.id)}>
                  {clash || full ? tr('Clear the request') : tr('Not them')}
                </button>
              </div>
              {decline === p.id && (
                <NightSheet title={tr('Turn {0} away?', who)} close={() => ask('')}>
                  <p>
                    {tr(
                      'Their request closes. They can ask again while your invite works, so swap the link if you don’t want that.',
                    )}
                  </p>
                  <button className="btn primary" disabled={blocked} onClick={refuse}>
                    {tr('Turn them away')}
                  </button>
                  <button className="btn soft" onClick={() => ask('')}>
                    {tr('Keep them waiting')}
                  </button>
                </NightSheet>
              )}
            </article>
          )
        })}
      </div>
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
