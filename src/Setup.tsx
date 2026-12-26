import { paint, installation } from './design'
import { PhotoChoice } from './Photo'
import { ThemeSwitch, useTheme } from './Theme'
import { CloudTerms, stepView } from './Plan'
import { cloud } from './edition'
import { FeatureTour } from './Highlights'
import { shortLabel, problemText, LanguagePicker, tr, phrase } from './language'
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
  Settings2,
  ChevronDown,
  CircleCheck,
  CalendarPlus,
  FlaskConical,
  Link2,
  Copy,
  Cloud,
  RefreshCw,
  MessageCircle,
} from 'lucide-react'
import { groupName, nickname, settings as settingsRule } from '../shared/schema.js'
import { MAX_PLAYERS, type Preferences } from './display.js'
import { ZoneField } from './TimeZone'
import { defaults } from './SettingsFields'
import { SetupCode } from './SetupCode'
import { invitation } from './InviteTools'
import { Brand, Share, Toggle, Burst, download, counted } from './ui'

type ClubCard = {
  memberCount?: number
  name: string
  admin: string
  settings: Preferences
  photo?: string
}
type PracticeProps = { demo?: boolean; demoExit?: '#install' | '#install/cloudflare' }
type StepProps = PracticeProps & { club: ClubCard }
const stages = () => [tr('Squad'), shortLabel('Recovery'), tr('Invite')]

// A live club pass. The miniature court always has four positions, regardless of roster size.
function ClubPass({ club, ready }: StepProps & { ready: boolean }) {
  const {
    name,
    admin,
    settings: { venue, capacity },
  } = club
  return (
    <aside className="setup-pass" aria-label={ready ? tr('Squad live') : tr('Squad preview')}>
      <div className="pass-banner">
        <span>
          <span className="pass-light" />
          {ready ? tr('Squad live') : tr('Squad preview')}
        </span>
        <span>
          {capacity
            ? String(club.memberCount ?? 1).padStart(2, '0') + ' / ' + String(capacity).padStart(2, '0')
            : tr('No squad size limit')}
        </span>
      </div>
      <div className="pass-title">
        <strong className={name.length > 24 ? 'long' : name.length > 13 ? 'medium' : ''}>
          {name.trim() || tr('Your squad')}
        </strong>
        <span>
          <MapPin size={16} />
          {venue.trim() || tr('Home court')}
        </span>
      </div>
      <div className="pass-court" aria-hidden="true">
        <svg viewBox="0 0 360 184" fill="none">
          <rect x="3" y="3" width="354" height="178" rx="5" stroke="currentColor" strokeWidth="3" />
          <path d="M55 3V181M305 3V181M50 92H310" stroke="currentColor" strokeWidth="2.6" />
          <path d="M180 0V184" stroke={installation.net} strokeWidth="6" />
          <path d="M180 0V184" stroke={paint.white} strokeWidth="2" strokeDasharray="2 2" />
        </svg>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={'pass-player spot-' + i}>
            {i ? (
              <Plus size={20} />
            ) : club.photo ? (
              <img src={club.photo} alt="" />
            ) : (
              Array.from(admin.trim())[0]?.toUpperCase() || '1'
            )}
          </span>
        ))}
        <i className="pass-ball" />
      </div>
      <div className="pass-foot">
        <span>
          <ShieldCheck size={18} />
          {phrase('{0} · Organiser', <b>{admin.trim() || tr('You')}</b>)}
        </span>
        <div className="pass-spots" aria-hidden="true">
          {Array.from({ length: capacity || 4 }, (_, i) => (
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
    if (!demo) stepView(['', 'details', 'recovery', 'invites'][step] || '')
    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [step, demo])
  return (
    <main className={useTheme() ? 'app organiser' : 'app organiser day'}>
      <header className="setup-mast">
        <Brand href={exit || '#top'} />
        <ThemeSwitch />
        <LanguagePicker />
        {demo ? (
          <span className="setup-test">
            <FlaskConical size={16} /> {tr('Practice run')}
          </span>
        ) : (
          <span className="setup-safe">
            <LockKeyhole size={15} /> {tr('Private setup')}
          </span>
        )}
        {exit && (
          <a className="setup-leave" href={exit}>
            {demo ? tr('Exit') : tr('Close')}
          </a>
        )}
      </header>
      <div className="setup-stage">
        <div className="setup-work entry-card" ref={main}>
          {step > 0 && (
            <nav className="setup-track" aria-label={tr('Squad setup progress')}>
              {stages().map((stage, i) => (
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
        <div className="setup-preview">
          <ClubPass club={club} ready={(step > 1 || club.memberCount !== undefined) && !demo} />
          {step > 0 && <FeatureTour key={step} start={step === 1 ? 0 : step + 1} />}
        </div>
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

import { Conduct } from './Safety'
/** The name someone typed on the website before coming here. */
function nameFromWebsite() {
  const name = new URLSearchParams(location.search).get('squad')?.trim() ?? ''
  return groupName.safeParse(name).success ? name : ''
}

export function CreateSquad({
  initialCode,
  check,
  onCreate,
  demo = false,
  demoExit,
  missing = false,
}: PracticeProps & {
  initialCode?: string
  check?: (code: string) => Promise<void>
  onCreate: (club: ClubCard, setup?: string) => Promise<void>
  missing?: boolean
}) {
  const [club, setClub] = useState<ClubCard>(() => ({
    name: demo ? 'The Thursday Club' : nameFromWebsite(),
    admin: demo ? tr('Alex') : '',
    settings: {
      ...defaults,
      capacity: cloud && !demo ? 0 : defaults.capacity,
      venue: demo ? 'Riverside Padel' : '',
    },
  }))
  // It's in the form now, so it doesn't need to stay in the address.
  useEffect(() => {
    const url = new URL(location.href)
    if (demo || !url.searchParams.has('squad')) return
    url.searchParams.delete('squad')
    history.replaceState(history.state, '', url)
  }, [demo])
  const [step, advance] = useState(check && !initialCode ? 0 : 1),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [code, type] = useState(initialCode || ''),
    [visible, show] = useState(false)
  const { name, admin, settings } = club
  const upload =
    typeof document !== 'undefined' ? document.documentElement.dataset.riotUpload : undefined
  const zip = upload && /^Padel-Riot-[0-9a-f]{6}\.zip$/.test(upload) ? upload : undefined
  const [reading, read] = useState(false)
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
    if (lock.current || missing || reading) return
    if (step === 1 && (!groupName.safeParse(name).success || !nickname.safeParse(admin).success))
      return fail(tr('Enter a squad name and your nickname. Use plain text on one line.'))
    lock.current = true
    setBusy(true)
    fail('')
    try {
      if (step === 0) {
        await check!(code.trim())
        if (mounted.current) go(1)
      } else
        await onCreate({ ...club, name: name.trim(), admin: admin.trim() }, code.trim() || undefined)
    } catch (e) {
      if (!demo) stepView('setupError')
      if (step === 1 && check && /setup code/.test((e as Error).message)) advance(0)
      fail(problemText((e as Error).message))
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <SetupFrame club={club} step={step} demo={demo} exit={demo ? demoExit || '#demo/admin' : '#app'}>
      <form onSubmit={submit} className="setup-fields">
        {step === 0 && (
          <>
            <div className="setup-eyebrow">
              <Cloud size={18} /> {tr('Cloudflare · First visit')}
            </div>
            {missing ? (
              <>
                <Intro title={tr('One setting left.')}>
                  {tr(
                    'Your app is online. Add a private setup code in Cloudflare to unlock it for the organiser.',
                  )}
                </Intro>
                <ol className="setup-tips">
                  <li>
                    {phrase(
                      'Open your Worker in Cloudflare. Choose {0}, then {1}.',
                      <b>{tr('Settings')}</b>,
                      <b>{tr('Variables and Secrets')}</b>,
                    )}
                  </li>
                  <li>
                    {phrase(
                      'Add a {0} called {1}. Use a fresh random password with 24 characters and no spaces. Save it somewhere private.',
                      <b>{tr('Secret')}</b>,
                      <code>RIOT_SETUP_CODE</code>,
                    )}
                  </li>
                  <li>{tr('Deploy your change, then come back here.')}</li>
                </ol>
                <a
                  className="btn soft"
                  href="https://dash.cloudflare.com/?to=/:account/workers-and-pages"
                  target="_blank"
                  rel="noreferrer"
                >
                  {tr('Open Cloudflare')}
                </a>
                <button className="btn primary" onClick={() => location.reload()} type="button">
                  <RefreshCw />
                  {tr('Check again')}
                </button>
              </>
            ) : (
              <>
                <Intro title={tr('Unlock your clubhouse.')}>
                  {phrase(
                    '{0} It works until your first squad is created.',
                    zip ? (
                      <>
                        {tr('Paste the setup code you saved with')} <b>{zip}</b>.
                      </>
                    ) : (
                      tr('Paste the private setup code you saved during deployment.')
                    ),
                  )}
                </Intro>
                <SetupCode code={code} visible={visible} reveal={show} edit={type} />
                <details className="setup-help">
                  <summary>{tr('Lost the code?')}</summary>
                  <p>
                    {zip ? (
                      <>
                        {tr(
                          'Reopen the browser installer and save a fresh code and ZIP. Upload the new ZIP to the',
                        )}{' '}
                        <b>{tr('same Pages project')}</b>{' '}
                        {tr(
                          'as a production deployment. Keep the existing database connected. Open the main project address and check that the filename matches.',
                        )}
                      </>
                    ) : (
                      <>
                        {tr('Before you create a squad, you can replace the')} <b>RIOT_SETUP_CODE</b>{' '}
                        {tr(
                          'secret under your Worker’s Settings in Cloudflare. If you used the desktop installer, reopen it from the same folder instead.',
                        )}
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
            <Intro title={tr('Name your squad.')}>
              {tr(
                'The group chat name will do. You’ll be the organiser and the first name on the leaderboard.',
              )}
            </Intro>
            <label>
              {tr('Squad name')}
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
              {tr('Your nickname')}
              <input
                required
                value={admin}
                autoComplete="nickname"
                maxLength={22}
                placeholder={tr('What your mates call you')}
                onChange={(e) => setClub({ ...club, admin: e.target.value })}
              />
            </label>
            {settings.photos && (
              <PhotoChoice
                person={{ id: 'me', name: admin.trim() || tr('You') }}
                photo={club.photo}
                change={(photo) => setClub((prev) => ({ ...prev, photo: photo || undefined }))}
                loading={read}
              />
            )}
            {cloud && !demo && (
              <p className="setup-note setup-pricing">
                <LockKeyhole size={18} />
                <span>
                  <CloudTerms />{' '}
                  <a
                    href="/about.html"
                    target="_blank"
                    rel="noreferrer"
                    style={{ textDecoration: 'underline' }}
                  >
                    {tr('About Cloud')}
                  </a>
                </span>
              </p>
            )}
            {!demo && <Conduct />}
            {demo && (
              <p className="setup-note">
                <FlaskConical size={18} />
                {tr('Try the steps with made-up names. Nothing here creates a real squad.')}
              </p>
            )}
          </>
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {!missing && (
          <div className="setup-actions">
            <button className="btn primary" disabled={busy || reading}>
              {busy
                ? step
                  ? tr('Creating…')
                  : tr('Checking…')
                : step === 0
                  ? tr('Unlock setup')
                  : demo
                    ? tr('Preview squad')
                    : tr('Create squad')}
            </button>
          </div>
        )}
        {step === 0 && (
          <a className="setup-alt" href="#app">
            {tr('Already a player? Open a private link')}
          </a>
        )}
      </form>
    </SetupFrame>
  )
}
export function RecoveryStep({
  club,
  link,
  revisit = false,
  savedBefore = false,
  onSaved,
  refresh,
  next,
  demo = false,
  demoExit,
}: StepProps & {
  link: string
  revisit?: boolean
  savedBefore?: boolean
  onSaved?: () => Promise<void>
  next: () => void
  refresh?: () => Promise<void>
}) {
  const [saved, mark] = useState(savedBefore),
    [downloaded, setDownloaded] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  async function confirmSave() {
    if (busy || saved) return
    wait(true)
    fail('')
    try {
      await onSaved?.()
      mark(true)
    } catch (e) {
      fail(problemText((e as Error).message))
    } finally {
      wait(false)
    }
  }
  return (
    <SetupFrame club={club} step={revisit ? 0 : 2} demo={demo} exit={demoExit}>
      <div className="setup-fields">
        <div className="setup-eyebrow">
          <CircleCheck size={17} />
          {revisit ? tr('Organiser recovery') : demo ? tr('Practice squad ready') : tr('Squad created')}
        </div>
        <Intro title={tr('Save your private link.')}>
          {tr(
            'This gets you back in if you lose your last device. Anyone with it can take over as organiser.',
          )}
        </Intro>
        {link ? (
          <div className="setup-vault">
            <span>
              <KeyRound size={19} />
              {tr('For you only')}
            </span>
            <p>
              {demo
                ? tr(
                    'A live squad gives you a private recovery link here. This example won’t sign you in.',
                  )
                : revisit
                  ? tr(
                      'Keep your organiser recovery link in a password manager. You can replace a lost link here.',
                    )
                  : tr('Save it in a password manager or a secure file. The group invite comes next.')}
            </p>
            {demo ? (
              <button className="btn soft" onClick={() => mark(true)}>
                <Copy /> {saved ? tr('Saved in preview') : tr('Try saving the link')}
              </button>
            ) : (
              <div className="setup-vault-actions">
                <Share copy label={tr('Copy recovery link')} text={link} onSaved={confirmSave} />
                <button
                  className="btn soft compact"
                  onClick={() => {
                    download(
                      tr(
                        'Padel Riot · Private organiser recovery link\n\nKeep this file private. Anyone with this link can take over your squad.\n\n{0}\n',
                        link,
                      ),
                      'Padel-Riot-Recovery.txt',
                    )
                    setDownloaded(true)
                    void confirmSave()
                  }}
                >
                  <Download />
                  {downloaded ? tr('Download again') : tr('Download')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="setup-vault">
            <span>
              <KeyRound size={19} />
              {tr('Did you save it?')}
            </span>
            <p>
              {tr(
                'For privacy the original link disappears on refresh. If you need a new one, replacing it will disable the original.',
              )}
            </p>
            <button
              className="btn soft"
              disabled={busy}
              onClick={async () => {
                wait(true)
                try {
                  await refresh?.()
                } catch (e) {
                  fail(problemText((e as Error).message))
                } finally {
                  wait(false)
                }
              }}
            >
              {tr('Replace recovery link')}
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {saved || demo ? (
          <button className="btn primary" disabled={busy} onClick={next}>
            {revisit ? tr('Back to Home') : tr('Continue to invites')}
          </button>
        ) : (
          <button className="btn soft" disabled={busy} onClick={next}>
            {revisit ? tr('Back to Home') : tr('Remind me on Home')}
          </button>
        )}
        <small>{tr('You can replace this link later in Admin.')}</small>
      </div>
    </SetupFrame>
  )
}
export function FinishSetup({
  club,
  busy = false,
  save,
  usage,
}: {
  club: ClubCard
  busy?: boolean
  save: (value: Preferences) => Promise<boolean>
  usage?: ReactNode
}) {
  const [settings, update] = useState(club.settings)
  const [saved, savedIt] = useState(false)
  const [error, fail] = useState('')
  const capacity = settings.capacity,
    extra = capacity - 4,
    max = MAX_PLAYERS
  function change(prefs: Partial<Preferences>) {
    savedIt(false)
    fail('')
    update({ ...settings, ...prefs })
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const parsed = settingsRule.safeParse({ ...settings, venue: settings.venue.trim() })
    if (!parsed.success) return fail(tr('Check the venue name. Use plain text on one line.'))
    if (await save(parsed.data)) {
      update(parsed.data)
      savedIt(true)
    }
  }
  return (
    <details className="card finish-setup">
      {/* The new invite expands above this row. Avoid a tap landing mid-move. */}
      <summary inert={busy}>
        <Settings2 aria-hidden="true" />
        <span>
          <b>{tr('Finish setting up')}</b>
          <small>{tr('Squad size, court time and house rules')}</small>
        </span>
        <ChevronDown aria-hidden="true" />
      </summary>
      <form className="setup-fields" onSubmit={submit}>
        {!capacity ? (
          <div className="setup-note open-roster">
            <ShieldCheck size={18} />
            <div>
              <strong>{tr('No squad size limit')}</strong>
              <p>{tr('Invite your whole group. Four play each match and everyone else rotates.')}</p>
            </div>
          </div>
        ) : (
          <div className="setup-size">
            <label htmlFor="setup-size">{tr('Squad size')}</label>
            <div className="size-picker">
              <button
                type="button"
                aria-label={tr('Remove one place')}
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
                {Array.from({ length: max - 3 }, (_, i) => (
                  <option key={i} value={i + 4}>
                    {phrase('{0} players', i + 4)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={tr('Add one place')}
                disabled={capacity >= max}
                onClick={() => change({ capacity: capacity + 1 })}
              >
                <Plus />
              </button>
            </div>
            <p aria-live="polite">
              {extra ? (
                <>
                  {phrase(
                    'If all {0} can play, four take the court and {1} {2} out. Choose fair rotation or a random draw each match.',
                    capacity,
                    counted(extra, 'player'),
                    extra === 1 ? tr('sits') : tr('sit'),
                  )}
                </>
              ) : (
                <>{tr('Four in, four on court. Add a fifth player later to start rotating.')}</>
              )}
            </p>
          </div>
        )}
        <label>
          {tr('Usual venue')} <small>{tr('Optional')}</small>
          <input
            maxLength={80}
            placeholder={tr('e.g. Riverside Padel')}
            autoComplete="off"
            value={settings.venue}
            onChange={(e) => change({ venue: e.target.value })}
          />
        </label>
        <ZoneField value={settings.timeZone} onChange={(timeZone) => change({ timeZone })} />
        <div className="setup-options">
          <Toggle on={settings.chat} onChange={(chat) => change({ chat })}>
            {tr('Match chat')}
            <small>{tr('Keep the latest 60 messages per match. Plenty of room for excuses.')}</small>
          </Toggle>
          <Toggle on={settings.photos} onChange={(photos) => change({ photos })}>
            {tr('Profile photos')}
            <small>{tr('Anyone with a valid squad invite can see player photos.')}</small>
          </Toggle>
          <Toggle on={settings.history} onChange={(history) => change({ history })}>
            {tr('Let everyone add past results')}
            <small>
              {settings.history
                ? tr('Everyone can enter or import earlier scores.')
                : tr('Only you can enter or import earlier scores.')}
            </small>
          </Toggle>
        </div>
        {error && (
          <small role="alert" className="error">
            {error}
          </small>
        )}
        <button className="btn primary" disabled={busy}>
          {tr('Save settings')}
        </button>
        {saved && <small role="status">{tr('Squad settings saved')}</small>}
      </form>
      {usage}
    </details>
  )
}

export function InvitesStep({
  club,
  busy = false,
  children,
  more,
  base,
  demo = false,
  demoExit,
}: StepProps & { children: ReactNode; more?: ReactNode; base: string; busy?: boolean }) {
  return (
    <SetupFrame club={club} step={3} demo={demo} exit={demoExit || base}>
      <div className="setup-fields setup-invites">
        <Intro title={tr('Get the group in.')}>
          {tr('Share the invite in your group chat. Approve friends here or in Notifications.')}
        </Intro>
        {children}
        <div className="setup-actions">
          <a
            href={busy ? undefined : demoExit || base}
            role={busy ? 'link' : undefined}
            aria-disabled={busy || undefined}
            className="btn soft"
            onClick={(event) => {
              if (busy) return event.preventDefault()
              if (!demo) stepView('finish')
            }}
          >
            {demoExit ? tr('Back to setup') : demo ? tr('Explore demo') : tr('Go to squad')}
          </a>
          <a
            href={busy ? undefined : base + '/book'}
            role={busy ? 'link' : undefined}
            aria-disabled={busy || undefined}
            className="btn primary"
            onClick={(event) => {
              if (busy) return event.preventDefault()
              if (!demo) stepView('finish')
            }}
          >
            <CalendarPlus />
            {demo ? tr('Try a booking') : tr('Add first match')}
          </a>
        </div>
        {more}
      </div>
    </SetupFrame>
  )
}
export function SetupDemo({ exit }: { exit?: '#install' | '#install/cloudflare' }) {
  const [club, create] = useState<ClubCard>(),
    [invites, start] = useState(false),
    [sample, send] = useState(false),
    [approved, accept] = useState(false)
  if (!club)
    return (
      <CreateSquad
        demo
        demoExit={exit}
        onCreate={async (data) => {
          create(data)
        }}
      />
    )
  if (!invites)
    return <RecoveryStep demo demoExit={exit} club={club} link="example" next={() => start(true)} />
  return (
    <InvitesStep club={club} demo demoExit={exit} base="#demo">
      <div className="setup-vault">
        <span>
          <MessageCircle size={18} />
          {tr('WhatsApp preview')}
        </span>
        <p>{invitation(club.name)}</p>
        {!sample ? (
          <button className="btn soft" onClick={() => send(true)}>
            <Link2 />
            {tr('Simulate an invite')}
          </button>
        ) : approved ? (
          <div className="setup-celebrate" role="status">
            <Burst />
            <CircleCheck /> {tr('Sam’s in. That’s two of you.')}
          </div>
        ) : (
          <div className="setup-approval">
            <span>
              <Users size={18} /> {tr('{0} wants in', 'Sam')}
            </span>
            <button className="btn primary compact" onClick={() => accept(true)}>
              {tr('Approve')}
            </button>
          </div>
        )}
      </div>
      <small>
        {tr('Practice only. No invites go out. Continue with the sample players and their matches.')}
      </small>
      <FinishSetup
        club={club}
        save={async (settings) => {
          create({ ...club, settings, ...(!settings.photos ? { photo: undefined } : {}) })
          return true
        }}
      />
    </InvitesStep>
  )
}
