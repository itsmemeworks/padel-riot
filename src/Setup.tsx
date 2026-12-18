import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Check,
  LockKeyhole,
  KeyRound,
  ShieldCheck,
  MapPin,
  Download,
  Plus,
  Minus,
  Users,
  ClipboardCheck,
  CircleCheck,
  Eye,
  EyeOff,
  CalendarPlus,
  FlaskConical,
  Link2,
  Copy,
  Cloud,
  RefreshCw,
  MessageCircle,
} from 'lucide-react'
import { groupName, nickname, settings as settingsRule } from '../shared/schema.js'
import { MAX_PLAYERS, type Preferences } from '../shared/model.js'
import { defaults } from './SettingsFields'
import { Brand, Share, Toggle, Burst, download, counted } from './ui'

type ClubCard = { name: string; admin: string; settings: Preferences }
type StepProps = { club: ClubCard; demo?: boolean }
const stages = ['Squad', 'Court', 'Rules', 'Recovery', 'Invite']

// A live club pass. The miniature court always has four positions, regardless of roster size.
function ClubPass({ club, ready }: StepProps & { ready: boolean }) {
  const {
    name,
    admin,
    settings: { venue, capacity },
  } = club
  return (
    <aside className="setup-pass" aria-label="Squad preview">
      <div className="pass-banner">
        <span>
          <span className="pass-light" />
          {ready ? 'Squad live' : 'Squad preview'}
        </span>
        <span>01 / {String(capacity).padStart(2, '0')}</span>
      </div>
      <div className="pass-title">
        <strong className={name.length > 24 ? 'long' : name.length > 13 ? 'medium' : ''}>
          {name.trim() || 'Your squad'}
        </strong>
        <span>
          <MapPin size={16} />
          {venue.trim() || 'Home court'}
        </span>
      </div>
      <div className="pass-court" aria-hidden="true">
        <svg viewBox="0 0 360 184" fill="none">
          <rect x="3" y="3" width="354" height="178" rx="5" stroke="currentColor" strokeWidth="3" />
          <path d="M55 3V181M305 3V181M50 92H310" stroke="currentColor" strokeWidth="2.6" />
          <path d="M180 0V184" stroke="#131831" strokeWidth="6" />
          <path d="M180 0V184" stroke="white" strokeWidth="2" strokeDasharray="2 2" />
        </svg>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={'pass-player spot-' + i}>
            {i ? <Plus size={20} /> : Array.from(admin.trim())[0]?.toUpperCase() || '1'}
          </span>
        ))}
        <i className="pass-ball" />
      </div>
      <div className="pass-foot">
        <span>
          <ShieldCheck size={18} />
          <b>{admin.trim() || 'You'}</b> · Organiser
        </span>
        <div className="pass-spots" aria-hidden="true">
          {Array.from({ length: capacity }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
    </aside>
  )
}

function SetupFrame({
  club,
  step,
  children,
  demo,
  exit,
}: StepProps & { step: number; children: ReactNode; exit?: string }) {
  const main = useRef<HTMLDivElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [step])
  return (
    <main className="app organiser">
      <header className="setup-mast">
        <Brand href={exit || '#top'} />
        {demo ? (
          <span className="setup-test">
            <FlaskConical size={16} /> Practice run
          </span>
        ) : (
          <span className="setup-safe">
            <LockKeyhole size={15} /> Private setup
          </span>
        )}
        {exit && (
          <a className="setup-leave" href={exit}>
            {demo ? 'Exit' : 'Close'}
          </a>
        )}
      </header>
      <div className="setup-stage">
        <div className="setup-work entry-card" ref={main}>
          {step > 0 && (
            <nav className="setup-track" aria-label="Squad setup progress">
              {stages.map((stage, i) => (
                <span
                  key={stage}
                  className={i + 1 < step ? 'done' : ''}
                  aria-current={step === i + 1 ? 'step' : undefined}
                >
                  <i />
                  {i + 1 < step && <Check size={13} />}
                  {stage}
                </span>
              ))}
            </nav>
          )}
          <div className="setup-content" key={step}>
            {children}
          </div>
        </div>
        <ClubPass club={club} ready={step > 3 && !demo} />
      </div>
    </main>
  )
}
function Intro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="setup-intro">
      <h1 tabIndex={-1}>{title}</h1>
      <p>{children}</p>
    </div>
  )
}

export function CreateSquad({
  initialCode,
  check,
  onCreate,
  demo = false,
  missing = false,
}: {
  initialCode?: string
  check?: (code: string) => Promise<void>
  onCreate: (club: ClubCard, setup?: string) => Promise<void>
  demo?: boolean
  missing?: boolean
}) {
  const [club, setClub] = useState<ClubCard>({
    name: demo ? 'The Thursday Club' : '',
    admin: demo ? 'Alex' : '',
    settings: { ...defaults, venue: demo ? 'Riverside Padel' : '' },
  })
  const [step, advance] = useState(check && !initialCode ? 0 : 1),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [code, type] = useState(initialCode || ''),
    [visible, show] = useState(false)
  const { name, admin, settings } = club
  const upload =
    typeof document !== 'undefined' ? document.documentElement.dataset.riotUpload : undefined
  const zip = upload && /^Padel-Riot-[0-9a-f]{6}\.zip$/.test(upload) ? upload : undefined
  const change = (prefs: Partial<Preferences>) =>
    setClub({ ...club, settings: { ...settings, ...prefs } })
  const capacity = settings.capacity,
    extra = capacity - 4
  const lock = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  function go(n: number) {
    fail('')
    advance(n)
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (lock.current || missing) return
    if (step === 1) {
      if (!groupName.safeParse(name).success || !nickname.safeParse(admin).success)
        return fail('Enter a squad name and your nickname. Use plain text on one line.')
      setClub({ ...club, name: name.trim(), admin: admin.trim() })
      return go(2)
    }
    if (step === 2) {
      const parsed = settingsRule.safeParse({ ...settings, venue: settings.venue.trim() })
      if (!parsed.success) return fail('Check the venue name. Use plain text on one line.')
      setClub({ ...club, settings: parsed.data })
      return go(3)
    }
    lock.current = true
    setBusy(true)
    fail('')
    try {
      if (step === 0) {
        await check!(code.trim())
        if (mounted.current) go(1)
      } else await onCreate(club, code.trim() || undefined)
    } catch (e) {
      if (step === 3 && check && /setup code/.test((e as Error).message)) advance(0)
      fail((e as Error).message)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <SetupFrame club={club} step={step} demo={demo} exit={demo ? '#demo/admin' : '#app'}>
      <form onSubmit={submit} className="setup-fields">
        {step === 0 && (
          <>
            <div className="setup-eyebrow">
              <Cloud size={18} /> Cloudflare · First visit
            </div>
            {missing ? (
              <>
                <Intro title="One setting left.">
                  Your app is online. Add a private setup code in Cloudflare to unlock it for the
                  organiser.
                </Intro>
                <ol className="setup-tips">
                  <li>
                    Open your Worker in Cloudflare. Choose <b>Settings</b>, then{' '}
                    <b>Variables and Secrets</b>.
                  </li>
                  <li>
                    Add a <b>Secret</b> called <code>RIOT_SETUP_CODE</code>. Use a fresh random password
                    with 24 characters and no spaces. Save it somewhere private.
                  </li>
                  <li>Deploy your change, then come back here.</li>
                </ol>
                <a
                  className="btn soft"
                  href="https://dash.cloudflare.com/?to=/:account/workers-and-pages"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Cloudflare
                </a>
                <button className="btn primary" onClick={() => location.reload()} type="button">
                  <RefreshCw />
                  Check again
                </button>
              </>
            ) : (
              <>
                <Intro title="Unlock your clubhouse.">
                  {zip ? (
                    <>
                      Paste the setup code you saved with <b>{zip}</b>.
                    </>
                  ) : (
                    'Paste the private setup code you saved during deployment.'
                  )}{' '}
                  It works until your first squad is created.
                </Intro>
                <div className="setup-code">
                  <label htmlFor="install-code">Setup code</label>
                  <input
                    id="install-code"
                    type={visible ? 'text' : 'password'}
                    placeholder="Your private code"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={128}
                    value={code}
                    onChange={(e) => type(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={visible ? 'Hide code' : 'Show code'}
                    onClick={() => show(!visible)}
                  >
                    {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <details className="setup-help">
                  <summary>Lost the code?</summary>
                  <p>
                    {zip ? (
                      <>
                        Reopen the browser installer and save a fresh code and ZIP. Upload the new ZIP to
                        the <b>same Pages project</b> as a production deployment. Keep the existing
                        database connected. Open the main project address and check that the filename
                        matches.
                      </>
                    ) : (
                      <>
                        Before you create a squad, you can replace the <b>RIOT_SETUP_CODE</b> secret
                        under your Worker’s Settings in Cloudflare. If you used the desktop installer,
                        reopen it from the same folder instead.
                      </>
                    )}
                  </p>
                </details>
              </>
            )}
          </>
        )}
        {step === 1 && (
          <>
            <Intro title="Name your squad.">
              The group chat name will do. You’ll be the organiser and the first name on the leaderboard.
            </Intro>
            <label>
              Squad name
              <input
                required
                value={name}
                maxLength={42}
                autoComplete="off"
                placeholder="The Thursday Club"
                onChange={(e) => setClub({ ...club, name: e.target.value })}
              />
            </label>
            <label>
              Your nickname
              <input
                required
                value={admin}
                autoComplete="nickname"
                maxLength={22}
                placeholder="What your mates call you"
                onChange={(e) => setClub({ ...club, admin: e.target.value })}
              />
            </label>
            {demo && (
              <p className="setup-note">
                <FlaskConical size={18} />
                Try the steps with made-up names. Nothing here creates a real squad.
              </p>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <Intro title="Who’s playing?">
              Count yourself and the regulars. You can always make room for more in Admin.
            </Intro>
            <div className="setup-size">
              <label htmlFor="setup-size">Squad size</label>
              <div className="size-picker">
                <button
                  type="button"
                  aria-label="Remove one place"
                  disabled={capacity <= 4}
                  onClick={() => change({ capacity: capacity - 1 })}
                >
                  <Minus />
                </button>
                <select
                  id="setup-size"
                  value={capacity}
                  onChange={(e) => change({ capacity: Number(e.target.value) })}
                >
                  {Array.from({ length: MAX_PLAYERS - 3 }, (_, i) => (
                    <option key={i} value={i + 4}>
                      {i + 4} players
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label="Add one place"
                  disabled={capacity >= MAX_PLAYERS}
                  onClick={() => change({ capacity: capacity + 1 })}
                >
                  <Plus />
                </button>
              </div>
              <p aria-live="polite">
                {extra ? (
                  <>
                    If all {capacity} can play, four take the court and {counted(extra, 'player')}{' '}
                    {extra === 1 ? 'sits' : 'sit'} out. Choose fair rotation or a random draw each match.
                  </>
                ) : (
                  <>Four in, four on court. Add a fifth player later to start rotating.</>
                )}
              </p>
            </div>
            <label>
              Usual venue <small>Optional</small>
              <input
                maxLength={80}
                placeholder="e.g. Riverside Padel"
                autoComplete="off"
                value={settings.venue}
                onChange={(e) => change({ venue: e.target.value })}
              />
            </label>
          </>
        )}
        {step === 3 && (
          <>
            <Intro title="House rules.">
              Only players you approve can get in. Choose what they can do once they’re here.
            </Intro>
            <div className="setup-options">
              <Toggle on={settings.chat} onChange={(chat) => change({ chat })}>
                Match chat
                <small>Keep the latest 60 messages per match. Plenty of room for excuses.</small>
              </Toggle>
              <Toggle on={settings.photos} onChange={(photos) => change({ photos })}>
                Profile photos<small>Players can share a photo with the squad.</small>
              </Toggle>
              <Toggle on={settings.history} onChange={(history) => change({ history })}>
                Let everyone add past results
                <small>
                  {settings.history
                    ? 'Everyone can enter or import earlier scores.'
                    : 'Only you can enter or import earlier scores.'}
                </small>
              </Toggle>
            </div>
            <p className="setup-note">
              <ClipboardCheck size={18} />
              {name} · {capacity} players{settings.venue ? ' · ' + settings.venue : ''}
            </p>
          </>
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {!missing && (
          <div className="setup-actions">
            {step > 1 && (
              <button className="btn soft" disabled={busy} onClick={() => go(step - 1)} type="button">
                Back
              </button>
            )}
            <button className="btn primary" disabled={busy}>
              {busy
                ? step
                  ? 'Creating…'
                  : 'Checking…'
                : step === 0
                  ? 'Unlock setup'
                  : step === 3
                    ? demo
                      ? 'Preview squad'
                      : 'Create squad'
                    : 'Continue'}
            </button>
          </div>
        )}
        {step === 0 && (
          <a className="setup-alt" href="#app">
            Already a player? Open a private link
          </a>
        )}
      </form>
    </SetupFrame>
  )
}
export function RecoveryStep({
  club,
  link,
  refresh,
  next,
  demo = false,
}: StepProps & { link: string; next: () => void; refresh?: () => Promise<void> }) {
  const [saved, mark] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  return (
    <SetupFrame club={club} step={4} demo={demo}>
      <div className="setup-fields">
        <div className="setup-eyebrow">
          <CircleCheck size={17} />
          {demo ? 'Practice squad ready' : 'Squad created'}
        </div>
        <Intro title="Save your private link.">
          This gets you back in if you lose your last device. Anyone with it can take over as organiser.
        </Intro>
        {link ? (
          <div className="setup-vault">
            <span>
              <KeyRound size={19} />
              For you only
            </span>
            <p>
              {demo
                ? 'A live squad gives you a private recovery link here. This example won’t sign you in.'
                : 'Save it in a password manager or a secure file. The group invite comes next.'}
            </p>
            {demo ? (
              <button className="btn soft" onClick={() => mark(true)}>
                <Copy /> {saved ? 'Saved in preview' : 'Try saving the link'}
              </button>
            ) : (
              <div className="setup-vault-actions">
                <Share copy label="Copy recovery link" text={link} />
                <button
                  className="btn soft compact"
                  onClick={() => {
                    download(
                      'Padel Riot · Private organiser recovery link\n\nKeep this file private. Anyone with this link can take over your squad.\n\n' +
                        link +
                        '\n',
                      'Padel-Riot-Recovery.txt',
                    )
                    mark(true)
                  }}
                >
                  <Download />
                  {saved ? 'Download again' : 'Download'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="setup-vault">
            <span>
              <KeyRound size={19} />
              Did you save it?
            </span>
            <p>
              For privacy the original link disappears on refresh. If you need a new one, replacing it
              will disable the original.
            </p>
            <button
              className="btn soft"
              disabled={busy}
              onClick={async () => {
                wait(true)
                try {
                  await refresh?.()
                } catch (e) {
                  fail((e as Error).message)
                } finally {
                  wait(false)
                }
              }}
            >
              Replace recovery link
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="btn primary" disabled={busy} onClick={next}>
          Continue to invites
        </button>
        <small>You can replace this link later in Admin.</small>
      </div>
    </SetupFrame>
  )
}
export function InvitesStep({
  club,
  children,
  base,
  demo = false,
}: StepProps & { children: ReactNode; base: string }) {
  return (
    <SetupFrame club={club} step={5} demo={demo} exit={base}>
      <div className="setup-fields setup-invites">
        <Intro title="Get the group in.">
          Send the invite to your group chat. Ask each player for their four digits privately, then
          approve them here or in Admin.
        </Intro>
        {children}
        <div className="setup-actions">
          <a href={base} className="btn soft">
            {demo ? 'Explore demo' : 'Go to squad'}
          </a>
          <a href={base + '/book'} className="btn primary">
            <CalendarPlus />
            {demo ? 'Try a booking' : 'Add first match'}
          </a>
        </div>
      </div>
    </SetupFrame>
  )
}
export function SetupDemo() {
  const [club, create] = useState<ClubCard>(),
    [invites, start] = useState(false),
    [sample, send] = useState(false),
    [approved, accept] = useState(false)
  if (!club)
    return (
      <CreateSquad
        demo
        onCreate={async (data) => {
          create(data)
        }}
      />
    )
  if (!invites) return <RecoveryStep demo club={club} link="example" next={() => start(true)} />
  return (
    <InvitesStep club={club} demo base="#demo">
      <div className="setup-vault">
        <span>
          <MessageCircle size={18} />
          WhatsApp preview
        </span>
        <p>
          🎾 You’re invited to {club.name} on Padel Riot. Pick a nickname, then send me your four-digit
          code privately so I can let you in.
        </p>
        {!sample ? (
          <button className="btn soft" onClick={() => send(true)}>
            <Link2 />
            Simulate an invite
          </button>
        ) : approved ? (
          <div className="setup-celebrate" role="status">
            <Burst />
            <CircleCheck /> Sam’s in. That’s two of you.
          </div>
        ) : (
          <div className="setup-approval">
            <span>
              <Users size={18} /> Sam · <b>4826</b>
            </span>
            <button className="btn primary compact" onClick={() => accept(true)}>
              Approve
            </button>
          </div>
        )}
      </div>
      <small>
        Practice only. No invites go out. Continue with the sample players and their matches.
      </small>
    </InvitesStep>
  )
}
