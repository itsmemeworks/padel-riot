// Running it yourself, one step at a time. The setup code is made here, stays in
// this component and never reaches an address, storage or the network.
import { ArrowLeft, Check, Clipboard, Cloud, FlaskConical, Wrench } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { newInstallCode } from '../../../shared/install'
import { upstream } from '../../../shared/source'
import { deployment, sitePrefix } from '../../edition'
import { GitHubMark } from '../../GitHubMark'
import { LanguagePicker, phrase, tr } from '../../language'
import { SetupDemo } from '../../Setup'
import { SetupCode } from '../../SetupCode'
import { Choice, Face } from '../kit'
import { terms } from '../launch'
import { StartFree } from '../sections/Hero'
import { useStage } from '../world/current'
import { commands, hostFrom, PORT } from './commands'
import { ARRIVALS, useSetupCourt, type Way } from './court'
import '../website.css'

const HOME = { github: '#install', cloudflare: '#install/cloudflare' } as const
const STEPS = ARRIVALS.length
type Progress = { open: number; done: readonly boolean[] }
const start: Progress = { open: 0, done: ARRIVALS.map(() => false) }

export function SelfHost({ route }: { route: string }) {
  // Both live here so that a practice run gives them back untouched.
  const [code] = useState(newInstallCode)
  const [progress, setProgress] = useState<Record<Way, Progress>>({ cloudflare: start, github: start })
  const [address, setAddress] = useState<Address>({ who: 'mates', typed: '' })
  const [saved, setSaved] = useState(false)
  const last = useRef<Way>('cloudflare')
  const practice = route === 'install/practice'
  const way: Way = practice ? last.current : route === 'install/cloudflare' ? 'cloudflare' : 'github'
  useEffect(() => {
    last.current = way
  }, [way])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [practice])
  // Cloudflare is waiting for a code that nobody has copied yet.
  const risky = !saved && progress.cloudflare.done.some(Boolean) && !progress.cloudflare.done[STEPS - 1]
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
      progress={progress[way]}
      update={(next) => setProgress((all) => ({ ...all, [way]: next }))}
      steps={(next) =>
        way === 'cloudflare'
          ? cloudflareSteps({ code, saved: () => setSaved(true), next })
          : githubSteps({ address, setAddress, next })
      }
    />
  )
}

/** `gist` says what a step takes before it's opened, so nobody starts blind. */
type Step = { title: string; gist: string; body: ReactNode }

function Page({
  way,
  progress: { open, done },
  update,
  steps,
}: {
  way: Way
  progress: Progress
  update: (next: Progress) => void
  steps: (next: ReactNode) => Step[]
}) {
  const court = useStage()
  const host = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const end = useRef<HTMLHeadingElement>(null)
  const id = useId()
  const [scrolled, setScrolled] = useState(false)
  const all = done.every(Boolean)
  useSetupCourt(host, slot, way, done)
  useEffect(() => {
    const look = () => setScrolled(scrollY > 12)
    look()
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [])
  function finish() {
    const now = done.map((d, i) => d || i === open)
    const next = now.indexOf(false)
    update({ open: next, done: now })
    // Once the next step has opened, or the celebration has taken its place.
    requestAnimationFrame(() => {
      const target =
        next < 0 ? end.current : list.current?.querySelectorAll<HTMLElement>('.su-head')[next]
      target?.focus({ preventScroll: true })
      const calm = court.still ? 'instant' : 'smooth'
      if (next < 0) scrollTo({ top: 0, behavior: calm })
      else target?.scrollIntoView({ block: 'nearest', behavior: calm })
    })
  }
  const next = (
    <button type="button" className="rw-btn su-next" onClick={finish}>
      <Check size={20} strokeWidth={3} aria-hidden="true" />
      {open === STEPS - 1 ? tr('It’s up and running') : tr('Done. Next step')}
    </button>
  )
  return (
    <div className="rw su" data-flat={!court.live || undefined}>
      <div
        className="rw-stage"
        ref={host}
        aria-hidden="true"
        data-sky={way === 'github' ? 'lilac' : 'orange'}
      />
      <header
        className={'rw-header' + (scrolled ? ' rw-solid' : '')}
        data-sky={way === 'github' ? 'lilac' : 'orange'}
      >
        <div className="rw-bar">
          <a className="rw-brand" href="#top" aria-label={tr('Padel Riot home')}>
            <img src={sitePrefix + '/wordmark-line-on-light.svg'} alt="" />
            <img className="rw-badge" src={sitePrefix + '/racket-on-light.svg'} alt="" />
          </a>
          <LanguagePicker />
          <a className="su-back" href="#plans">
            <ArrowLeft size={19} aria-hidden="true" />
            <span>{tr('Back to site')}</span>
          </a>
        </div>
      </header>
      <main>
        <div className="su-intro">
          <h1 className="rw-title" ref={end} tabIndex={-1}>
            {(all ? tr('That’s four. Game on!') : tr('We’ll run it. Or you can.'))
              .split(/(?<=[.!])\s+/)
              .map((line) => (
                <span key={line}>{line} </span>
              ))}
          </h1>
          {all ? (
            <p>{tr('Your club is live. Send the invite and get a match in.')}</p>
          ) : (
            <section className="su-cloud" aria-label={tr('With us')}>
              <h2>{tr('The easy way')}</h2>
              <p>{tr('Give us a squad name and a nickname, then invite your mates.')}</p>
              <StartFree />
              <p className="rw-fine">{terms.short()}</p>
            </section>
          )}
        </div>
        <div className="su-court" ref={slot} aria-hidden="true" />
        <section className="su-work" aria-labelledby={id + 'own'}>
          <h2 id={id + 'own'}>{tr('Run it yourself')}</h2>
          <p>
            {tr(
              'Same app, free for good. It’s four steps for one of you, then it’s yours to look after.',
            )}
          </p>
          <nav className="su-ways" aria-label={tr('Where will it live?')}>
            <a href={HOME.github} aria-current={way === 'github' ? 'page' : undefined}>
              <GitHubMark />
              <span>
                <b>{tr('From GitHub')}</b> {tr('On your own server, in a terminal.')}
              </span>
            </a>
            <a href={HOME.cloudflare} aria-current={way === 'cloudflare' ? 'page' : undefined}>
              <Cloud size={24} aria-hidden="true" />
              <span>
                <b>{tr('On Cloudflare')}</b> {tr('Quicker, if you have an account.')}
              </span>
            </a>
          </nav>
          <ol className="su-steps" ref={list} key={way}>
            {steps(next).map(({ title, gist, body }, i) => (
              <li key={i} data-open={open === i || undefined} data-done={done[i] || undefined}>
                <h2>
                  <button
                    type="button"
                    className="su-head"
                    aria-expanded={open === i}
                    aria-controls={open === i ? id + i : undefined}
                    onClick={() => update({ open: open === i ? -1 : i, done })}
                  >
                    {done[i] ? (
                      <span className="su-seat">
                        <Face name={ARRIVALS[i]} />
                        <Check size={14} strokeWidth={4} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="su-seat">{i + 1}</span>
                    )}
                    <span>
                      {title}
                      {done[i] ? (
                        <span className="sr"> {tr('Finished')}</span>
                      ) : (
                        open !== i && <small>{gist}</small>
                      )}
                    </span>
                  </button>
                </h2>
                {open === i && (
                  <div className="su-body" id={id + i}>
                    {body}
                  </div>
                )}
              </li>
            ))}
          </ol>
          <Extras way={way} />
        </section>
      </main>
    </div>
  )
}

function Extras({ way }: { way: Way }) {
  const docs = upstream + '/blob/main/docs/'
  return (
    <div className="su-extras">
      <div className="su-after">
        <Wrench size={22} aria-hidden="true" />
        <p>
          <b>{tr('From then on')}</b>{' '}
          {tr('You install the updates, keep the backups and fix it if it breaks.')}{' '}
          <a
            className="rw-link"
            href={docs + (way === 'cloudflare' ? 'cloudflare.md#back-up-your-squad' : 'archives.md')}
            target="_blank"
            rel="noreferrer"
          >
            {tr('Backup and upgrade guide')}
          </a>
        </p>
      </div>
      <p>
        {tr(
          'Anyone with the address can see the sign-in screen. Only players you approve see your matches.',
        )}{' '}
        {way === 'cloudflare' &&
          phrase(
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
      {way === 'cloudflare' && (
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
      )}
      <details>
        <summary>{tr('Stuck?')}</summary>
        <p>
          <a
            className="rw-link"
            href={docs + (way === 'cloudflare' ? 'cloudflare.md#troubleshooting' : 'self-hosting.md')}
            target="_blank"
            rel="noreferrer"
          >
            {tr('Read the full guide')}
          </a>{' '}
          <a className="rw-link" href={upstream + '/discussions/5'} target="_blank" rel="noreferrer">
            {tr('Join the discussion')}
          </a>
        </p>
      </details>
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
}: {
  code: string
  saved: () => void
  next: ReactNode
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
            <Practise />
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
const Practise = () => (
  <a className="rw-btn soft" href="#install/practice">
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
}: {
  address: Address
  setAddress: (next: Address) => void
  next: ReactNode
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
            <Practise />
            {next}
          </div>
        </>
      ),
    },
  ]
}
