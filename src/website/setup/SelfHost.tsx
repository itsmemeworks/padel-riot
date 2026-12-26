// Running it yourself, one step at a time. The setup code is made here, stays in
// this component and never reaches an address, storage or the network.
import { ArrowLeft, ArrowRight, Check, Clipboard, Cloud, FlaskConical, Wrench } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { newInstallCode } from '../../../shared/install'
import { upstream } from '../../../shared/source'
import { deployment, sitePrefix } from '../../edition'
import { GitHubMark } from '../../GitHubMark'
import { LanguagePicker, phrase, tr } from '../../language'
import { SetupDemo } from '../../Setup'
import { SetupCode } from '../../SetupCode'
import { Choice } from '../kit'
import { terms } from '../launch'
import { SKIES } from '../scenes'
import { commands, hostFrom, PORT } from './commands'
import { Comparison } from './Comparison'
import '../website.css'

const HOME = { github: '#install', cloudflare: '#install/cloudflare' } as const
type Way = keyof typeof HOME
const WAYS = ['github', 'cloudflare'] as const satisfies readonly Way[]
const STEPS = 4
type Progress = { open: number; done: readonly boolean[] }
const start: Progress = { open: 0, done: Array<boolean>(STEPS).fill(false) }
const finished = (progress: Progress) => progress.done.every(Boolean)

export function SelfHost({ route }: { route: string }) {
  // Both live here so that a practice run gives them back untouched.
  const [code] = useState(newInstallCode)
  const [progress, setProgress] = useState<Record<Way, Progress>>({ cloudflare: start, github: start })
  const [address, setAddress] = useState<Address>({ who: 'mates', typed: '' })
  const [saved, setSaved] = useState(false)
  const last = useRef<Way>('github')
  const practice = route === 'install/practice'
  const way: Way = practice ? last.current : route === 'install/cloudflare' ? 'cloudflare' : 'github'
  useEffect(() => {
    last.current = way
  }, [way])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [practice])
  // Cloudflare is waiting for a code that nobody has copied yet.
  const risky = !saved && progress.cloudflare.done.some(Boolean) && !finished(progress.cloudflare)
  useEffect(() => {
    if (!risky) return
    const stay = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', stay)
    return () => removeEventListener('beforeunload', stay)
  }, [risky])
  if (practice) return <SetupDemo exit={HOME[way]} />
  return (
    <Page
      way={way}
      live={WAYS.some((w) => finished(progress[w]))}
      column={(own, celebrate) => (
        <Column
          key={own}
          way={own}
          shown={own === way}
          progress={progress[own]}
          update={(next) => setProgress((all) => ({ ...all, [own]: next }))}
          celebrate={celebrate}
          steps={(next) => {
            // With both ways on screen, the practice run has to come back to this one.
            const practise = <Practise from={() => (last.current = own)} />
            return own === 'cloudflare'
              ? cloudflareSteps({ code, saved: () => setSaved(true), next, practise })
              : githubSteps({ address, setAddress, next, practise })
          }}
        />
      )}
    />
  )
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const about = (way: Way) =>
  way === 'github'
    ? { mark: <GitHubMark />, title: tr('On your own server'), gist: tr('From GitHub, in a terminal.') }
    : {
        mark: <Cloud size={24} aria-hidden="true" />,
        title: tr('On Cloudflare'),
        gist: tr('Quicker, if you have an account.'),
      }

/** Both ways side by side. A phone has room for one, so it gets a switch. */
function Page({
  way,
  live,
  column,
}: {
  way: Way
  live: boolean
  column: (way: Way, celebrate: () => void) => ReactNode
}) {
  const title = useRef<HTMLHeadingElement>(null)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const look = () => setScrolled(scrollY > 12)
    look()
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [])
  // The toolbars on a phone, and the page past both of its ends.
  useEffect(() => {
    const theme = document.querySelector('meta[name=theme-color]')
    const before = theme?.getAttribute('content')
    document.documentElement.style.backgroundColor = SKIES.lilac
    theme?.setAttribute('content', SKIES.lilac)
    return () => {
      document.documentElement.style.backgroundColor = ''
      if (before) theme?.setAttribute('content', before)
    }
  }, [])
  function celebrate() {
    title.current?.focus({ preventScroll: true })
    scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' })
  }
  return (
    <div className="rw su" data-sky="lilac">
      <div className="rw-stage" aria-hidden="true" />
      <header className={'rw-header' + (scrolled ? ' rw-solid' : '')} data-sky="lilac">
        <div className="rw-bar">
          <a className="rw-brand" href="#top" aria-label={tr('Padel Riot home')}>
            <img src={sitePrefix + '/wordmark-line-on-light.svg'} alt="" />
            <img className="rw-badge" src={sitePrefix + '/racket-on-light.svg'} alt="" />
          </a>
          <LanguagePicker />
          <a className="rw-btn su-back" href="#hosting">
            <ArrowLeft size={19} aria-hidden="true" />
            {tr('Let us run it')}
          </a>
        </div>
      </header>
      <main>
        <div className="su-intro">
          <div>
            <h1 className="rw-title" ref={title} tabIndex={-1}>
              {live ? tr('It’s up and running') : tr('Run it yourself')}
            </h1>
            <p>
              {live
                ? tr('Your club is live. Send the invite and get a match in.')
                : tr(
                    'Same app, free for good. It’s four steps for one of you, then it’s yours to look after.',
                  )}
            </p>
          </div>
          {!live && (
            <a className="su-cloud" href="#hosting">
              <span>
                <b>{tr('Rather just play? We’ll run it for you.')}</b> {terms.short()}
              </span>
              <ArrowRight size={24} aria-hidden="true" />
            </a>
          )}
        </div>
        <nav className="su-switch" aria-label={tr('Where will it live?')}>
          {WAYS.map((w) => {
            const { mark, title, gist } = about(w)
            return (
              <a key={w} href={HOME[w]} aria-current={w === way ? 'page' : undefined}>
                {mark}
                <span>
                  <b>{title}</b> {gist}
                </span>
              </a>
            )
          })}
        </nav>
        <div className="su-ways">{WAYS.map((w) => column(w, celebrate))}</div>
        <Afterwards />
        <Comparison />
      </main>
    </div>
  )
}

/** `gist` says what a step takes before it's opened, so nobody starts blind. */
type Step = { title: string; gist: string; body: ReactNode }

function Column({
  way,
  shown,
  progress: { open, done },
  update,
  celebrate,
  steps,
}: {
  way: Way
  shown: boolean
  progress: Progress
  update: (next: Progress) => void
  celebrate: () => void
  steps: (next: ReactNode) => Step[]
}) {
  const list = useRef<HTMLOListElement>(null)
  const id = useId()
  const { mark, title, gist } = about(way)
  function finish() {
    const now = done.map((d, i) => d || i === open)
    const next = now.indexOf(false)
    update({ open: next, done: now })
    // Once the next step has opened, or the headline has changed.
    requestAnimationFrame(() => {
      if (next < 0) return celebrate()
      const target = list.current?.querySelectorAll<HTMLElement>('.su-head')[next]
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' })
    })
  }
  const next = (
    <button type="button" className="rw-btn su-next" onClick={finish}>
      <Check size={20} strokeWidth={3} aria-hidden="true" />
      {open === STEPS - 1 ? tr('It’s up and running') : tr('Done. Next step')}
    </button>
  )
  return (
    <section className="su-way" data-way={way} data-shown={shown || undefined} aria-labelledby={id}>
      <header className="su-name">
        {mark}
        <div>
          <h2 id={id}>{title}</h2>
          <p>{gist}</p>
        </div>
      </header>
      <div>
        <ol className="su-steps" ref={list}>
          {steps(next).map(({ title, gist, body }, i) => (
            <li key={i} data-open={open === i || undefined} data-done={done[i] || undefined}>
              <h3>
                <button
                  type="button"
                  className="su-head"
                  aria-expanded={open === i}
                  aria-controls={open === i ? id + i : undefined}
                  onClick={() => update({ open: open === i ? -1 : i, done })}
                >
                  <span className="su-seat">
                    {done[i] ? <Check size={24} strokeWidth={3.5} aria-hidden="true" /> : i + 1}
                  </span>
                  <span>
                    {title}
                    {done[i] ? (
                      <span className="sr"> {tr('Finished')}</span>
                    ) : (
                      open !== i && <small>{gist}</small>
                    )}
                  </span>
                </button>
              </h3>
              {open === i && (
                <div className="su-body" id={id + i}>
                  {body}
                </div>
              )}
            </li>
          ))}
        </ol>
        <Notes way={way} />
      </div>
    </section>
  )
}

const docs = upstream + '/blob/main/docs/'
const GUIDES = {
  github: { full: 'self-hosting.md', backup: 'archives.md' },
  cloudflare: { full: 'cloudflare.md', backup: 'cloudflare.md#back-up-your-squad' },
} as const

/** What only matters if you pick this one. */
function Notes({ way }: { way: Way }) {
  return (
    <div className="su-notes">
      <p className="su-guides">
        <a className="rw-link" href={docs + GUIDES[way].full} target="_blank" rel="noreferrer">
          {tr('Read the full guide')}
        </a>
        <a className="rw-link" href={docs + GUIDES[way].backup} target="_blank" rel="noreferrer">
          {tr('Backup and upgrade guide')}
        </a>
      </p>
      {way === 'cloudflare' && (
        <>
          <p>
            {phrase(
              'You can start on Cloudflare’s free plan. {0} apply.',
              <a
                className="rw-link"
                href="https://developers.cloudflare.com/workers/platform/pricing/"
                target="_blank"
                rel="noreferrer"
              >
                {tr('Cloudflare usage limits')}
              </a>,
            )}
          </p>
          <details>
            <summary>{tr('Prefer to skip the Git connection?')}</summary>
            <p>
              {phrase(
                '{0} and unzip it. With Node.js 24 installed, open “Install on Cloudflare” on Mac or Windows. It creates its own code.',
                <a className="rw-link" href={upstream + '/archive/refs/heads/main.zip'} rel="noreferrer">
                  {tr('Download the desktop installer')}
                </a>,
              )}
            </p>
          </details>
        </>
      )}
    </div>
  )
}

/** True wherever it lives. */
function Afterwards() {
  return (
    <div className="su-extras">
      <div className="su-after">
        <Wrench size={22} aria-hidden="true" />
        <p>
          <b>{tr('From then on')}</b>{' '}
          {tr('You install the updates, keep the backups and fix it if it breaks.')}
        </p>
      </div>
      <p>
        {tr(
          'Anyone with the address can see the sign-in screen. Only players you approve see your matches.',
        )}{' '}
        <span>
          <b>{tr('Stuck?')}</b>{' '}
          <a className="rw-link" href={upstream + '/discussions/5'} target="_blank" rel="noreferrer">
            {tr('Join the discussion')}
          </a>
        </span>
      </p>
    </div>
  )
}

/** Copy, or leave the text selected where the browser won't. */
function useCopy(refused: () => void) {
  const [copied, set] = useState(false)
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(set, 2500, false)
    return () => clearTimeout(id)
  }, [copied])
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      set(true)
      return true
    } catch {
      refused()
      return false
    }
  }
  return [copied, copy] as const
}

// ---------- on Cloudflare

function YourCode({ code, saved }: { code: string; saved: () => void }) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [show, reveal] = useState(false)
  const [manual, select] = useState(false)
  const [copied, copy] = useCopy(() => {
    reveal(true)
    select(true)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.select()
    })
  })
  return (
    <>
      <SetupCode code={code} visible={show} reveal={reveal} input={input} />
      <button
        type="button"
        className="rw-btn soft"
        onClick={async () => {
          if (await copy(code)) saved()
        }}
      >
        {copied ? <Check size={19} aria-hidden="true" /> : <Clipboard size={19} aria-hidden="true" />}
        {copied ? tr('Code copied') : tr('Copy setup code')}
      </button>
      <span className="su-told" role="status">
        {manual && show ? tr('Copy the selected code.') : ''}
      </span>
    </>
  )
}

function CopyAgain({ code, saved }: { code: string; saved: () => void }) {
  const [refused, refuse] = useState(false)
  const [copied, copy] = useCopy(() => refuse(true))
  return (
    <>
      <button
        type="button"
        className="su-copy"
        aria-label={copied ? tr('Code copied') : tr('Copy setup code')}
        onClick={async () => {
          if (await copy(code)) saved()
        }}
      >
        {copied ? <Check size={17} aria-hidden="true" /> : <Clipboard size={17} aria-hidden="true" />}
        {copied ? tr('Copied') : tr('Copy')}
      </button>
      <span role="status">{refused && !copied ? tr('Copy it from step 1.') : ''}</span>
    </>
  )
}

function cloudflareSteps({
  code,
  saved,
  next,
  practise,
}: {
  code: string
  saved: () => void
  next: ReactNode
  practise: ReactNode
}): Step[] {
  return [
    {
      title: tr('Save your setup code'),
      gist: tr('You’ll need it twice.'),
      body: (
        <>
          <p>
            {tr('It proves the new club is yours. Keep it somewhere private, like a password manager.')}
          </p>
          <YourCode code={code} saved={saved} />
          <p className="rw-fine">{tr('Keep this tab open. Reloading makes a new code.')}</p>
          {next}
        </>
      ),
    },
    {
      title: tr('Make a private copy'),
      gist: tr('Takes a Cloudflare account, and GitHub or GitLab.'),
      body: (
        <>
          <ul>
            <li>{tr('Open Cloudflare. Sign in, or make a free account.')}</li>
            <li>{tr('Connect GitHub or GitLab. Your copy of the app lives there.')}</li>
            <li>{tr('Tick “Create private Git repository” and give your club a unique name.')}</li>
          </ul>
          <div className="rw-row">
            <a className="rw-btn soft" href={deployment} target="_blank" rel="noreferrer">
              <Cloud size={20} aria-hidden="true" /> {tr('Deploy to Cloudflare')}
            </a>
            {next}
          </div>
        </>
      ),
    },
    {
      title: tr('Fill in the form'),
      gist: tr('Five settings, then a build.'),
      body: (
        <>
          <dl className="su-form">
            <dt>Select D1 database</dt>
            <dd>
              <b>+ Create new</b>
            </dd>
            <dt>RIOT_SETUP_CODE</dt>
            <dd>
              <CopyAgain code={code} saved={saved} />
            </dd>
            <dt>RIOT_INSTALL</dt>
            <dd>{phrase('Leave it as {0}', <b>single</b>)}</dd>
            <dt>Build / deploy command</dt>
            <dd>{tr('Leave them as they are')}</dd>
            <dt>Enable Preview builds</dt>
            <dd>
              <b>{tr('Off')}</b>
            </dd>
          </dl>
          <p>{phrase('Press {0} and wait for the build to finish.', <b>Deploy</b>)}</p>
          {next}
        </>
      ),
    },
    {
      title: tr('Open your new address'),
      gist: tr('Paste the code and name your squad.'),
      body: (
        <>
          <ul>
            <li>{phrase('Press {0} on Cloudflare and paste the same setup code.', <b>Visit</b>)}</li>
            <FirstVisit />
          </ul>
          <div className="rw-row">
            {practise}
            {next}
          </div>
        </>
      ),
    },
  ]
}

const FirstVisit = () => (
  <>
    <li>
      {tr('Name your squad and save your recovery link. It gets you back in if you lose your phone.')}
    </li>
    <li>{tr('Send the invite to the group chat, then let your mates in.')}</li>
  </>
)
const Practise = ({ from }: { from: () => void }) => (
  <a className="rw-btn soft" href="#install/practice" onClick={from}>
    <FlaskConical size={19} aria-hidden="true" /> {tr('Practise first')}
  </a>
)

// ---------- from GitHub, on your own server

type Address = { who: 'me' | 'mates'; typed: string }

function Commands({ lines, name }: { lines: readonly string[]; name: string }) {
  const box = useRef<HTMLElement>(null)
  const [copied, copy] = useCopy(() => {
    const range = document.createRange()
    range.selectNodeContents(box.current!)
    getSelection()?.removeAllRanges()
    getSelection()?.addRange(range)
  })
  return (
    <div className="su-commands">
      <pre tabIndex={0} role="region" aria-label={name}>
        <code ref={box}>{lines.join('\n')}</code>
      </pre>
      <button type="button" className="su-copy" onClick={() => void copy(lines.join('\n'))}>
        {copied ? <Check size={17} aria-hidden="true" /> : <Clipboard size={17} aria-hidden="true" />}
        {copied ? tr('Copied') : tr('Copy')}
      </button>
    </div>
  )
}

function githubSteps({
  address,
  setAddress,
  next,
  practise,
}: {
  address: Address
  setAddress: (next: Address) => void
  next: ReactNode
  practise: ReactNode
}): Step[] {
  const { who, typed } = address
  const host = hostFrom(typed)
  const mates = who === 'mates'
  return [
    {
      title: tr('Get the code'),
      gist: tr('Takes Git, Node.js 24 and four commands.'),
      body: (
        <>
          <p>
            {phrase(
              'On a Mac or Linux machine with Git and {0}, open a terminal and run this.',
              <a
                className="rw-link"
                href="https://nodejs.org/en/download"
                target="_blank"
                rel="noreferrer"
              >
                Node.js 24
              </a>,
            )}
          </p>
          <Commands lines={commands.get} name={tr('Get the code')} />
          <div className="rw-row">
            <a className="rw-btn soft" href={upstream} target="_blank" rel="noreferrer">
              <GitHubMark /> {tr('View on GitHub')}
            </a>
            {next}
          </div>
        </>
      ),
    },
    {
      title: tr('Choose your address'),
      gist: tr('A web address you own, and three settings.'),
      body: (
        <>
          <Choice
            name={tr('Who’s it for?')}
            value={who}
            set={(value) => setAddress({ ...address, who: value })}
            items={[
              ['mates', tr('The whole group')],
              ['me', tr('Just me, to try it')],
            ]}
          />
          {mates ? (
            <>
              <label className="su-address">
                <span>{tr('A web address you own')}</span>
                <input
                  value={typed}
                  placeholder="padel.example.org"
                  inputMode="url"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => setAddress({ ...address, typed: event.currentTarget.value })}
                />
              </label>
              <p role="status" className="su-told">
                {typed.trim() && !host ? tr('Just the name, like {0}', 'padel.example.org') : ''}
              </p>
              <Commands lines={commands.address(host)} name={tr('Choose your address')} />
              <p className="rw-fine">
                {tr('Stay in the same terminal. The server needs these every time it starts.')}
              </p>
            </>
          ) : (
            <p>
              {tr(
                'Nothing to type. It’ll run at {0} and only open on that machine.',
                'http://127.0.0.1:' + PORT,
              )}
            </p>
          )}
          {next}
        </>
      ),
    },
    {
      title: tr('Start the server'),
      gist: tr('Three commands, on a machine that stays on.'),
      body: (
        <>
          <Commands lines={commands.start} name={tr('Start the server')} />
          <p>
            {tr(
              'It prints a private link that works once. Keep it to yourself and leave the server running.',
            )}
          </p>
          {next}
        </>
      ),
    },
    {
      title: tr('Open your private link'),
      gist: tr('Set up HTTPS and name your squad.'),
      body: (
        <>
          {mates && (
            <>
              <p>
                {phrase(
                  'Point your address at the machine and put HTTPS in front. With {0}, this is all of it.',
                  <a
                    className="rw-link"
                    href="https://caddyserver.com/docs/quick-starts/reverse-proxy"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Caddy
                  </a>,
                )}
              </p>
              <Commands lines={commands.proxy(host)} name="Caddyfile" />
            </>
          )}
          <ul>
            <li>{tr('Open the private link from step 3.')}</li>
            <FirstVisit />
          </ul>
          <div className="rw-row">
            {practise}
            {next}
          </div>
        </>
      ),
    },
  ]
}
