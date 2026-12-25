import { useRef, useEffect, useState } from 'react'
import { Ban, Check, Copy, Mail, Repeat2, Share2, Smartphone, Users } from 'lucide-react'
import { Door, DoorTop } from './Door'
import { active, name, upcoming } from './display'
import { Avatar } from './ui'
import { useClub } from './context'
import { tr, locale } from './language'
import { deepUrl } from './api'
import { NightSheet } from './NightSheet'
import { NightCourt } from './NightCourt'
import { Row } from './FirstHome'
import { useWidth } from './useWidth'
import { liveEntry, standalone, sitePrefix } from './edition'
import { readSlate, writeSlate } from './pencil'
import { invitation } from './InviteTools'

export function InviteGate() {
  const { board, g, me, demo, base, go, dark, busy, send, holdInvite, invite, now, status } = useClub()
  const [mode, show] = useState<'share' | 'swap' | 'cancel'>()
  const [issue, issuing] = useState(false)
  const [error, fail] = useState('')
  const [fresh, stamp] = useState(0)
  const [copied, mark] = useState(false)
  const [context, remember] = useState('')
  const until = board.inviteUntil || 0
  const current = until > now && !demo
  const ticket = current && invite?.until === until ? invite : undefined
  const url = ticket ? deepUrl(g.id, ticket.kind, ticket.value) : ''
  const people = active(g)
  const cap = g.settings.capacity
  const full = !!cap && people.length >= cap
  const pending = board.pending.filter((p) => p.until > now)
  const first = pending[0]
  const soon = upcoming(g).find((m) => m.starts > now)
  const wide = useWidth(1080)
  const canShare = typeof navigator.share === 'function' && !wide
  const blocked = issue || busy || status === 'offline'
  const one = people.length === 1
  const hour = until
    ? new Date(until).toLocaleString(locale(), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: g.settings.timeZone,
      })
    : ''
  const end = until
    ? new Date(until).toLocaleString(locale(), {
        weekday: 'long',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: g.settings.timeZone,
      })
    : ''
  const day = soon
    ? new Date(soon.day + 'T12:00:00Z').toLocaleDateString(locale(), {
        weekday: 'long',
        timeZone: 'UTC',
      })
    : ''
  const subtitle = one
    ? tr('1 player so far')
    : soon
      ? tr('{0} players. Next match {1}.', people.length, day)
      : tr('{0} players', people.length)
  const headline = demo
    ? tr('This lot aren’t real.')
    : full
      ? tr('The squad’s full.')
      : ticket && one
        ? tr('Get them in here.')
        : tr('Who’s missing?')
  const detail = demo
    ? tr('Invites only work in a squad of your own. It takes a minute to start one.')
    : full
      ? tr(
          'All {0} places are taken, so nobody new can ask to join. Make room first. You can have up to 16.',
          cap,
        )
      : fresh === until && current
        ? tr('Here’s your new link. It works for 48 hours, and any older one has stopped.')
        : ticket
          ? tr('One link for everyone. Nobody’s in until you say so.')
          : current
            ? tr(
                'Your link still works. This device can’t show it again. Swap it if you need a new one.',
              )
            : tr('One link for everyone. It lasts 48 hours, and nobody’s in until you say so.')
  const message = invitation(g.name)
  const signature = JSON.stringify([until, pending.map((p) => p.id)])
  const latest = useRef(signature)
  latest.current = signature
  const who = first?.name ?? ''
  const many = pending.length > 1
  const list =
    pending
      .slice(0, 3)
      .map((p) => p.name)
      .join(', ') + (pending.length > 3 ? ' +' + (pending.length - 3) : '')
  const recording = mode === 'swap' || mode === 'cancel'
  const activeSheet = recording ? context === signature : !!mode
  function close() {
    show(undefined)
    fail('')
  }
  useEffect(() => {
    if ((recording && context !== signature) || (mode === 'share' && (!ticket || full))) {
      show(undefined)
      fail(tr('The invite changed. Check it before trying again.'))
    }
  }, [recording, context, signature, mode, ticket, full])
  useEffect(() => {
    if (!copied) return
    const hold = setTimeout(() => mark(false), 3200)
    return () => clearTimeout(hold)
  }, [copied])
  async function update(cancel = false) {
    if (blocked || (!cancel && full) || demo || (current && (!recording || latest.current !== context)))
      return
    issuing(true)
    fail('')
    try {
      const result = await send({ op: cancel ? 'cancel' : 'issue', kind: 'invite' })
      if (!result || (!cancel && !result.token)) {
        fail(
          cancel
            ? tr('Couldn’t cancel. Please try again.')
            : current
              ? tr('Couldn’t swap it. Your old link still works.')
              : tr('Couldn’t make an invite. Try again.'),
        )
        return
      }
      holdInvite(result.token)
      stamp(result.token?.until || 0)
      mark(false)
      close()
    } finally {
      issuing(false)
    }
  }
  function ask(action: 'cancel' | 'swap' | 'share') {
    if (issue) return
    fail('')
    remember(signature)
    show(action)
  }
  async function share(kind: 'url' | 'copy' | 'system' | 'email') {
    if (!url || full || blocked) return
    const text = message + '\n\n' + url
    const title = tr('Private squad invite') + ' · Padel Riot'
    try {
      if (kind === 'system') await navigator.share({ title, text: message, url })
      else if (kind === 'email')
        location.href =
          'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text)
      else {
        await navigator.clipboard.writeText(kind === 'url' ? url : text)
        mark(true)
      }
      writeSlate(board, { ...readSlate(board), sent: now })
      close()
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        fail(tr('Couldn’t share. Try another way.'))
    }
  }
  const preview = (
    <div className="entry-preview">
      {/* No bearer token in the poster or page. */}
      <strong>{tr('What lands in the group chat')}</strong>
      <div className="entry-message">
        <img src={sitePrefix + '/invite-preview.png'} alt={tr('Good mates. Bad losers.')} />
        <div>
          <p>{message}</p>
          <b>{tr('Your private link goes here')}</b>
        </div>
      </div>
    </div>
  )
  const devices = (
    <Row
      title={tr('Adding your own tablet or laptop?')}
      detail={tr('That needs a device link, not an invite')}
      to="devices"
      icon={Smartphone}
    />
  )
  return (
    <Door
      moment="five"
      kind="entry-door"
      embedded={wide}
      top={<DoorTop prefs={false} exit={'#' + base + '/squad'} label={tr('Invite players')} />}
    >
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-title">{headline}</h1>
          <p className="night-lead">{detail}</p>
        </div>
        {current && !full ? (
          <div className="door-court">
            <div className="entry-ticket" key={until}>
              <strong>{tr('{0} wants you in', name(g, me))}</strong>
              <h2 className="night-title">{g.name}</h2>
              <div className="entry-coins" aria-hidden>
                {people.slice(0, 8).map((p) => (
                  <Avatar key={p.id} p={p} size={42} decorative />
                ))}
                {people.length > 8 && <b>+{people.length - 8}</b>}
              </div>
              <b>{subtitle}</b>
              <footer>
                <small>{tr('Good until {0}', hour)}</small>
                <b>{tr('You approve')}</b>
              </footer>
            </div>
            {ticket && (
              <button disabled={blocked} className="btn soft" onClick={() => share('url')}>
                {copied ? <Check /> : <Copy />}
                {tr('Copy link')}
              </button>
            )}
          </div>
        ) : (
          <div className="door-court">
            <NightCourt
              moment="five"
              layout={full ? 'squad' : 'centre'}
              players={full ? people.slice(0, 10) : [null]}
              night={dark}
              inscription={g.name}
              turf="blue"
            />
          </div>
        )}
        <div className="door-form">
          {pending.length > 0 && !demo && (
            <section>
              <div className="first-between">
                <h2>{tr('At the gate')}</h2>
                <button className="plain" onClick={() => go('requests')}>
                  {tr('Review')}
                </button>
              </div>
              <div className="night-panel flush">
                {pending.map((p) => (
                  <Row
                    key={p.id}
                    art={<Avatar p={{ id: p.id, name: p.name }} decorative />}
                    title={full ? tr('{0}’s still waiting', p.name) : tr('{0} wants in', p.name)}
                    detail={
                      full
                        ? tr('There’s no room to let them in yet')
                        : new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' }).format(
                            -Math.max(0, Math.floor(24 - (p.until - now) / 3600000)),
                            'hour',
                          )
                    }
                    to="requests"
                  />
                ))}
              </div>
            </section>
          )}
          {wide && ticket && !full && preview}
          <div className="night-panel flush">
            {current && (
              <>
                {ticket && !full && (
                  <Row
                    icon={Repeat2}
                    title={tr('Swap it for a new link')}
                    detail={tr('The old one stops working')}
                    tap={() => ask('swap')}
                  />
                )}
                <Row
                  icon={Ban}
                  title={tr('Cancel the invite')}
                  detail={tr('Anyone still waiting is turned away')}
                  tap={() => ask('cancel')}
                />
              </>
            )}
            {devices}
          </div>
        </div>
        <div className="door-dock">
          {((error && !mode) || status === 'offline') && (
            <p role="alert">
              {status === 'offline' ? tr('You’re offline. Try again when you’re connected.') : error}
            </p>
          )}
          {copied && <p role="status">{tr('Copied. Paste it wherever they’ll see it.')}</p>}
          {demo ? (
            <a className="btn primary" href={standalone ? liveEntry : '#create'}>
              {tr('Start a real one')}
            </a>
          ) : full ? (
            <button className="btn primary" onClick={() => go('start/finish')}>
              {tr('Make more room')}
            </button>
          ) : ticket ? (
            <button className="btn primary" disabled={blocked} onClick={() => ask('share')}>
              <Share2 />
              {tr('Send the invite')}
            </button>
          ) : (
            <button
              className="btn primary"
              disabled={blocked}
              onClick={() => (current ? ask('swap') : update())}
            >
              <Users />
              {issue ? tr('Creating…') : current ? tr('Swap it for a new link') : tr('Make an invite')}
            </button>
          )}
        </div>
      </div>
      {activeSheet && mode === 'share' && ticket && (
        <NightSheet title={tr('Send the invite')} close={close}>
          <div className="entry-stack">
            {preview}
            <p>
              {g.settings.photos
                ? tr(
                    'Send it to people you know. Until {0}, anyone who has the link can see the squad’s photos and ask to join.',
                    end,
                  )
                : tr(
                    'Send it to people you know. Until {0}, anyone with the link can ask to join.',
                    end,
                  )}
            </p>
            {error && <p role="alert">{error}</p>}
            {canShare && (
              <button className="btn primary" disabled={blocked} onClick={() => share('system')}>
                <Share2 />
                {tr('Share invite')}
              </button>
            )}
            <button
              className={canShare ? 'btn soft' : 'btn primary'}
              disabled={blocked}
              onClick={() => share('copy')}
            >
              <Copy />
              {tr('Copy the message')}
            </button>
            <button className="btn soft" disabled={blocked} onClick={() => share('email')}>
              <Mail />
              {tr('Put it in an email')}
            </button>
          </div>
        </NightSheet>
      )}
      {activeSheet && recording && (
        <NightSheet
          title={mode === 'swap' ? tr('Swap this link for a new one?') : tr('Cancel the invite?')}
          close={() => {
            if (!issue) close()
          }}
        >
          <div className="entry-stack">
            <p>
              {mode === 'swap'
                ? first
                  ? many
                    ? tr(
                        'Anyone who hasn’t opened the old one yet will need the new one. People waiting keep their places.',
                      )
                    : tr(
                        'Anyone who hasn’t opened the old one yet will need the new one. {0} keeps their place at the gate.',
                        who,
                      )
                  : tr('Anyone who hasn’t opened the old one yet will need the new one.')
                : first
                  ? many
                    ? tr('The link stops working for everyone. These requests go too: {0}.', list)
                    : tr(
                        'The link stops working for everyone, and {0}’s request goes too. You can make another whenever you like.',
                        who,
                      )
                  : tr('The link stops working for everyone. You can make another whenever you like.')}
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="entry-options">
              <button data-focus-first="" className="btn soft" onClick={close} disabled={issue}>
                {mode === 'swap' ? tr('Keep this one') : tr('Keep the invite')}
              </button>
              {mode === 'cancel' && first && (
                <button className="btn soft" disabled={issue} onClick={() => go('requests')}>
                  {many ? tr('Review requests') : tr('Look at {0} first', who)}
                </button>
              )}
              <button
                className="btn entry-danger"
                onClick={() => update(mode === 'cancel')}
                disabled={blocked}
              >
                {mode === 'swap'
                  ? tr('Stop the old link')
                  : !first
                    ? tr('Cancel the invite')
                    : many
                      ? tr('Cancel and turn everyone away')
                      : tr('Cancel it and turn {0} away', who)}
              </button>
            </div>
          </div>
        </NightSheet>
      )}
    </Door>
  )
}
