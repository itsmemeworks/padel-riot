import { useEffect, useState, useRef, useCallback, type FormEvent, type ReactNode } from 'react'
import { Clock3, KeyRound, LockKeyhole, Play, Plus, ShieldCheck, Users } from 'lucide-react'
import { type Board } from '../shared/model.js'
import { type Lobby, type Reply, parseSecret } from '../shared/protocol.js'
import { Demo } from './Demo'
import { InstallGuide } from './InstallGuide'
import { CreateSquad, RecoveryStep } from './Setup'
import { name } from '../shared/model.js'
import { Brand, Share } from './ui.js'
import { deepUrl, Problem, request } from './api'
import { goto, replaceRoute } from './navigation'
import Club from './Club'
import { readClub } from './history'
import type { Run } from './context'

export default function App({ route }: { route: string }) {
  const [kind, id] = route.split('/')
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const receive = (e: MessageEvent) => {
      if (e.data?.action === 'riot-open' && /^#s\/[a-f0-9-]{36}\//.test(e.data?.hash)) goto(e.data.hash)
    }
    navigator.serviceWorker.addEventListener('message', receive)
    return () => navigator.serviceWorker.removeEventListener('message', receive)
  }, [])
  if (kind === 'install') return <InstallGuide practice={route === 'install/practice'} />
  if (kind === 'demo') return <Demo path={route.slice(5)} />
  if (kind === 's' && /^[a-f0-9-]{36}$/.test(id || ''))
    return <Live key={id} id={id} path={route.split('/').slice(2).join('/')} />
  return <Launcher key={route} route={route} />
}
function Gateway({ children }: { children: ReactNode }) {
  return (
    <main className="entry app">
      <header>
        <Brand />
        <a className="btn soft compact" href="#demo">
          <Play />
          Demo
        </a>
      </header>
      <div className="entry-card stack">{children}</div>
    </main>
  )
}
let sensitive: { id: string; url: string } | undefined
function Launcher({ route }: { route: string }) {
  const [lobby, setLobby] = useState<Lobby>(),
    [link, setLink] = useState(
      route.startsWith('setup/') ? '#' + route : parseSecret('#' + route) ? '#' + route : '',
    ),
    [admin, setName] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [tries, retry] = useState(0)
  const deep = parseSecret(link)
  const setup = link.match(/#setup\/([A-Za-z0-9_-]{43})/)?.[1]
  const single = lobby?.installation
  const fresh = (route === 'create' || route === 'start') && (single === 'ready' || single === 'missing')
  useEffect(() => {
    window.scrollTo(0, 0)
    if (route.includes('/')) historyReplace('#access')
    const ctl = new AbortController()
    request(undefined, '', ctl.signal)
      .then((r) => {
        if (ctl.signal.aborted) return
        if (route === 'start' && r.lobby?.groups.length === 1) {
          replaceRoute('s/' + r.lobby.groups[0].id)
          return
        }
        setLobby(r.lobby)
      })
      .catch((e) => {
        if (!ctl.signal.aborted) setError(e.message)
      })
    return () => ctl.abort()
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
            name: deep.kind === 'join' ? admin : undefined,
          },
          '?sync=2',
        )
        if (r.token) sensitive = { id: deep.group, url: deepUrl(deep.group, 'recovery', r.token.value) }
        goto('s/' + deep.group + (r.token ? '/welcome' : deep.kind === 'join' ? '/start' : ''))
      } else setError('Paste the entire invite, setup or device link.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  if (single === 'database' || single === 'wrong-database' || single === 'unavailable') {
    return (
      <Gateway>
        <div className="label">
          <LockKeyhole />
          Cloudflare setup
        </div>
        <h1>
          {single === 'database'
            ? 'Connect your database.'
            : single === 'wrong-database'
              ? 'Choose an empty database.'
              : 'Check the connection.'}
        </h1>
        <p>
          {single === 'database'
            ? 'The app is online. Connect a new D1 database to store this squad’s matches.'
            : single === 'wrong-database'
              ? 'This database belongs to another project or a newer version. Nothing was changed. Use a new, empty D1 database for this installation.'
              : 'We couldn’t open storage just now. Check the D1 connection and retry before changing anything.'}
        </p>
        <p>
          In your Pages project, open <b>Settings → Bindings</b>. Add a D1 database with the variable
          name <b>DB</b>, choose the database and save. Deploy the same ZIP again to apply the
          connection.
        </p>
        <a
          href="https://dash.cloudflare.com/?to=/:account/workers-and-pages"
          rel="noreferrer"
          target="_blank"
          className="btn soft"
        >
          Open Cloudflare
        </a>
        <button className="btn primary" onClick={() => location.reload()}>
          Check connection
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
        check={
          single
            ? async (setup) => {
                const result = await request({ op: 'verifySetup', setup })
                if (!result.verified) throw Error('Couldn’t confirm the setup code. Try again.')
              }
            : undefined
        }
        onCreate={async (club, code) => {
          const r = await request({ op: 'create', data: { ...club, setup: code } })
          const id = r.board!.group.id
          sensitive = { id, url: deepUrl(id, 'recovery', r.token!.value) }
          replaceRoute('s/' + id + '/welcome')
        }}
      />
    )
  }
  const heading = deep
    ? { join: 'Join the squad', device: 'Link this device', recover: 'Recover organiser access' }[
        deep.kind
      ]
    : route === 'create'
      ? single === 'claimed'
        ? 'Open your squad'
        : 'Set up a squad'
      : 'Your clubhouses'
  return (
    <Gateway>
      <div className="label">
        <LockKeyhole /> Members only
      </div>
      <h1>{heading}</h1>
      {!lobby && !error && <p role="status">Checking this device…</p>}
      {lobby && (
        <>
          {!deep &&
            lobby.groups.map((g) => (
              <a className="link-row" key={g.id} href={'#s/' + g.id}>
                <Users />
                {g.name}
                <small>{g.pending ? 'Waiting' : 'Open'}</small>
              </a>
            ))}
          <form className="stack" onSubmit={submit}>
            {!deep ? (
              <>
                <p>
                  {single === 'claimed'
                    ? 'Your clubhouse is ready. Open a private invite or a device link from a player who is already signed in.'
                    : route === 'create'
                      ? 'Use the setup link from your host to start a squad, or try a practice run.'
                      : 'Open an existing squad, paste your invite or sign in with a device link.'}
                </p>
                <label>
                  Private link
                  <textarea
                    autoComplete="off"
                    rows={2}
                    placeholder="Paste the full link or invite message"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                  />
                </label>
              </>
            ) : (
              <div className="hint">
                <ShieldCheck />
                {deep.kind === 'join'
                  ? 'Pick a nickname and send your request. Your organiser will check your code.'
                  : deep.kind === 'device'
                    ? 'Only link a device you trust. This signs you in to your existing player profile.'
                    : 'This signs the organiser out on all other devices and replaces the recovery link. Continue only if you own this squad.'}
              </div>
            )}
            {deep?.kind === 'join' && (
              <label>
                Your nickname
                <input
                  autoComplete="nickname"
                  required
                  maxLength={22}
                  value={admin}
                  placeholder="Name on the leaderboard"
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {(deep || link) && (
              <button className="btn primary" disabled={busy}>
                {busy
                  ? 'One moment…'
                  : deep?.kind === 'recover'
                    ? 'Recover access'
                    : deep?.kind === 'device'
                      ? 'Link this device'
                      : deep?.kind === 'join'
                        ? 'Request to join'
                        : 'Check link'}
              </button>
            )}
            {!deep && !link && (lobby.operator || single === 'ready' || single === 'missing') && (
              <a className="btn primary" href="#create">
                <Plus />
                {single ? 'Set up your squad' : 'Create a squad'}
              </a>
            )}
            {deep && (
              <a href="#app" className="btn soft" onClick={() => setLink('')}>
                Back to clubhouses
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
          Reconnect
        </button>
      )}
      {route === 'create' && !deep && !single && (
        <a className="btn soft" href="#demo/setup">
          Try organiser setup
        </a>
      )}
      {!deep && (
        <a className="plain" href="#demo">
          Try the demo
        </a>
      )}
    </Gateway>
  )
}
function historyReplace(hash: string) {
  window.history.replaceState({}, '', location.pathname + hash)
}
function Live({ id, path }: { id: string; path: string }) {
  const [board, setBoard] = useState<Board>(),
    [waiting, setWait] = useState<Reply['waiting']>(),
    [bad, denied] = useState(false)
  const [online, connection] = useState(true),
    [retry, bump] = useState(0),
    [, setTick] = useState(0)
  const [recovery, setRecovery] = useState(() => (sensitive?.id === id ? sensitive.url : ''))
  const ref = useRef<Board | undefined>(undefined),
    delta = useRef(0)
  const focus = /^(?:match|chat|receipts|edit)\/([a-f0-9-]{36})(?:\/|$)/.exec(path)?.[1]
  const currentFocus = useRef(focus)
  currentFocus.current = focus
  const [loading, loaded] = useState<[number, number]>()
  const refreshAll = useRef(false)
  const receive = useCallback((r: Reply, before?: Board) => {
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
      setBoard(r.board)
      setWait(undefined)
    } else if (!ref.current && r.waiting) setWait(r.waiting)
    connection(true)
  }, [])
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
          denied(true)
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
  }, [id, focus, retry, receive])
  const run: Run = async (body) => {
    try {
      const r = await request(
        {
          ...body,
          group: id,
          revision: body.op === 'action' ? ref.current?.revision : undefined,
        },
        '?sync=2',
      )
      if (r.signedOut) {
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
        if (e instanceof Problem && e.code === 'access') denied(true)
        else {
          connection(false)
          refreshAll.current = true
          bump((x) => x + 1)
        }
      }
      if (r.token?.kind === 'recovery') setRecovery(deepUrl(id, 'recovery', r.token.value))
      return r
    } catch (e) {
      if (e instanceof Problem && e.code === 'access') denied(true)
      else bump((x) => x + 1)
      throw e
    }
  }
  if (bad)
    return (
      <Gateway>
        <h1>Access has ended</h1>
        <p>
          This device may have been signed out, or your request was declined or expired. Ask your
          organiser for a fresh invite or use a device link.
        </p>
        <a className="btn primary" href="#app">
          Your clubhouses
        </a>
      </Gateway>
    )
  if (!board)
    return (
      <Gateway>
        {waiting ? (
          <>
            <div className="label">
              <Clock3 /> Waiting for approval
            </div>
            <h1>Almost in, {waiting.name}.</h1>
            <p>
              Tell the organiser this code over a channel you both trust. This screen will update when
              they approve you.
            </p>
            <strong className="big-code">{waiting.code}</strong>
            <small>Valid until {new Date(waiting.until).toLocaleString('en-GB')}</small>
            <button
              className="btn soft"
              onClick={() => run({ op: 'leave' }).catch(() => connection(false))}
            >
              Withdraw request
            </button>
          </>
        ) : (
          <div className="stack" role="status">
            {loading ? (
              <>
                <b>Loading your match history</b>
                <progress className="history-progress" value={loading[0]} max={loading[1]} />
                <small>
                  {loading[0].toLocaleString()} of {loading[1].toLocaleString()} matches
                </small>
              </>
            ) : (
              <p>Opening your clubhouse…</p>
            )}
          </div>
        )}
        {!online && (
          <button className="btn soft" onClick={() => bump((x) => x + 1)}>
            Offline · Retry
          </button>
        )}
      </Gateway>
    )
  if (path === 'welcome' && board.me === board.group.owner)
    return (
      <RecoveryStep
        club={{
          name: board.group.name,
          admin: name(board.group, board.me),
          settings: board.group.settings,
        }}
        link={recovery}
        next={() => {
          setRecovery('')
          replaceRoute('s/' + id + '/kickoff')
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
          <KeyRound /> Organiser recovery
        </div>
        <h1>Save your private link.</h1>
        <p>
          If you lose your last device, this is how you get back in. Anyone with this link can become the
          organiser. Save it in your password manager and keep it out of the group chat.
        </p>
        <Share copy text={recovery} label="Copy recovery link" />
        <button
          className="btn primary"
          onClick={() => {
            setRecovery('')
          }}
        >
          Continue
        </button>
      </Gateway>
    )
  return (
    <Club
      board={{ ...board, now: Date.now() + delta.current }}
      path={path}
      run={run}
      status={online ? 'live' : 'offline'}
    />
  )
}
