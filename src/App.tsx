import { useEffect, useState, useRef, useCallback, type FormEvent, type ReactNode } from 'react'
import { Clock3, KeyRound, LockKeyhole, Play, Plus, ShieldCheck, Users } from 'lucide-react'
import { type Board, localTime, type Preferences, active } from '../shared/model.js'
import { type Lobby, type Reply, parseSecret } from '../shared/protocol.js'
import { makeDemo, simulateCup, addDecade } from '../shared/demo.js'
import { move } from '../shared/schema.js'
import { change, boardFor } from '../shared/play.js'
import { Brand, Select, Share, Toggle, stash } from './ui.js'
import { deepUrl, goto, Problem, request } from './api'
import Club from './Club'
import { readClub } from './history'
import type { DemoTool, Run } from './context'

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
export const defaults: Preferences = {
  history: false,
  photos: false,
  chat: false,
  capacity: 8,
  venue: '',
}
export function SettingsFields({
  settings: s,
  update,
}: {
  settings: Preferences
  update: (p: Preferences) => void
}) {
  return (
    <>
      <label>
        Squad size
        <Select
          value={String(s.capacity)}
          label="Squad size"
          options={Array.from({ length: 13 }, (_, i) => [String(i + 4), i + 4 + ' players'] as const)}
          onChange={(n) => update({ ...s, capacity: Number(n) })}
        />
        <small>You can grow the squad later, up to 16 players.</small>
      </label>
      <label>
        Usual venue <span className="small">Optional</span>
        <input
          value={s.venue}
          maxLength={80}
          placeholder="e.g. Riverside Padel"
          onChange={(e) => update({ ...s, venue: e.target.value })}
        />
      </label>
      <Toggle on={s.chat} onChange={(chat) => update({ ...s, chat })}>
        Match chat<small>All members can read the latest 60 messages per match.</small>
      </Toggle>
      <Toggle on={s.photos} onChange={(photos) => update({ ...s, photos })}>
        Profile photos<small>Players can upload a photo for the squad to see.</small>
      </Toggle>
    </>
  )
}
let sensitive: { id: string; url: string } | undefined
function Launcher({ route }: { route: string }) {
  const [lobby, setLobby] = useState<Lobby>(),
    [link, setLink] = useState(
      route.startsWith('setup/') ? '#' + route : parseSecret('#' + route) ? '#' + route : '',
    ),
    [admin, setName] = useState(''),
    [squad, setSquad] = useState(''),
    [settings, setSettings] = useState(defaults),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [tries, retry] = useState(0)
  const deep = parseSecret(link)
  const setup = link.match(/#setup\/([A-Za-z0-9_-]{43})/)?.[1]
  const create = !!setup || (route === 'create' && lobby?.operator && !deep)
  useEffect(() => {
    window.scrollTo(0, 0)
    if (route.includes('/')) historyReplace('#access')
    const ctl = new AbortController()
    request(undefined, '', ctl.signal)
      .then((r) => setLobby(r.lobby))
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
      if (create) {
        const r = await request({ op: 'create', data: { admin, name: squad, settings, setup } })
        const id = r.board!.group.id
        sensitive = { id, url: deepUrl(id, 'recovery', r.token!.value) }
        goto('s/' + id + '/welcome')
      } else if (deep) {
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
  const heading = create
    ? 'Start your squad'
    : deep
      ? { join: 'Join the squad', device: 'Link this device', recover: 'Recover organiser access' }[
          deep.kind
        ]
      : route === 'create'
        ? 'Set up a squad'
        : 'Your clubhouses'
  return (
    <Gateway>
      <div className="label">
        <LockKeyhole /> Private beta
      </div>
      <h1>{heading}</h1>
      {!lobby && !error && <p role="status">Checking this device…</p>}
      {lobby && (
        <>
          {!create &&
            !deep &&
            lobby.groups.map((g) => (
              <a className="link-row" key={g.id} href={'#s/' + g.id}>
                <Users />
                {g.name}
                <small>{g.pending ? 'Waiting' : 'Open'}</small>
              </a>
            ))}
          <form className="stack" onSubmit={submit}>
            {create ? (
              <>
                <p>
                  You’ll be the organiser. Start with a name, then invite players with a private link.
                </p>
                <label>
                  Squad name
                  <input
                    required
                    maxLength={42}
                    placeholder="The Thursday Club"
                    value={squad}
                    onChange={(e) => setSquad(e.target.value)}
                  />
                </label>
              </>
            ) : !deep ? (
              <>
                <p>
                  {route === 'create'
                    ? 'This beta is invite-only. Use the setup link from your host to create a squad, or try the demo.'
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
            {(create || deep?.kind === 'join') && (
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
            {create && <SettingsFields settings={settings} update={setSettings} />}
            {(create || deep || link) && (
              <button className="btn primary" disabled={busy}>
                {busy
                  ? 'One moment…'
                  : create
                    ? 'Create squad'
                    : deep?.kind === 'recover'
                      ? 'Recover access'
                      : deep?.kind === 'device'
                        ? 'Link this device'
                        : deep?.kind === 'join'
                          ? 'Request to join'
                          : 'Check link'}
              </button>
            )}
            {!create && !deep && lobby.operator && (
              <a className="btn primary" href="#create">
                <Plus />
                Create a squad
              </a>
            )}
            {(create || deep) && (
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
      {!create && !deep && (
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
const roomKey = 'demo-v1'
const demoLoad = () => {
  try {
    const stored = JSON.parse(stash(roomKey) || 'null')
    if (stored && stored.board.group.id === 'sample' && stored.day === localTime().day)
      return stored.board as Board
  } catch {}
  return makeDemo()
}
function Demo({ path }: { path: string }) {
  const [board, setBoard] = useState(demoLoad),
    [now, setNow] = useState(Date.now)
  const b = useRef(board)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(id)
  }, [])
  const save = (next: Board) => {
    b.current = next
    setBoard(next)
    setNow(Date.now())
    stash(roomKey, JSON.stringify({ day: localTime().day, board: next }))
  }
  const run: Run = async (body) => {
    if (body.op !== 'action') throw new Error('This action needs a live squad.')
    const action = move.safeParse(body.action)
    if (!action.success) throw new Error('Check the fields and try again.')
    const next = structuredClone(b.current)
    const result = change(next.group, next.me, action.data)
    next.revision++
    save(next)
    return { game: result.game, drawId: result.draw?.id }
  }
  const demo: DemoTool = (cmd, id) => {
    const next = structuredClone(b.current),
      g = next.group
    if (cmd === 'switch') {
      if (g.players.some((p) => p.id === id && !p.retired)) next.me = id!
    }
    if (cmd === 'reset') {
      save(makeDemo(Date.now(), Number(id) || 8))
      goto('demo')
      return
    }
    if (cmd === 'decade') addDecade(g)
    if (cmd === 'cup' || cmd === 'round') simulateCup(g, Date.now(), cmd === 'cup')
    const m = g.games.find((m) => m.id === id)
    if (m && cmd === 'approve' && m.review && !m.review.acceptedAt) {
      for (const p of m.slots)
        if (!m.review.acceptedAt)
          change(g, p, {
            type: 'approve',
            game: m.id,
            round: m.review.change?.at || m.review.at,
            change: !!m.review.change,
          })
    }
    if (m && cmd === 'play') {
      Object.assign(m, localTime(Date.now() - 60000), { starts: Date.now() - 60000 })
      next.me = m.slots[0]
    }
    if (m && cmd === 'rsvp') {
      for (const p of active(g))
        if (m.answers[p.id] === undefined) change(g, p.id, { type: 'answer', game: m.id, yes: true })
    }
    next.revision++
    save(next)
  }
  const view = { ...board, group: boardFor(board.group, board.me, now), now }
  return <Club board={view} path={path} run={run} demo={demo} status="demo" />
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
            if (path === 'welcome') goto('s/' + id + '/invite')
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
