import { tr, phrase } from './language'
import { useState } from 'react'
import { ArrowRight, Check, Crown, KeyRound, ShieldCheck, UserMinus, UserPlus } from 'lucide-react'
import { active, name, player, type Player } from './display'
import { removalBlock } from '../shared/run-club'
import { useClub } from './context'
import { deepUrl } from './api'
import { Avatar } from './ui'
import { PrivateCopy } from './PrivateCopy'
import { PlayerLink } from './PlayerLink'
import { when } from './Devices'
import { SettingTitle, SettingsBlock, SettingsFoot, useTwinSettings } from './SettingList'
import { NightSheet } from './NightSheet'

function PersonLine({ p }: { p: Player }) {
  return <PlayerLink id={p.id} size={64} both />
}

function MemberActions({ p }: { p: Player }) {
  const { demo } = useClub()
  return (
    <section className="member-actions settings-box">
      <PersonLine p={p} />
      <SettingsBlock
        scope="member"
        group={{
          items: [
            !demo && {
              key: 'reconnect',
              to: 'admin/reconnect/' + p.id,
              Icon: KeyRound,
              label: tr('Get {0} back in', p.name),
              note: tr('New phone, lost phone, locked out'),
            },
            !demo && {
              key: 'hand',
              to: 'admin/handover/' + p.id,
              Icon: Crown,
              label: tr('Make {0} the organiser', p.name),
              note: tr('You stay a player'),
            },
            {
              key: 'safety',
              to: 'squad/safety/' + p.id,
              Icon: ShieldCheck,
              label: tr('Safety'),
              note: tr('Pause posting or remove the photo'),
            },
            {
              key: 'remove',
              to: 'admin/remove/' + p.id,
              Icon: UserMinus,
              label: tr('Remove {0} from the squad', p.name),
              note: tr('Old results stay'),
              risk: true,
            },
          ],
        }}
      />
    </section>
  )
}
export function Members({ picked }: { picked?: string }) {
  const { g, me, go, back } = useClub()
  const wide = useTwinSettings()
  const roster = active(g)
  const current = roster.find((p) => p.id === picked && p.id !== me)
  const selected = current ?? (wide && !picked ? roster.find((p) => p.id !== me) : undefined)
  return (
    <section className="setting-series member-list">
      <SettingTitle label={roster.length === 1 ? tr('Just you, so far.') : tr('Members')}>
        {roster.length === 1
          ? tr('Once somebody joins, you can help them back in, hand over or remove them here.')
          : tr('Choose someone to help them back in, hand over or remove them.')}
      </SettingTitle>
      {picked && !current && <p role="status">{tr('This player isn’t in the squad any more.')}</p>}
      <div className="member-directory">
        {wide && selected && <MemberActions p={selected} />}
        <div className="settings-box member-controls">
          {roster.map((p) =>
            p.id === me ? (
              <PlayerLink key={p.id} id={me} size={46} both caption={tr('You')} />
            ) : (
              <button
                key={p.id}
                type="button"
                className="member-choice"
                aria-pressed={wide ? p === selected : undefined}
                aria-haspopup={wide ? undefined : 'dialog'}
                onClick={() => go('admin/members/' + p.id)}
              >
                <Avatar p={p} size={46} decorative />
                <span>
                  <b>{p.name}</b>
                  {p.courtName && p.name !== p.courtName && <small>{p.courtName}</small>}
                </span>
                {selected === p ? <Check aria-hidden /> : <ArrowRight aria-hidden />}
              </button>
            ),
          )}
        </div>
      </div>
      {current && !wide && (
        <NightSheet title={tr('Members')} kind="member-sheet" close={back}>
          <MemberActions p={current} />
        </NightSheet>
      )}
      <SettingsFoot>
        <button className="btn primary" onClick={() => go('invite')}>
          <UserPlus aria-hidden />
          {tr('Invite someone')}
        </button>
      </SettingsFoot>
    </section>
  )
}

function Leaving({ label, lines }: { label: string; lines: string[] }) {
  return (
    <section className="settings-box switch-notes">
      <h2>{label}</h2>
      <ul>
        {lines.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </section>
  )
}
function Gone({ title }: { title: string }) {
  const { go, admin } = useClub()
  return (
    <div className="setting-series">
      <SettingTitle label={title} />
      <button className="btn primary" onClick={() => go(admin ? 'admin/members' : '')}>
        {admin ? tr('Back to members') : tr('Back to Home')}
      </button>
    </div>
  )
}

function SendToPlayer({ url, label }: { url: string; label: string }) {
  const [error, warn] = useState(false)
  const share = typeof navigator.share === 'function'
  return (
    <>
      {share && (
        <button
          className="btn primary"
          type="button"
          onClick={async () => {
            warn(false)
            try {
              await navigator.share({ url })
            } catch (e) {
              if (!(e instanceof DOMException && e.name === 'AbortError')) warn(true)
            }
          }}
        >
          {label}
        </button>
      )}
      <PrivateCopy primary={!share} text={url} label={tr('Copy link')} />
      {error && <p role="alert">{tr('Couldn’t share. Try another way.')}</p>}
    </>
  )
}
export function Reconnect({ id }: { id: string }) {
  const { board, g, send, busy, now, status, me } = useClub()
  const [issued, keep] = useState<{ value: string; until: number }>()
  const [failed, flag] = useState(false)
  const until = board.reconnectUntil?.[id]
  const valid = until && until > now ? until : undefined
  const url = valid && issued?.until === valid ? deepUrl(g.id, 'recovery', issued.value) : undefined
  const chosen = active(g).find((p) => p.id === id && p.id !== me)
  async function issue(cancel = false) {
    const result = await send(
      { op: 'reconnect', player: id, cancel },
      cancel ? tr('Link cancelled') : undefined,
    )
    flag(!result && !cancel)
    if (result) keep(result.reconnect)
  }
  const locked = busy || status === 'offline'
  if (!chosen) return <Gone title={tr('Choose another active member.')} />
  return (
    <section className="setting-series">
      <PersonLine p={chosen} />
      <SettingTitle label={tr('Get {0} back in.', chosen.name)}>
        {tr('For when their phone is gone and there’s no saved way back.')}
      </SettingTitle>
      <p className="rules-warning">{tr('Whoever opens it becomes {0} in {1}.', chosen.name, g.name)}</p>
      {valid && <p role="status">{phrase('Expires {0}. A new link replaces this one.', when(valid))}</p>}
      <Leaving
        label={tr('When {0} opens it', chosen.name)}
        lines={[
          tr('Their other devices are all signed out.'),
          tr('They keep every match, score, photo and badge.'),
          tr('Their old saved link stops working and there’s a new one to save.'),
        ]}
      />
      {failed && <p role="alert">{tr('Check your signal and try again.')}</p>}
      <SettingsFoot>
        {url ? (
          <SendToPlayer key={url} url={url} label={tr('Send it to {0}', chosen.name)} />
        ) : (
          <button className="btn primary" disabled={locked} onClick={() => issue()}>
            {tr('Make a private link')}
          </button>
        )}
        {valid && (
          <button className="btn soft" disabled={locked} onClick={() => issue(true)}>
            {tr('Cancel this link')}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}

export function Handover({ id }: { id?: string }) {
  const { g, now, me, busy, go, status, send, admin, board, offerUndo } = useClub()
  const current = board.handover && board.handover.until > now ? board.handover : undefined
  const options = active(g).filter((p) => p.id !== me)
  const candidate = options.find((p) => p.id === (current?.to ?? id))
  const selected = admin ? candidate : player(g, g.owner)
  const [confirm, ask] = useState(false)
  const locked = busy || status === 'offline'
  if (!admin && current?.to !== me) return <Gone title={tr('That offer’s gone.')} />
  if (!selected)
    return (
      <section className="setting-series">
        <SettingTitle label={tr('Hand over the squad')}>{tr('You stay a player')}</SettingTitle>
        {options.length ? (
          <SettingsBlock
            scope="hand"
            group={{
              items: options.map((p) => ({
                key: p.id,
                label: p.name,
                face: <Avatar p={p} size={44} decorative />,
                note: p.courtName,
                to: 'admin/handover/' + p.id,
              })),
            }}
          />
        ) : (
          <button className="btn primary" onClick={() => go('invite')}>
            {tr('Invite someone')}
          </button>
        )}
      </section>
    )
  const old = admin ? me : selected.id
  const next = admin ? selected.id : me
  const button = tr('Offer it to {0}', selected.name)
  return (
    <section className="setting-series">
      <div className="handover-faces">
        <PlayerLink id={old} size={72} faceOnly />
        <ArrowRight aria-hidden />
        <PlayerLink id={next} size={88} faceOnly />
      </div>
      <SettingTitle
        label={
          !admin
            ? tr('Run {0}?', g.name)
            : current
              ? tr('Over to {0}.', selected.name)
              : tr('Make {0} the organiser', selected.name)
        }
      >
        {current
          ? phrase(
              '{0} has until {1} to accept. Nothing changes until then.',
              <PlayerLink id={next} />,
              when(current.until),
            )
          : tr('They’ll have 24 hours to accept. Until then, you’re still in charge.')}
      </SettingTitle>
      <Leaving
        label={tr('What changes')}
        lines={[
          tr('{0} can’t change the squad any more', name(g, old)),
          tr('Open invites and join requests are cancelled'),
          tr('Make new device links. Save a new recovery link.'),
        ]}
      />
      <Leaving
        label={tr('What stays')}
        lines={[
          tr('Everyone’s results, chat and photos'),
          tr('{0}, as a player', name(g, old)),
          tr('Your own profile and numbers'),
        ]}
      />
      <SettingsFoot>
        {!admin ? (
          <>
            <button
              className="btn primary"
              disabled={locked}
              onClick={async () => {
                if (await send({ op: 'accept' })) go('admin')
              }}
            >
              {tr('Take over the squad')}
            </button>
            <button className="btn soft" onClick={() => go()}>
              {tr('Not now')}
            </button>
          </>
        ) : current ? (
          <button
            type="button"
            className="btn soft"
            disabled={locked}
            onClick={() => send({ op: 'cancel', kind: 'handover' }, tr('Offer cancelled'))}
          >
            {tr('Take back the offer')}
          </button>
        ) : confirm ? (
          <>
            <button
              className="btn primary"
              disabled={locked}
              onClick={async () => {
                if (await send({ op: 'transfer', player: next })) {
                  ask(false)
                  offerUndo({ type: 'handover', player: next })
                }
              }}
            >
              {tr('Send the offer')}
            </button>
            <button className="btn soft" onClick={() => ask(false)}>
              {tr('Cancel')}
            </button>
          </>
        ) : (
          <button type="button" className="btn primary" disabled={locked} onClick={() => ask(true)}>
            {button}
          </button>
        )}
      </SettingsFoot>
    </section>
  )
}

export function RemoveMember({ id }: { id: string }) {
  const { g, me, now, status, busy, go, move, decide } = useClub()
  const chosen = player(g, id)
  if (!chosen || id === me) return <Gone title={tr('Choose another active member.')} />
  if (chosen.retired)
    return <Gone title={tr('{0}’s signed out on every device now. Old results stay.', chosen.name)} />
  const why = removalBlock(g, now, id)
  const label = tr('Remove {0}', chosen.name)
  const note = tr(
    '{0} is signed out straight away and can’t come back without a new invite.',
    chosen.name,
  )
  return (
    <section className="setting-series">
      <PersonLine p={chosen} />
      <SettingTitle label={why ? tr('Not just yet.') : tr('Remove {0} from the squad', chosen.name)}>
        {!why
          ? note
          : why.kind === 'cup'
            ? tr('Finish or close the active Cup before changing its roster.')
            : tr('Get it agreed, or settle it yourself. Then you can remove {0}.', chosen.name)}
      </SettingTitle>
      {why && (
        <button
          className="btn primary"
          onClick={() => go(why.kind === 'cup' ? 'cups' : 'match/' + why.id)}
        >
          {why.kind === 'cup' ? tr('See the Cup') : tr('Check the score')}
        </button>
      )}
      <Leaving
        label={tr('What goes')}
        lines={[
          tr('Their way in, on every device'),
          tr('Their place in upcoming matches'),
          tr('Their photo and catchphrases'),
        ]}
      />
      <Leaving
        label={tr('What stays')}
        lines={[tr('Their name and old results'), tr('Everyone else’s numbers')]}
      />
      <SettingsFoot>
        {!why && (
          <button
            className="btn negative"
            disabled={busy || status === 'offline'}
            onClick={async () => {
              if (await decide(label, note))
                await move({ type: 'retire', player: id }, tr('Player removed'))
            }}
          >
            {label}
          </button>
        )}
        <button className="btn soft" onClick={() => go('admin/members')}>
          {tr('Keep {0}', chosen.name)}
        </button>
      </SettingsFoot>
    </section>
  )
}
