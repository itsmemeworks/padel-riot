import { PhoneInstall } from './AfterReply'
import { locale, tr, phrase } from './language'
import { useState } from 'react'
import { FlaskConical, KeyRound, Link2, LogOut, Monitor, Smartphone, UserPlus } from 'lucide-react'
import { active } from './display.js'
import { useClub } from './context'
import { deepUrl } from './api'
import { Share } from './ui.js'
import { Page } from './Club'
import { InviteTools } from './InviteTools'
import { liveEntry, standalone } from './edition'
import type { KeyResult } from '../shared/protocol.js'

export const when = (at: number) =>
  new Date(at).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })

export function LinkBox({ invite }: { invite: boolean }) {
  const { decide, board, g, demo, busy, send, now, invite: live, holdInvite } = useClub()
  const [device, show] = useState<KeyResult>()
  const key = invite ? live : device
  const [issuing, setIssuing] = useState(false)
  const until = key?.until || (invite ? board.inviteUntil : undefined)
  const available = !!until && until > now
  const url = key ? deepUrl(g.id, key.kind, key.value) : ''
  const kind = invite ? 'invite' : 'link'
  const full = !!g.settings.capacity && active(g).length >= g.settings.capacity
  return (
    <section className="card stack">
      <h2>
        {invite ? <UserPlus /> : <Smartphone />}
        {invite ? tr('Private squad invite') : tr('Add a device')}
      </h2>
      <p>
        {invite
          ? tr('Send the link to your group. Only approve people you recognise.')
          : tr(
              'Open the link in the new browser within ten minutes. It works once. Anyone holding it can use your profile.',
            )}
      </p>
      {demo ? (
        <div className="hint">
          <FlaskConical />
          {phrase(
            'In demo mode, switch players using the demo bar. {0} are only available inside a live squad.',
            invite ? tr('Real invites') : tr('Device links'),
          )}
        </div>
      ) : (
        <>
          {invite && full && (
            <div className="hint warn">
              {tr('The roster is full. Increase the size in Admin first.')}
            </div>
          )}
          {key && available && (
            <>
              <label>
                {invite ? tr('Invite link') : tr('Keep private')}
                <input type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
              </label>
              {invite ? (
                <InviteTools key={url} name={g.name} url={url} />
              ) : (
                <Share copy text={url} label={tr('Copy link')} />
              )}
              {invite && (
                <small>
                  {tr('This invite lasts 48 hours. Anyone with the link can request to join.')}
                </small>
              )}
            </>
          )}
          {available && (
            <small>{phrase('Expires {0}. A new link replaces this one.', when(until!))}</small>
          )}
          <button
            className={invite && key && available ? 'plain' : 'btn primary'}
            disabled={busy || (invite && full)}
            onClick={async () => {
              if (
                available &&
                !(await decide(
                  tr('Replace link'),
                  tr('Replace the current link? The previous one will stop working.'),
                ))
              )
                return
              setIssuing(true)
              try {
                const r = await send({ op: 'issue', kind })
                if (r?.token) (invite ? holdInvite : show)(r.token)
              } finally {
                setIssuing(false)
              }
            }}
          >
            <Link2 />
            {issuing
              ? tr('Creating…')
              : available
                ? tr('Replace link')
                : invite
                  ? tr('Create invite')
                  : tr('Create device link')}
          </button>
          {available && (
            <button
              className="plain danger"
              onClick={async () => {
                if (
                  invite &&
                  !(await decide(
                    tr('Cancel link'),
                    tr('Stop new requests and remove all unapproved requests?'),
                  ))
                )
                  return
                if (await send({ op: 'cancel', kind }, tr('Link cancelled'))) show(undefined)
              }}
            >
              {tr('Cancel link')}
            </button>
          )}
        </>
      )}
    </section>
  )
}
export function Devices() {
  const { decide, board, send, demo, busy } = useClub()
  return (
    <Page title={tr('My devices')}>
      <div className="split">
        <div className="stack">
          <PhoneInstall />
          <LinkBox invite={false} />
          {!demo && board.me !== board.group.owner && (
            <section className="card stack">
              <h2>
                <KeyRound />
                {tr('Personal recovery link')}
              </h2>
              <p>
                {tr(
                  'Save this in your password manager. If you lose every device, it restores your profile and signs out the old devices. Never share it.',
                )}
              </p>
              <button
                className="btn soft"
                disabled={busy}
                onClick={async () => {
                  if (
                    !board.hasBackup ||
                    (await decide(
                      tr('Replace recovery link'),
                      tr('Replace the old recovery link? This cannot be undone.'),
                    ))
                  )
                    void send({ op: 'issue', kind: 'backup' })
                }}
              >
                {board.hasBackup ? tr('Replace recovery link') : tr('New recovery link')}
              </button>
            </section>
          )}
        </div>
        <section className="card stack">
          <h2>
            <Monitor />
            {tr('Signed in here')}
          </h2>
          {board.devices.map((d) => (
            <div className="choice-block stack" key={d.id}>
              <b>
                {d.label}
                {d.current ? ' ' + tr('· This device') : ''}
              </b>
              <small>
                {phrase('Connected {0} · Alerts {1}', when(d.created), d.push ? tr('on') : tr('off'))}
              </small>
              {!d.current && (
                <button
                  className="plain danger"
                  onClick={async () => {
                    if (await decide(tr('Sign out this device'), tr('Sign this other device out?')))
                      void send({ op: 'revoke', id: d.id }, tr('Device signed out'))
                  }}
                >
                  {tr('Sign out this device')}
                </button>
              )}
            </div>
          ))}
          {!demo ? (
            <button
              className="btn soft"
              disabled={busy}
              onClick={async () => {
                if (
                  await decide(
                    tr('Sign out here'),
                    tr('Sign out here? Make sure you have access on another device or a recovery link.'),
                  )
                )
                  void send({ op: 'leave' })
              }}
            >
              <LogOut />
              {tr('Sign out here')}
            </button>
          ) : (
            <a className="btn soft" href={liveEntry}>
              {standalone ? tr('Back to website') : tr('Open a live squad')}
            </a>
          )}
        </section>
      </div>
    </Page>
  )
}
