import { Invitation } from './Joining'
import { ThemeSwitch, useTheme } from './Theme'
import { stepView } from './Plan'
import { useLanguage, problemText, locale, LanguagePicker, tr, phrase } from './language'
import { useEffect, useState, useRef, useCallback, type FormEvent, type ReactNode } from 'react'
import { Clock3, KeyRound, LockKeyhole, Play, Plus, ShieldCheck, Users } from 'lucide-react'
import { type Board } from './display.js'
import { type Lobby, type Reply, parseSecret } from '../shared/protocol.js'
import { Demo } from './Demo'
import { InstallGuide } from './InstallGuide'
import { CreateSquad, RecoveryStep } from './Setup'
import { FeatureTour } from './Highlights'
import { cloud, standalone } from './edition'
import { OfflineSchedule } from './OfflineSchedule'
import { forgetSchedule, lastSchedule, saveSchedule, scheduleKey } from './offline'
import { active, name } from './display.js'
import { Brand, Share } from './ui.js'
import { deepUrl, Problem, request } from './api'
import { goto, replaceRoute } from './navigation'
import Club from './Club'
import { readClub } from './history'
import type { Run } from './context'

export default function App({ route }: { route: string }) {
  const [kind, id] = route.split('/')
  const lang = useLanguage()
  useEffect(() => {
    if (standalone || !('serviceWorker' in navigator)) return
    let active = true
    const prepare = async () => {
      const worker = (await navigator.serviceWorker.ready).active
      if (active && kind === 's') worker?.postMessage('riot-offline')
    }
    const register = async () => {
      try {
        await navigator.serviceWorker.register('/alerts.js?lang=' + lang)
        await prepare()
      } catch {
        /* A previous worker may still serve the schedule offline. */
      }
    }
    const warm = () => {
      void prepare().catch(() => {})
    }
    void register()
    navigator.serviceWorker.addEventListener('controllerchange', warm)
    window.addEventListener('online', register)
    return () => {
      active = false
      window.removeEventListener('online', register)
      navigator.serviceWorker.removeEventListener('controllerchange', warm)
    }
  }, [lang, kind])
  useEffect(() => {
    window.dispatchEvent(new Event('riot:opened'))
  }, [])
  useEffect(() => {
    if (kind === 'demo') stepView('demo')
  }, [kind])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const receive = (e: MessageEvent) => {
      if (e.data?.action === 'riot-open' && /^#s\/[a-f0-9-]{36}\//.test(e.data?.hash)) goto(e.data.hash)
    }
    navigator.serviceWorker.addEventListener('message', receive)
    return () => navigator.serviceWorker.removeEventListener('message', receive)
  }, [])
  if (kind === 'join') return <Invitation key={route} route={route} />
  if (kind === 'install') return <InstallGuide practice={route === 'install/practice'} />
  if (kind === 'demo') return <Demo path={route.slice(5)} />
  if (kind === 's' && /^[a-f0-9-]{36}$/.test(id || ''))
    return <Live key={id} id={id} path={route.split('/').slice(2).join('/')} />
  return <Launcher key={route} route={route} />
}
export function Gateway({ children }: { children: ReactNode }) {
  return (
    <main className={useTheme() ? 'entry app' : 'entry app day'}>
      <header>
        <Brand />
        <ThemeSwitch />
        <LanguagePicker />
        <a className="btn soft compact" href="#demo">
          <Play />
          {tr('Demo')}
        </a>
      </header>
      <div className="entry-card stack">{children}</div>
    </main>
  )
}
let sensitive: { id: string; url: string; reminder?: string } | undefined
function Launcher({ route }: { route: string }) {
  const [lobby, setLobby] = useState<Lobby>(),
    [link, setLink] = useState(
      route.startsWith('setup/') ? '#' + route : parseSecret('#' + route) ? '#' + route : '',
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [tries, retry] = useState(0),
    [disconnected, disconnect] = useState(false)
  useEffect(() => {
    if (!disconnected) return
    const again = () => {
      if (!document.hidden) retry((x) => x + 1)
    }
    window.addEventListener('online', again)
    window.addEventListener('pageshow', again)
    document.addEventListener('visibilitychange', again)
    return () => {
      window.removeEventListener('online', again)
      window.removeEventListener('pageshow', again)
      document.removeEventListener('visibilitychange', again)
    }
  }, [disconnected])
  const deep = parseSecret(link)
  const setup = link.match(/#setup\/([A-Za-z0-9_-]{43})/)?.[1]
  const single = lobby?.installation
  const fresh = (route === 'create' || route === 'start') && (single === 'ready' || single === 'missing')
  useEffect(() => {
    window.scrollTo(0, 0)
    if (route === 'create') stepView('start')
    const ctl = new AbortController()
    let backoff: number | undefined
    request(undefined, '', ctl.signal)
      .then((r) => {
        if (ctl.signal.aborted) return
        disconnect(false)
        if (tries) setError('')
        const saved = lastSchedule()
        if (saved && r.lobby && !r.lobby.groups.some((g) => !g.pending && g.id === saved.id))
          forgetSchedule(saved.id)
        if (route === 'start' && r.lobby?.groups.length === 1) {
          replaceRoute('s/' + r.lobby.groups[0].id)
          return
        }
        setLobby(r.lobby)
      })
      .catch((e) => {
        if (ctl.signal.aborted) return
        const offline = e instanceof Problem && e.code === 'network'
        disconnect(offline)
        setError(problemText(e.message))
        // An online event can arrive before this host is reachable, or before
        // the event listener mounts. Only retry the read, never a submission.
        if (offline && (route === 'app' || route === 'start')) {
          backoff = window.setTimeout(
            () => {
              if (!document.hidden) retry((x) => x + 1)
            },
            Math.min(30000, 1000 * 2 ** Math.min(tries, 5)),
          )
        }
      })
    return () => {
      ctl.abort()
      window.clearTimeout(backoff)
    }
  }, [route, tries])
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (deep) {
        const r = await request(
          {
            op: deep.kind,
            group: deep.group,
            token: deep.token,
          },
          '?sync=2',
        )
        if (r.token)
          sensitive = {
            id: deep.group,
            reminder: r.token.reminder,
            url: deepUrl(deep.group, 'recovery', r.token.value),
          }
        // A returning organiser needs the replacement key, not another setup or invite.
        replaceRoute('s/' + deep.group)
      } else setError(tr('Paste the entire invite, setup or device link.'))
    } catch (e) {
      setError(problemText((e as Error).message))
    } finally {
      setBusy(false)
    }
  }
  if (disconnected && (route === 'app' || route === 'start'))
    return <OfflineSchedule retry={() => retry((x) => x + 1)} />
  if (single === 'database' || single === 'wrong-database' || single === 'unavailable') {
    return (
      <Gateway>
        <div className="label">
          <LockKeyhole />
          {tr('Cloudflare setup')}
        </div>
        <h1>
          {single === 'database'
            ? tr('Connect your database.')
            : single === 'wrong-database'
              ? tr('Choose an empty database.')
              : tr('Check the connection.')}
        </h1>
        <p>
          {single === 'database'
            ? tr('The app is online. Connect a new D1 database to store this squad’s matches.')
            : single === 'wrong-database'
              ? tr(
                  'This database belongs to another project or a newer version. Nothing was changed. Use a new, empty D1 database for this installation.',
                )
              : tr(
                  'We couldn’t open storage just now. Check the D1 connection and retry before changing anything.',
                )}
        </p>
        <p>
          {phrase(
            'In your Pages project, open {0}. Add a D1 database with the variable name {1}, choose the database and save. Deploy the same ZIP again to apply the connection.',
            <b>{tr('Settings → Bindings')}</b>,
            <b>DB</b>,
          )}
        </p>
        <a
          href="https://dash.cloudflare.com/?to=/:account/workers-and-pages"
          rel="noreferrer"
          target="_blank"
          className="btn soft"
        >
          {tr('Open Cloudflare')}
        </a>
        <button className="btn primary" onClick={() => location.reload()}>
          {tr('Check connection')}
        </button>
      </Gateway>
    )
  }
  if (
    lobby &&
    !deep &&
    ((setup && single !== 'claimed' && single !== 'missing') ||
      (route === 'create' && lobby.operator) ||
      fresh)
  ) {
    return (
      <CreateSquad
        initialCode={setup}
        missing={single === 'missing'}
        canReport={lobby.canReport}
        check={
          single
            ? async (setup) => {
                const result = await request({ op: 'verifySetup', setup })
                if (!result.verified) throw Error(tr('Couldn’t confirm the setup code. Try again.'))
              }
            : undefined
        }
        onCreate={async (club, code, shareUsage) => {
          const r = await request({ op: 'create', data: { ...club, setup: code }, shareUsage })
          const id = r.board!.group.id
          sensitive = { id, reminder: r.token!.reminder, url: deepUrl(id, 'recovery', r.token!.value) }
          replaceRoute('s/' + id + '/welcome')
        }}
      />
    )
  }
  const heading = deep
    ? {
        join: tr('Join the squad'),
        device: tr('Link this device'),
        recover: tr('Recover access'),
      }[deep.kind]
    : route === 'create'
      ? single === 'claimed'
        ? tr('Open your squad')
        : tr('Set up a squad')
      : tr('Your clubhouses')
  return (
    <Gateway>
      <div className="label">
        <LockKeyhole /> {tr('Members only')}
      </div>
      <h1>{heading}</h1>
      {!lobby && !error && <p role="status">{tr('Checking this device…')}</p>}
      {lobby && (
        <>
          {!deep &&
            lobby.groups.map((g) => (
              <a className="link-row" key={g.id} href={'#s/' + g.id}>
                <Users />
                {g.name}
                <small>{g.pending ? tr('Waiting') : tr('Open')}</small>
              </a>
            ))}
          <form className="stack" onSubmit={submit}>
            {!deep ? (
              <>
                <p>
                  {single === 'claimed'
                    ? tr(
                        'Your clubhouse is ready. Open a private invite or a device link from a player who is already signed in.',
                      )
                    : route === 'create'
                      ? tr('Use the setup link from your host to start a squad, or try a practice run.')
                      : tr('Paste your invitation, device link or private recovery link.')}
                </p>
                <label>
                  {tr('Private link')}
                  <textarea
                    autoComplete="off"
                    rows={2}
                    placeholder={tr('Paste the full link or invite message')}
                    value={link}
                    onChange={(e) => {
                      const value = e.target.value
                      const parsed = parseSecret(value)
                      if (parsed?.kind === 'join')
                        replaceRoute('join/' + parsed.group + '/' + parsed.token)
                      else setLink(value)
                    }}
                  />
                </label>
                <details className="returning">
                  <summary>{tr('I’ve played here before')}</summary>
                  <p>
                    {tr(
                      'On a device where you’re signed in, open My devices and choose Link another device. Paste that link above.',
                    )}
                  </p>
                  <p>
                    {tr(
                      'Lost every device? Paste your private recovery link or ask your organiser for a one-time link.',
                    )}
                  </p>
                </details>
                {cloud && (
                  <a className="plain align-start" href="#help">
                    {tr('Help without signing in')}
                  </a>
                )}
              </>
            ) : (
              <div className="hint">
                <ShieldCheck />
                {deep.kind === 'device'
                  ? tr(
                      'Only link a device you trust. This signs you in to your existing player profile.',
                    )
                  : tr(
                      'Recovery signs you out everywhere else and replaces your private link. Continue only for your own profile.',
                    )}
              </div>
            )}
            {(deep || link) && (
              <button className="btn primary" disabled={busy}>
                {busy
                  ? tr('One moment…')
                  : deep?.kind === 'recover'
                    ? tr('Recover access')
                    : deep?.kind === 'device'
                      ? tr('Link this device')
                      : tr('Check link')}
              </button>
            )}
            {!deep && !link && (lobby.operator || single === 'ready' || single === 'missing') && (
              <a className="btn primary" href="#create">
                <Plus />
                {single ? tr('Set up your squad') : tr('Create a squad')}
              </a>
            )}
            {deep && (
              <a href="#app" className="btn soft" onClick={() => setLink('')}>
                {tr('Back to clubhouses')}
              </a>
            )}
          </form>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {error && !lobby && (
        <button
          className="btn soft"
          onClick={() => {
            setError('')
            retry(tries + 1)
          }}
        >
          {tr('Reconnect')}
        </button>
      )}
      {route === 'create' && !deep && !single && (
        <a className="btn soft" href="#demo/setup">
          {tr('Try organiser setup')}
        </a>
      )}
      {!deep && (
        <a className="plain" href="#demo">
          {tr('Try the demo')}
        </a>
      )}
    </Gateway>
  )
}
function Live({ id, path }: { id: string; path: string }) {
  const [returning] = useState(path === 'rejoin')
  const [board, setBoard] = useState<Board>(),
    [waiting, setWait] = useState<Reply['waiting']>(),
    [bad, denied] = useState(false)
  const [online, connection] = useState(true),
    [retry, bump] = useState(0),
    [, setTick] = useState(0)
  const [recovery, setRecovery] = useState(() => (sensitive?.id === id ? sensitive : undefined))
  const ref = useRef<Board | undefined>(undefined),
    delta = useRef(0)
  // Opening a profile from a fixture keeps the underlying match and any unsent draft
  // available. A direct profile link never requests a match.
  const focus = path.startsWith('player/')
    ? board?.detail
    : /^(?:match|chat|receipts|edit)\/([a-f0-9-]{36})(?:\/|$)/.exec(path)?.[1]
  const currentFocus = useRef(focus)
  currentFocus.current = focus
  const [loading, loaded] = useState<[number, number]>()
  const refreshAll = useRef(false)
  const blocked = useRef(false)
  const [disconnected, disconnect] = useState(!navigator.onLine)
  const revoked = useCallback(() => {
    blocked.current = true
    forgetSchedule(id)
    denied(true)
  }, [id])
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== scheduleKey || !e.oldValue || e.newValue !== null) return
      try {
        if (JSON.parse(e.oldValue).id === id) revoked()
      } catch {
        /* Discard an unreadable entry. */
      }
    }
    function lost() {
      disconnect(true)
    }
    window.addEventListener('offline', lost)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('offline', lost)
      window.removeEventListener('storage', onStorage)
    }
  }, [id, revoked])
  const receive = useCallback(
    (r: Reply, before?: Board) => {
      if (blocked.current) return
      disconnect(false)
      if (
        r.board &&
        r.board.detail === currentFocus.current &&
        // A restored database can legitimately move the revision backwards.
        // Accept only a full reload with no intervening, newer client update.
        (r.board.revision >= (ref.current?.revision || 0) ||
          (r.sync?.after === 0 && before === ref.current))
      ) {
        loaded(undefined)
        refreshAll.current = false
        delta.current = r.board.now - Date.now()
        ref.current = r.board
        saveSchedule(r.board)
        setBoard(r.board)
        setWait(undefined)
      } else if (!ref.current && r.waiting) {
        forgetSchedule(id)
        setWait(r.waiting)
      }
      connection(true)
    },
    [id],
  )
  useEffect(() => {
    sensitive = undefined
    const step = setInterval(() => setTick((v) => v + 1), 15000)
    return () => clearInterval(step)
  }, [])
  useEffect(() => {
    let live = true,
      fail = 0,
      next: ReturnType<typeof setTimeout> | undefined
    let ctl = new AbortController()
    async function poll(wait = false) {
      if (!live || document.hidden) return
      const signal = ctl.signal
      try {
        const before = ref.current
        const r = await readClub(
          id,
          refreshAll.current ? undefined : before,
          focus,
          wait,
          signal,
          Date.now() + delta.current,
          undefined,
          (n, total) => {
            if (!signal.aborted && live && !ref.current) loaded([n, total])
          },
        )
        if (!live || signal.aborted) return
        if (
          r.unchanged &&
          ref.current?.group.games.some((m) => m.picked && m.starts <= Date.now() + delta.current)
        ) {
          const reveal = await readClub(
            id,
            ref.current,
            focus,
            false,
            signal,
            Date.now() + delta.current,
          )
          if (live && !signal.aborted) receive(reveal)
        } else receive(r, before)
        fail = 0
        if (!signal.aborted && live) next = setTimeout(() => poll(true), r.waiting ? 1850 : 130)
      } catch (e) {
        if (!live || signal.aborted) return
        if (e instanceof Problem && e.code === 'access') {
          revoked()
          return
        }
        if (e instanceof Problem && e.code === 'history') refreshAll.current = true
        connection(false)
        next = setTimeout(() => poll(), Math.min(15000, 1200 * 2 ** fail++))
      }
    }
    const restart = () => {
      clearTimeout(next)
      ctl.abort()
      ctl = new AbortController()
      void poll()
    }
    window.addEventListener('online', restart)
    window.addEventListener('pageshow', restart)
    document.addEventListener('visibilitychange', restart)
    void poll()
    return () => {
      live = false
      ctl.abort()
      clearTimeout(next)
      window.removeEventListener('online', restart)
      window.removeEventListener('pageshow', restart)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [id, focus, retry, receive, revoked])
  const run: Run = async (body) => {
    try {
      const r = await request(
        {
          ...body,
          group: id,
          revision: body.op === 'action' ? ref.current?.revision : undefined,
        },
        body.op === 'action' && (body.action as { type?: string })?.type === 'style'
          ? '?sync=2&kit=' + id
          : '?sync=2',
      )
      if (r.signedOut) {
        blocked.current = true
        forgetSchedule(id)
        goto('app')
        return r
      }
      // A failed refresh must never turn a successful write into a retry of
      // a booking, a message or a draw.
      try {
        receive(
          await readClub(
            id,
            ref.current,
            currentFocus.current,
            false,
            undefined,
            Date.now() + delta.current,
          ),
        )
      } catch (e) {
        if (e instanceof Problem && e.code === 'access') revoked()
        else {
          connection(false)
          refreshAll.current = true
          bump((x) => x + 1)
        }
      }
      if (r.token?.kind === 'recovery')
        setRecovery({ id, reminder: r.token.reminder, url: deepUrl(id, 'recovery', r.token.value) })
      return r
    } catch (e) {
      if (e instanceof Problem && e.code === 'access') revoked()
      else bump((x) => x + 1)
      throw e
    }
  }
  useEffect(() => {
    if (path === 'rejoin' && (waiting || board)) replaceRoute('s/' + id + (waiting ? '/start' : ''))
  }, [id, path, waiting, board])
  if (bad)
    return (
      <Gateway>
        <h1>{tr('Access has ended')}</h1>
        <p>
          {tr(
            'This device may have been signed out, or your request was declined or expired. Ask your organiser for a fresh invite or use a device link.',
          )}
        </p>
        <a className="btn primary" href="#app">
          {tr('Your clubhouses')}
        </a>
      </Gateway>
    )
  if ((disconnected || (!online && !board)) && !waiting)
    return <OfflineSchedule id={id} retry={() => bump((x) => x + 1)} />
  if (!board)
    return (
      <Gateway>
        {waiting ? (
          <>
            <div className="label">
              <Clock3 /> {tr('Waiting for approval')}
            </div>
            <h1>{phrase('Almost in, {0}.', waiting.name)}</h1>
            {returning && <p role="status">{tr('You already have a request awaiting approval.')}</p>}
            <p>{tr('The squad opens automatically once you’re approved.')}</p>
            <details className="join-check-code">
              <summary>{tr('Show my code')}</summary>
              <p>{tr('Send this code privately to the organiser. Never put it in the group chat.')}</p>
              <strong className="big-code">{waiting.code}</strong>
              <Share copy label={tr('Copy code')} text={waiting.code} />
            </details>
            <small>{phrase('Valid until {0}', new Date(waiting.until).toLocaleString(locale()))}</small>
            <button
              className="btn soft"
              onClick={() => run({ op: 'leave' }).catch(() => connection(false))}
            >
              {tr('Withdraw request')}
            </button>
            <FeatureTour start={1} />
          </>
        ) : (
          <div className="stack" role="status">
            {loading ? (
              <>
                <b>{tr('Loading your match history')}</b>
                <progress className="history-progress" value={loading[0]} max={loading[1]} />
                <small>
                  {phrase(
                    '{0} of {1} matches',
                    loading[0].toLocaleString(locale()),
                    loading[1].toLocaleString(locale()),
                  )}
                </small>
              </>
            ) : (
              <p>{tr('Opening your clubhouse…')}</p>
            )}
          </div>
        )}
        {!online && (
          <button className="btn soft" onClick={() => bump((x) => x + 1)}>
            {tr('Offline · Retry')}
          </button>
        )}
      </Gateway>
    )
  const revisit = path === 'save-link'
  const saved = async () => {
    if (recovery?.reminder) await run({ op: 'savedRecovery', stamp: recovery.reminder })
  }
  if ((path === 'welcome' || revisit) && board.me === board.group.owner)
    return (
      <RecoveryStep
        club={{
          name: board.group.name,
          admin: name(board.group, board.me),
          memberCount: active(board.group).length,
          settings: board.group.settings,
        }}
        key={recovery?.reminder ?? 'empty'}
        link={recovery?.url ?? ''}
        revisit={revisit}
        savedBefore={!board.recoveryReminder && !recovery}
        onSaved={saved}
        next={() => {
          setRecovery(undefined)
          replaceRoute('s/' + id + (revisit ? '' : '/kickoff'))
        }}
        refresh={async () => {
          await run({ op: 'issue', kind: 'recovery' })
        }}
      />
    )
  if (recovery)
    return (
      <Gateway>
        <div className="label">
          <KeyRound />{' '}
          {board.me === board.group.owner ? tr('Organiser recovery') : tr('Personal recovery link')}
        </div>
        <h1>{tr('Save your private link.')}</h1>
        <p>
          {board.me !== board.group.owner
            ? tr(
                'Save this in your password manager. If you lose every device, it restores your profile and signs out the old devices. Never share it.',
              )
            : tr(
                'If you lose your last device, this is how you get back in. Anyone with this link can become the organiser. Save it in your password manager and keep it out of the group chat.',
              )}
        </p>
        <Share
          copy
          text={recovery.url}
          label={tr('Copy recovery link')}
          onSaved={() => {
            void saved().catch(() => {
              /* Home keeps the reminder until a save is confirmed. */
            })
          }}
        />
        <button
          className="btn primary"
          onClick={() => {
            setRecovery(undefined)
          }}
        >
          {tr('Continue')}
        </button>
      </Gateway>
    )
  return (
    <Club
      alreadyJoined={returning && !waiting && path !== 'start'}
      board={{ ...board, now: Date.now() + delta.current }}
      path={path}
      run={run}
      loadAudio={async (stamp, signal) =>
        (await request(undefined, '?group=' + id + '&audio=' + stamp, signal)).audio
      }
      status={online ? 'live' : 'offline'}
    />
  )
}
