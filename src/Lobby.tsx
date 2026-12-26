import { Launch, FirstOpen, EnterLink } from './Opening'
import { CheckedCourts, AlreadyPlayed } from './CheckedCourts'
import { pruneNights } from './offline'
import { homeGame } from './stage'
import { useWidth } from './useWidth'
import { ThemeSwitch, useTheme } from './Theme'
import { stepView } from './Plan'
import { problemText, locale, LanguagePicker, tr, phrase } from './language'
import { lazy, useEffect, useState, useRef, useCallback, type FormEvent, type ReactNode } from 'react'
import { LockKeyhole, Play, Plus, ShieldCheck, Users } from 'lucide-react'
import { type Board } from './display.js'
import { type Lobby, type Reply, parseSecret, recoveryProof } from '../shared/protocol.js'
import { CreateSquad } from './Setup'
import { Waiting, WaitingNight } from './Waiting'
import { cloud } from './edition'
import { OfflineSchedule } from './OfflineSchedule'
import { forgetSchedule, lastSchedule, saveSchedule, scheduleKey } from './offline'
import { Brand } from './ui.js'
import { Ended, type EndedAccess } from './Ended'
import { deepUrl, Problem, request } from './api'
import { goto, replaceRoute } from './navigation'
import { readClub } from './history'
import type { Run } from './context'

const Club = lazy(() => import('./Club'))

export default function LobbyPage({ route }: { route: string }) {
  const [kind, id] = route.split('/')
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
let sensitive:
  | { id: string; url: string; reminder?: string; creating?: boolean; restored?: boolean }
  | undefined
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
  const recoveryGroup = deep?.kind === 'recover' ? deep.group : ''
  const recoveryKey = deep?.kind === 'recover' ? deep.token : ''
  const [verified, setVerified] = useState<{
    key: string
    group: string
    names?: Reply['recoveryPreview']
    failure?: string
    retryable?: boolean
  }>()
  const names =
    verified?.key === recoveryKey && verified.group === recoveryGroup ? verified.names : undefined
  useEffect(() => {
    if (!recoveryKey || !lobby) return
    let active: AbortController | undefined
    async function refresh() {
      active?.abort()
      setVerified(undefined)
      if (document.hidden) return
      const ctl = new AbortController()
      active = ctl
      const identity = { key: recoveryKey, group: recoveryGroup }
      try {
        const proof = await recoveryProof(recoveryKey)
        const r = await request({ op: 'previewRecovery', group: recoveryGroup, proof }, '', ctl.signal)
        if (!ctl.signal.aborted) setVerified({ ...identity, names: r.recoveryPreview })
      } catch (e) {
        if (!ctl.signal.aborted)
          setVerified({
            ...identity,
            retryable: e instanceof Problem && e.code === 'network',
            failure:
              e instanceof Problem && e.code === 'access'
                ? tr('This recovery link no longer works. Use the latest one or ask for a new link.')
                : problemText((e as Error).message),
          })
      }
    }
    void refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      active?.abort()
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [lobby, recoveryGroup, recoveryKey])

  const setup = link.match(/#setup\/([A-Za-z0-9_-]{43})/)?.[1]
  const single = lobby?.installation
  const previewSetup = !!(setup && lobby && !lobby.operator && (!single || single === 'ready'))
  const [checked, setChecked] = useState<{ code: string; failure?: string }>()
  useEffect(() => {
    if (!previewSetup || !setup) return
    const ctl = new AbortController()
    setChecked(undefined)
    request({ op: 'verifySetup', setup, link: true }, '', ctl.signal)
      .then((result) => {
        if (ctl.signal.aborted) return
        if (!result.verified) throw Error(tr('Couldn’t confirm the setup code. Try again.'))
        setChecked({ code: setup })
      })
      .catch((error) => {
        if (!ctl.signal.aborted) setChecked({ code: setup, failure: problemText(error.message) })
      })
    return () => ctl.abort()
  }, [previewSetup, setup, tries])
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
        if (r.lobby) pruneNights(r.lobby.groups)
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
    if (busy || (deep?.kind === 'recover' && !names)) return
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
            restored: true,
            reminder: r.token.reminder,
            url: deepUrl(deep.group, 'recovery', r.token.value),
          }
        // A returning organiser needs the replacement key, not another setup or invite.
        replaceRoute('s/' + deep.group)
      } else setError(tr('Paste the entire invite, setup or device link.'))
    } catch (e) {
      if (deep?.kind === 'recover' && e instanceof Problem && e.code === 'access')
        setVerified({
          key: recoveryKey,
          group: recoveryGroup,
          failure: tr('This recovery link no longer works. Use the latest one or ask for a new link.'),
        })
      else setError(problemText((e as Error).message))
    } finally {
      setBusy(false)
    }
  }
  if (
    !deep &&
    !setup &&
    (route === 'app' ||
      route === 'start' ||
      route === 'create' ||
      route === 'enter' ||
      route === 'returning')
  ) {
    if (!lobby && disconnected && route === 'start' && !lastSchedule())
      return (
        <FirstOpen
          offline
          retry={() => {
            disconnect(false)
            setError('')
            retry((x) => x + 1)
          }}
        />
      )
    if (!lobby && (!disconnected || route === 'create' || route === 'enter'))
      return (
        <Launch
          key={tries}
          failed={!!error}
          retry={() => {
            setError('')
            retry((x) => x + 1)
          }}
        />
      )
    if (route === 'returning') return <AlreadyPlayed back={lobby?.groups.length ? '#app' : '#enter'} />
    if (route === 'enter') return <EnterLink open={setLink} previous={!!lobby?.groups.length} />
    if (
      lobby &&
      !lobby.groups.length &&
      route === 'start' &&
      (!single || single === 'claimed' || single === 'ready')
    )
      return (
        <FirstOpen
          host={
            single === 'ready'
              ? 'fresh'
              : single === 'claimed'
                ? 'claimed'
                : !lobby.operator
                  ? 'claimed'
                  : undefined
          }
          retry={() => retry((x) => x + 1)}
        />
      )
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
    setup &&
    !deep &&
    (single === 'claimed' || (previewSetup && (checked?.code !== setup || checked.failure)))
  ) {
    const reason =
      single === 'claimed'
        ? tr('This setup link was already used. Try a device or recovery link.')
        : checked?.code === setup
          ? checked.failure
          : undefined
    return (
      <Gateway>
        <h1>{tr('Set up a squad')}</h1>
        {reason ? (
          <>
            <p className="error" role="alert">
              {reason}
            </p>
            <a href="#enter" className="btn primary" onClick={() => setLink('')}>
              {tr('Open your squad')}
            </a>
            {single !== 'claimed' && (
              <button className="btn soft" onClick={() => retry((v) => v + 1)}>
                {tr('Check again')}
              </button>
            )}
          </>
        ) : (
          <p role="status">{tr('Checking…')}</p>
        )}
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
        check={
          single
            ? async (setup) => {
                const result = await request({ op: 'verifySetup', setup })
                if (!result.verified) throw Error(tr('Couldn’t confirm the setup code. Try again.'))
              }
            : undefined
        }
        onCreate={async (club, code) => {
          const r = await request({ op: 'create', data: { ...club, setup: code } })
          const id = r.board!.group.id
          sensitive = {
            id,
            creating: true,
            reminder: r.token!.reminder,
            url: deepUrl(id, 'recovery', r.token!.value),
          }
          replaceRoute('s/' + id + '/first/mates')
        }}
      />
    )
  }
  if (lobby && !deep && !setup && route !== 'create') return <CheckedCourts lobby={lobby} />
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
            {deep?.kind === 'recover' &&
              (names ? (
                <div className="recovery-preview stack" role="status">
                  <small>
                    <Users size={17} /> {names.squad}
                  </small>
                  <h2>{names.player}</h2>
                </div>
              ) : verified?.key === recoveryKey &&
                verified.group === recoveryGroup &&
                verified.failure ? (
                <>
                  <p className="error" role="alert">
                    {verified.failure}
                  </p>
                  {verified.retryable && (
                    <button type="button" className="btn soft" onClick={() => retry((x) => x + 1)}>
                      {tr('Retry connection')}
                    </button>
                  )}
                </>
              ) : (
                <p role="status">{tr('Checking this device…')}</p>
              ))}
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
              (deep.kind === 'device' || names) && (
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
              )
            )}
            {(deep || link) && (deep?.kind !== 'recover' || names) && (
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
  const queued = useRef(false)
  const [board, setBoard] = useState<Board>(),
    [waiting, setWait] = useState<Reply['waiting']>(),
    [bad, denied] = useState<EndedAccess>()
  const [online, connection] = useState(true),
    [retry, bump] = useState(0),
    [, setTick] = useState(0)
  const [recovery, setRecovery] = useState(() => (sensitive?.id === id ? sensitive : undefined))
  const leaveKey = useCallback(() => setRecovery(undefined), [])
  const keyOpen = useRef(false)
  useEffect(() => {
    const open = path === 'save-link' || (!!recovery && !recovery.creating)
    if (keyOpen.current && !open) setRecovery(undefined)
    keyOpen.current = open
  }, [path, recovery])
  const ref = useRef<Board | undefined>(undefined),
    delta = useRef(0)
  // Opening a profile from a fixture keeps the underlying match and any unsent draft
  // available. A direct profile link never requests a match.
  const wide = useWidth(1180)
  const focus =
    !path && wide && board?.group.settings.chat
      ? homeGame(board.group, board.me, board.now)?.id
      : path === 'wrapped'
        ? 'wrapped'
        : path.startsWith('player/')
          ? board?.detail
          : /^(?:match|chat|receipts|edit|admin\/reports|organiser\/reports)\/([a-f0-9-]{36})(?:\/|$)/.exec(
              path,
            )?.[1]
  const profile = /^player\/([a-f0-9-]{36})(?:\/|$)/.exec(path)?.[1]
  const currentProfile = useRef(profile)
  currentProfile.current = profile
  const currentFocus = useRef(focus)
  currentFocus.current = focus
  const [loading, loaded] = useState<[number, number]>()
  const refreshAll = useRef(false)
  const blocked = useRef(false)
  const [disconnected, disconnect] = useState(!navigator.onLine)
  const networkGeneration = useRef(0)
  // A transport failure may happen after a successful write. Invalidate
  // in-flight polls and allow another action only after a fresh read.
  const checkingWrite = useRef(false)
  const [networkNote, note] = useState('')
  const [serverTrouble, trouble] = useState(false)
  function readAfterWrite(message: string) {
    networkGeneration.current++
    checkingWrite.current = true
    refreshAll.current = true
    connection(false)
    note(message)
    bump((n) => n + 1)
  }
  const revoked = useCallback(
    (reason: EndedAccess['reason'] = 'ended') => {
      blocked.current = true
      const name = ref.current?.group.name
      ref.current = undefined
      forgetSchedule(id)
      setBoard(undefined)
      setWait(undefined)
      setRecovery(undefined)
      denied((previous) =>
        previous && reason === 'ended' ? previous : { reason, name: name ?? previous?.name },
      )
    },
    [id],
  )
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
      networkGeneration.current++
      connection(false)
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
    (r: Reply, generation: number, before?: Board) => {
      if (blocked.current) return
      // A long poll may complete after going offline. Keep any newer fixture
      // data, but only a request made after the loss can restore controls.
      if (
        generation === networkGeneration.current &&
        (!checkingWrite.current || (r.board && r.board.detail === currentFocus.current) || r.waiting)
      ) {
        checkingWrite.current = false
        note('')
        trouble(false)
        disconnect(false)
        connection(true)
      }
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
        queued.current = true
        setWait(r.waiting)
      }
    },
    [id],
  )
  useEffect(() => {
    sensitive = undefined
    const step = setInterval(() => setTick((v) => v + 1), 15000)
    return () => clearInterval(step)
  }, [])
  useEffect(() => {
    if (bad) return
    let live = true,
      fail = 0,
      next: ReturnType<typeof setTimeout> | undefined
    let ctl = new AbortController()
    async function poll(wait = false) {
      if (blocked.current || !live || document.hidden) return
      const signal = ctl.signal
      const generation = networkGeneration.current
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
          profile,
        )
        if (blocked.current || !live || signal.aborted) return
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
            undefined,
            undefined,
            profile,
          )
          if (live && !signal.aborted) receive(reveal, generation)
        } else receive(r, generation, before)
        fail = 0
        if (!signal.aborted && live) next = setTimeout(() => poll(true), r.waiting ? 1850 : 130)
      } catch (e) {
        if (blocked.current || !live || signal.aborted) return
        if (e instanceof Problem && e.code === 'access') {
          revoked()
          return
        }
        trouble(e instanceof Problem && e.code === 'server')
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
    window.addEventListener('riot:refresh', restart)
    document.addEventListener('visibilitychange', restart)
    void poll()
    return () => {
      live = false
      ctl.abort()
      clearTimeout(next)
      window.removeEventListener('online', restart)
      window.removeEventListener('pageshow', restart)
      window.removeEventListener('riot:refresh', restart)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [bad, id, focus, profile, retry, receive, revoked])
  const run: Run = async (body, before) => {
    if (checkingWrite.current || (board && !online))
      throw new Problem(
        tr(
          'No connection. This is from {0}.',
          new Date(board?.now ?? Date.now()).toLocaleTimeString(locale(), {
            hour: '2-digit',
            minute: '2-digit',
          }),
        ),
        'network',
      )
    try {
      const kind = body.op === 'action' ? (body.action as { type?: string })?.type : undefined
      const payload = {
        ...body,
        group: id,
        revision:
          kind === 'prefs' && typeof body.revision === 'number'
            ? body.revision
            : body.op === 'action'
              ? ref.current?.revision
              : undefined,
      }
      const send = () =>
        request(payload, kind === 'style' ? '?sync=2&kit=' + id : '?sync=2', undefined, before)
      // A lost response might already be committed. Only repeat an explicit
      // contention refusal, with the original squad, answer and revision.
      const r = await send().catch(async (error) => {
        if (
          !(error instanceof Problem) ||
          error.code !== 'retryReply' ||
          !kind ||
          !['answer', 'vote', 'windowVote'].includes(kind)
        )
          throw error
        await new Promise((resolve) => setTimeout(resolve, 150))
        if (blocked.current || ref.current?.group.id !== id) throw error
        return send()
      })
      if (r.signedOut) {
        if (body.op === 'eraseProfile' || body.op === 'delete')
          revoked(body.op === 'delete' ? 'squad' : 'profile')
        else {
          blocked.current = true
          forgetSchedule(id)
          goto('app')
        }
        return r
      }
      // A failed refresh must never turn a successful write into a retry of
      // a booking, a message or a draw.
      try {
        const generation = networkGeneration.current
        receive(
          await readClub(
            id,
            ref.current,
            currentFocus.current,
            false,
            undefined,
            Date.now() + delta.current,
            undefined,
            undefined,
            currentProfile.current,
          ),
          generation,
        )
      } catch (e) {
        if (e instanceof Problem && e.code === 'access') revoked()
        else {
          readAfterWrite(
            kind === 'answer'
              ? tr('Your reply’s saved. Reconnecting for the rest.')
              : tr('Saved. Reconnecting for the rest.'),
          )
        }
      }
      // A compact action response doesn't embed a board. Keep the fresh
      // question local to the initiating client so it can offer a separate vote.
      if (kind === 'ask' && ref.current?.group.id === id) return { ...r, board: ref.current }
      if (r.token?.kind === 'recovery')
        setRecovery({ id, reminder: r.token.reminder, url: deepUrl(id, 'recovery', r.token.value) })
      return r
    } catch (e) {
      if (e instanceof Problem && e.code === 'access') revoked()
      else if (
        board &&
        e instanceof Problem &&
        (e.code === 'network' || e.code === 'server' || e.code === 'conflict')
      ) {
        const changed = e.code === 'conflict'
        readAfterWrite(
          changed
            ? tr('Someone made a change. Check the updated details and try again.')
            : tr('We don’t know if that sent.'),
        )
        if (!changed && body.op === 'action' && (body.action as { type?: string })?.type !== 'seen')
          throw new Problem(
            tr('We don’t know if that sent.') +
              ' ' +
              tr(
                'The connection dropped halfway. Check before you send it again, so it only goes in once.',
              ),
            e.code,
          )
      } else bump((x) => x + 1)
      throw e
    }
  }
  useEffect(() => {
    if (queued.current && board) {
      queued.current = false
      if (path === 'first/taste' || path === 'start/coin') replaceRoute('s/' + id + '/start')
    }
    if (path === 'rejoin' && (waiting || board)) replaceRoute('s/' + id + (waiting ? '/start' : ''))
  }, [id, path, waiting, board])
  if (bad) return <Ended id={id} exit={bad} />
  if (serverTrouble && !board && !waiting)
    return (
      <Launch
        failed
        server
        id={id}
        retry={() => {
          trouble(false)
          connection(true)
          bump((x) => x + 1)
        }}
      />
    )
  if ((disconnected || !online) && !board && !waiting)
    return (
      <OfflineSchedule
        id={id}
        signingOut={path === 'account/sign-out' || path === 'settings/sign-out'}
        retry={() => bump((x) => x + 1)}
      />
    )
  if (!board && !waiting && !loading)
    return <Launch key={retry} id={id} retry={() => bump((x) => x + 1)} />
  if (!board && waiting && path === 'first/taste')
    return <WaitingNight waiting={waiting} close={() => replaceRoute('s/' + id + '/start')} />
  if (!board && waiting)
    return (
      <Waiting
        waiting={waiting}
        run={run}
        returning={!!returning}
        id={id}
        coin={path === 'start/coin'}
        play={() => goto('s/' + id + '/first/taste')}
        retry={!online ? () => bump((x) => x + 1) : undefined}
      />
    )
  if (!board)
    return (
      <Gateway>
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
        {!online && (
          <button className="btn soft" onClick={() => bump((x) => x + 1)}>
            {tr('Offline · Retry')}
          </button>
        )}
      </Gateway>
    )
  return (
    <Club
      recovery={recovery}
      forgetKey={leaveKey}
      alreadyJoined={returning && !waiting && path !== 'start'}
      board={{ ...board, now: Date.now() + delta.current }}
      path={path}
      run={run}
      loadSquads={async (signal) => (await request(undefined, '', signal)).lobby?.groups}
      loadAudio={async (stamp, signal) =>
        (await request(undefined, '?group=' + id + '&audio=' + stamp, signal)).audio
      }
      lastRead={board.now}
      networkNote={networkNote || (serverTrouble ? tr('The server isn’t answering.') : undefined)}
      status={online ? 'live' : 'offline'}
    />
  )
}
