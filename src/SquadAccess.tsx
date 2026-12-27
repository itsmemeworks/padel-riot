import { tr } from './language'
import { useState } from 'react'
import { Check, ChevronDown, Palette, UserPlus } from 'lucide-react'
import { nextColour } from '../shared/avatars'
import { active, type RequestInfo } from './display.js'
import { freeName } from '../shared/play'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { GateRow, NumberCheck } from './Gate'
import { Avatar } from './ui'
import { useClub } from './context'
import { PhotoChoice } from './Photo'
import { when } from './Devices'

export function AdmitGuest({
  request,
  mail = false,
  home = false,
  photo,
  reading,
}: {
  request: RequestInfo
  mail?: boolean
  home?: boolean
  photo?: string
  reading?: boolean
}) {
  const { busy, status, send, g, go } = useClub()
  const who = request.courtName || request.name
  const full = !!g.settings.capacity && active(g).length >= g.settings.capacity
  if (full || !freeName(g, request.name))
    return home ? (
      <button type="button" className="btn primary" onClick={() => go('requests')}>
        {tr('Review requests')}
      </button>
    ) : null
  return (
    <button
      type="button"
      disabled={busy || status !== 'live' || reading}
      className={mail ? 'btn soft' : 'btn primary'}
      onClick={() =>
        send(
          {
            op: 'decide',
            id: request.id,
            accept: true,
            photo: g.settings.photos && !request.hasPhoto ? photo || undefined : undefined,
          },
          tr('{0} is in. First lob’s on you.', who),
        )
      }
    >
      {!mail && !home && <Check />}
      {tr('Let {0} in', home ? request.name : who)}
    </button>
  )
}
export function ConfirmRequests({ hero = false, mail = false }: { hero?: boolean; mail?: boolean }) {
  const { board, send, busy, g, dark, go, status, shelf } = useClub()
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
  const colour = list[0].colour ?? nextColour(g.players)
  const first = list[0],
    label = first.courtName || first.name
  const face = Array.from({ length: 4 }, (_, i) => people[i])
  return (
    <section className={hero ? 'gate-hero' : mail ? 'gate-mail' : 'gate-requests'}>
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
              {
                id: 'pending',
                name: first.name,
                courtName: first.courtName,
                colour,
                photo: chosen[first.id],
              },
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
        <h2 className={mail ? 'sr-only' : undefined}>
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
                  unassigned={p.id !== first.id && p.colour === undefined}
                  p={{
                    id: p.id,
                    name: p.name,
                    courtName: p.courtName,
                    colour: p.colour ?? colour,
                    photo: chosen[p.id],
                  }}
                  size={48}
                  decorative
                />
                <span>
                  <b>{mail ? tr('{0} wants to join', p.name) : p.name}</b>
                  {who !== p.name && <small>{who}</small>}
                  {(!hero || list.length > 1) && (
                    <small>
                      {mail
                        ? tr('The request runs out {0}.', when(p.until))
                        : tr('Expires {0}', when(p.until))}
                    </small>
                  )}
                </span>
                {mail && g.notices.some((n) => n.id === p.noticeId && shelf.fresh(n)) && (
                  <i className="mail-unread" role="img" aria-label={tr('Unread')} />
                )}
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
              {!clash && !mail && (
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
                <AdmitGuest request={p} mail={mail} reading={processing[p.id]} photo={chosen[p.id]} />
                <button className="btn soft" disabled={blocked} onClick={() => ask(p.id)}>
                  {clash || full ? tr('Clear the request') : mail ? tr('Say no') : tr('Not them')}
                </button>
              </div>
              {mail && !clash && (
                <div className="mail-check">
                  <NumberCheck code={p.code} person={who} compact />
                  {photoOK && !full && (
                    <button
                      type="button"
                      className="plain"
                      aria-expanded={photo === p.id}
                      aria-label={
                        chosen[p.id] ? tr('Player photo ready') : tr('Give them a photo to start with')
                      }
                      title={tr('Give them a photo to start with')}
                      onClick={() => edit(photo === p.id ? '' : p.id)}
                    >
                      {chosen[p.id] ? <Check /> : <Palette />}
                    </button>
                  )}
                </div>
              )}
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
