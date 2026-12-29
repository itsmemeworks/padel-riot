import {
  Flag,
  ShieldCheck,
  ShieldOff,
  ChevronLeft,
  CameraOff,
  PauseCircle,
  LifeBuoy,
} from 'lucide-react'
import { QuestionBox } from './Decision'
import { useState, type ReactNode } from 'react'
import { SettingLine, SettingTitle, SettingsFoot } from './SettingList'
import { useClub } from './context'
import { tr, phrase } from './language'
import { cloud } from './edition'
import { name, player, type Player, type Game } from './display'
import { PlayerLink } from './PlayerLink'
import { when } from './Devices'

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
  const { demo, go } = useClub()
  return cloud && !demo ? (
    <button type="button" className="plain" onClick={() => go('support')}>
      {tr('Contact Padel Riot privately')}
    </button>
  ) : (
    <small>{tr('Contact your host to report the organiser.')}</small>
  )
}
export function MemberSafety({ person: p }: { person: Player }) {
  const { go, me } = useClub()
  if (me === p.id || p.retired) return null
  return (
    <button type="button" className="q-text member-safety" onClick={() => go('squad/safety/' + p.id)}>
      <ShieldCheck aria-hidden size={19} />
      {tr('Block or report')}
    </button>
  )
}

function SafetyPage({ title, children }: { title: string; children: ReactNode }) {
  const { back } = useClub()
  return (
    <div className="safety-centre setting-series">
      <div className="settings-back">
        <button className="icon-btn" onClick={back} aria-label={tr('Back')}>
          <ChevronLeft aria-hidden />
        </button>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  )
}

function SafeHead({ p }: { p: Player }) {
  return (
    <div className="safe-face">
      <PlayerLink id={p.id} size={80} both />
    </div>
  )
}

function Missing() {
  const { go } = useClub()
  return (
    <SafetyPage title={tr('Safety')}>
      <SettingTitle label={tr('No longer available')} />
      <button className="btn soft" onClick={() => go('squad')}>
        {tr('Back to the squad')}
      </button>
    </SafetyPage>
  )
}

function Block({ p, after }: { p: Player; after?: boolean }) {
  const { decide, g, me, move, busy, status } = useClub()
  const blocked = !!player(g, me)?.blocked?.includes(p.id)
  const w = name(g, p.id)
  const label = blocked ? tr('Unblock {0}', w) : after ? tr('Block {0} too', w) : tr('Block {0}', w)
  const note = blocked
    ? tr('See each other’s messages and photos again, old ones too')
    : tr('Hides messages, reactions and photos both ways. {0} isn’t told.', w)
  return (
    <button
      className={'safe-action' + (blocked ? '' : ' is-risk')}
      disabled={busy || status === 'offline'}
      onClick={async () => {
        if (
          blocked ||
          (await decide(
            tr('Block {0}', w),
            {
              title: tr('Block {0}?', w),
              detail: tr(
                'Hide chat, reactions and photos both ways. You still share matches and scores.',
              ),
            },
            true,
          ))
        )
          await move({ type: 'block', blocked: !blocked, player: p.id })
      }}
    >
      <ShieldOff aria-hidden />
      <span>
        <b>{label}</b>
        <small>{note}</small>
      </span>
    </button>
  )
}
function Moderate({ person: p }: { person: Player }) {
  const { decide, g, move, busy, status, admin, me } = useClub()
  if (p.id === me || !admin || p.retired) return null
  const locked = busy || status === 'offline'
  const w = name(g, p.id)
  return (
    <>
      <button
        className={'safe-action' + (p.limited ? '' : ' is-risk')}
        disabled={locked}
        onClick={async () => {
          if (
            p.limited ||
            (await decide(
              tr('Pause posting'),
              {
                title: tr('Pause {0}’s posting?', w),
                detail: tr('Clears the photo and phrases. {0} can still play and score.', w),
              },
              true,
            ))
          )
            await move({ type: 'restrict', player: p.id, limited: !p.limited })
        }}
      >
        <PauseCircle aria-hidden />
        <span>
          <b>{p.limited ? tr('Let {0} post', w) : tr('Pause posting')}</b>
          <small>
            {p.limited
              ? tr('The cleared photo and phrases won’t come back')
              : tr('Clears the photo and phrases. {0} can still play and score.', w)}
          </small>
        </span>
      </button>
      {p.photo && (
        <button
          className="safe-action is-risk"
          disabled={locked}
          onClick={async () => {
            if (
              await decide(
                tr('Remove the photo'),
                {
                  title: tr('Remove {0}’s photo?', w),
                  detail: tr(
                    'It goes for everyone and can’t be brought back. {0} can add another one.',
                    w,
                  ),
                },
                true,
              )
            )
              await move({ type: 'hidePhoto', player: p.id })
          }}
        >
          <CameraOff aria-hidden />
          <span>
            <b>{tr('Remove the photo')}</b>
            <small>{tr('{0} can add another', w)}</small>
          </span>
        </button>
      )}
    </>
  )
}

export function Safety({ id }: { id: string }) {
  const { g, me, admin, demo } = useClub()
  const p = player(g, id)
  if (!p || me === id || p.retired) return <Missing />
  const w = name(g, id)
  const target = id === g.owner
  const owner = name(g, g.owner)
  const to = tr('Goes to {0}, who runs the squad', owner)
  return (
    <SafetyPage title={tr('Safety')}>
      <SafeHead p={p} />
      <div className="settings-box">
        <Block p={p} />
        {admin ? (
          <Moderate person={p} />
        ) : target ? (
          <SettingLine
            item={{
              key: 'host',
              label: cloud && !demo ? tr('Report {0} to Padel Riot', w) : tr('Report the organiser'),
              Icon: Flag,
              to: 'squad/report-organiser',
            }}
          />
        ) : (
          <>
            <SettingLine
              item={{
                key: 'profile',
                label: tr('Report {0}', w),
                note: to,
                Icon: Flag,
                to: 'squad/report/' + id + '/profile',
              }}
            />
            {p.photo && (
              <SettingLine
                item={{
                  key: 'photo',
                  label: tr('Report {0}’s photo', w),
                  note: to,
                  Icon: Flag,
                  to: 'squad/report/' + id + '/photo',
                }}
              />
            )}
          </>
        )}
        {cloud && !demo && (
          <SettingLine
            item={{
              key: 'support',
              to: 'support',
              Icon: LifeBuoy,
              label: tr('Ask Padel Riot for help'),
              note: tr('Private, for anything you shouldn’t handle alone'),
            }}
          />
        )}
      </div>
      <section className="settings-box switch-notes">
        <h2>{tr('Who finds out')}</h2>
        <ul>
          <li>{tr('If you block {0}, nobody. {0} isn’t told.', w)}</li>
          {admin ? (
            <>
              <li>{tr('Reports come to you. You see who sent them, and {0} doesn’t.', w)}</li>
              <li>{tr('If you pause posting, {0} sees that you did.', w)}</li>
            </>
          ) : target ? (
            <li>
              {cloud && !demo
                ? tr('If you report {0}, only our support team.', w)
                : tr('Contact your host to report the organiser.')}
            </li>
          ) : (
            <li>{tr('If you report {0}, only {1}. {1} sees your name, and {0} doesn’t.', w, owner)}</li>
          )}
          <li>{tr('Nothing ever shows on {0}’s profile.', w)}</li>
        </ul>
      </section>
      <small>{tr('If somebody’s in danger, call your local emergency number first.')}</small>
    </SafetyPage>
  )
}
export function PostFlag({ m, id, by }: { m: Game; id: string; by: string }) {
  const { go, g, me, admin } = useClub()
  if (me === by || admin) return null
  return (
    <button
      className="chat-erase"
      aria-label={tr('Report message')}
      onClick={() => go(by === g.owner ? 'squad/report-organiser' : 'chat/' + m.id + '/report/' + id)}
    >
      <Flag size={15} />
    </button>
  )
}

export function Report({
  id,
  m,
  post,
  photo,
  behind,
}: {
  id: string
  m?: Game
  post?: string
  photo?: boolean
  behind?: ReactNode
}) {
  const { g, busy, status, admin, demo, me, go, back, move } = useClub()
  // A block removes the message from the next board. The acknowledgement
  // needs its author's ID for Unblock, never a saved copy of the message.
  const [state, set] = useState<'fresh' | 'failed' | { reported: string }>('fresh')
  const message = m?.messages?.find((a) => a.id === post)
  const who = typeof state === 'object' ? state.reported : (message?.by ?? id)
  const p = player(g, who)
  if (!p || admin || who === me || p.retired) return <Missing />
  const w = name(g, who)
  const organiser = name(g, g.owner)
  if (behind && m && message && state === 'fresh') {
    const host = who === g.owner
    const contact = cloud && !demo
    const aboutHost = contact
      ? tr(
          'Reports normally go to {0}. As this is about {0}, it goes to the people who run the service.',
          organiser,
        )
      : tr('Contact your host to report the organiser.')
    const onDecision = async (yes: boolean) => {
      if (!yes) return back()
      if (host) return go(contact ? 'support/organiser' : 'account/host')
      if (busy || status === 'offline') return
      const result = await move({ type: 'reportPost', game: m.id, message: message.id })
      set(result ? { reported: who } : 'failed')
    }
    return (
      <>
        {behind}
        <QuestionBox
          prompt={{
            action: host ? (contact ? tr('Contact Padel Riot') : tr('Your server')) : tr('Report it'),
            message: host
              ? tr('Report the organiser?') + ' ' + aboutHost
              : tr('Report this message?') +
                ' ' +
                tr(
                  '{0} will see the message and that you reported it. {1} won’t be told.',
                  organiser,
                  w,
                ),
            destructive: !host,
            cancel: tr('Leave it'),
            layout: 'compact',
          }}
          locked={!host && (busy || status === 'offline')}
          done={(value) => void onDecision(value)}
        />
      </>
    )
  }
  if (who === g.owner) {
    const contact = cloud && !demo
    return (
      <SafetyPage title={tr('Report the organiser')}>
        <SafeHead p={p} />
        <SettingTitle
          label={contact ? tr('Tell Padel Riot') : tr('Contact your host to report the organiser.')}
        >
          {tr('Please don’t put it in the squad chat. Everyone can read that.')}
        </SettingTitle>
        <SettingsFoot>
          <button
            type="button"
            className="btn primary"
            onClick={() => go(contact ? 'support/organiser' : 'account/host')}
          >
            {contact ? tr('Write to support') : tr('Your server')}
          </button>
          <button className="btn soft" onClick={back}>
            {tr('Cancel')}
          </button>
        </SettingsFoot>
      </SafetyPage>
    )
  }
  if (typeof state === 'object')
    return (
      <SafetyPage title={tr('Safety')}>
        <SettingTitle label={tr('Report sent')}>
          {tr('{0} sees your name on it. {1} doesn’t.', organiser, w)}
        </SettingTitle>
        <div className="settings-box">
          <Block p={p} after />
        </div>
        <button className="btn primary" onClick={() => go('squad')}>
          {tr('Back to the squad')}
        </button>
      </SafetyPage>
    )
  if ((photo && !p.photo) || (m && !message) || (!m && post)) return <Missing />
  return (
    <SafetyPage title={tr('Report {0}', w)}>
      <SafeHead p={p} />
      {message ? (
        <blockquote className="settings-box quote-report">{message.text}</blockquote>
      ) : (
        <p>
          {photo
            ? tr('The organiser can check their current photo.')
            : tr('The whole profile, not one message')}
        </p>
      )}
      <SettingTitle label={tr('Goes to {0}', organiser)}>
        {tr('{0} sees your name on it. {1} doesn’t.', organiser, w)}
      </SettingTitle>
      <p>{tr('You can have up to eight reports open at once.')}</p>
      {state === 'failed' && (
        <div className="settings-box switch-notes">
          <p role="alert">{tr('Check your signal or ask your organiser to review any open reports.')}</p>
          <Escalate />
        </div>
      )}
      <SettingsFoot>
        <button
          type="button"
          className="btn primary"
          disabled={busy || status === 'offline'}
          onClick={async () => {
            const result = await move(
              m && message
                ? { type: 'reportPost', game: m.id, message: message.id }
                : { type: 'reportMember', player: p.id, kind: photo ? 'photo' : 'profile' },
            )
            set(result ? { reported: who } : 'failed')
          }}
        >
          {tr('Send the report')}
        </button>
        <button className="btn soft" onClick={back}>
          {tr('Cancel')}
        </button>
      </SettingsFoot>
    </SafetyPage>
  )
}

export function Reports({ detail, selected }: { detail?: string; selected?: string }) {
  const { g, admin, move, busy, go, board, demo, status } = useClub()
  const [done, mark] = useState(false)
  if (!admin) return null
  const all = g.concerns ?? []
  const selectedReport = all.find((r) => r.id === selected)
  const reports = selectedReport ? [selectedReport, ...all.filter((r) => r !== selectedReport)] : all
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Reports')}>
        {tr(
          'Only you can see these. Looking at a report won’t remove a post or photo. The person who sent it gets a reply when you mark it as looked at.',
        )}
      </SettingTitle>
      {done && (
        <p className="report-review" role="status">
          {tr('Marked as looked at')}
        </p>
      )}
      <p>{tr('Reports disappear after 30 days.')}</p>
      {!reports.length && (
        <div className="settings-box switch-notes">
          <ShieldCheck aria-hidden />
          <h2>{tr('Nothing to review')}</h2>
        </div>
      )}
      {reports.map((r) => {
        const p = player(g, r.player)
        const m = g.games.find((a) => a.id === r.game && !a.cancelled)
        const post = m?.messages?.find((a) => a.id === r.post)
        const loaded = !!m && (demo || board.detail === m.id)
        return (
          <article key={r.id} className="settings-box report-card">
            <header>
              <small>{phrase('From {0}, {1}', <PlayerLink id={r.from} both />, when(r.at))}</small>
              <PlayerLink id={r.player} size={38} both />
            </header>
            {r.kind === 'message' ? (
              !m || !g.settings.chat || (loaded && !post) ? (
                <p>{tr('This message is no longer available.')}</p>
              ) : loaded ? (
                <>
                  <blockquote className="quote-report">{post?.text}</blockquote>
                  <button className="plain" onClick={() => go('chat/' + m.id + '/' + r.post)}>
                    {tr('See it in the chat')}
                  </button>
                </>
              ) : (
                <button
                  className="btn soft"
                  disabled={detail === m.id}
                  onClick={() => go('admin/reports/' + m.id)}
                >
                  {detail === m.id ? tr('Opening match…') : tr('Review message')}
                </button>
              )
            ) : (
              <p>
                {r.kind === 'profile'
                  ? tr('Report player')
                  : p?.photo
                    ? tr('The organiser can check their current photo.')
                    : tr('This photo is no longer available.')}
              </p>
            )}
            {p && <Moderate person={p} />}
            <button
              className="btn primary"
              disabled={busy || status === 'offline'}
              onClick={async () => {
                if (await move({ type: 'resolveReport', id: r.id })) mark(true)
              }}
            >
              {tr('Mark as looked at')}
            </button>
          </article>
        )
      })}
    </section>
  )
}
