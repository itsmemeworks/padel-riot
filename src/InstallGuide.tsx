import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  Clipboard,
  Cloud,
  Download,
  Database,
  ShieldCheck,
  Server,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react'
import { tr, LanguagePicker } from './language'
import { deployment } from './edition'
import { upstream } from '../shared/source'
import { newInstallCode } from '../shared/install'
import { Door } from './Door'
import { SetupCode } from './SetupCode'
import { ThemeSwitch } from './Theme'
import { NightCourt } from './NightCourt'
import { NightSheet } from './NightSheet'
import { Brand, Tabs } from './ui'
import { duringDraft, goto } from './navigation'
import { PracticeSetup } from './PracticeSetup'
import './install-view.css'
import './own-server.css'

const sourceZip = upstream + '/archive/refs/heads/main.zip'

// A rehearsal is part of the same visit. The live code remains outside the
// practice tree, never in a URL, in the demo board or in browser storage.
function useCodeExit(risk: boolean, practice: boolean) {
  const [leaving, ask] = useState<{ next: string; back: boolean }>()
  const allow = useRef(false)
  useLayoutEffect(() => {
    if (!risk) return
    const here = practice ? 'install/practice' : 'install'
    const unload = (e: BeforeUnloadEvent) => {
      if (!allow.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    const remove = duringDraft((next) => {
      // Let the router immediately scrub one-use access links from history.
      if (
        allow.current ||
        next === 'install' ||
        next === 'install/practice' ||
        /^(device|recover|setup)\//.test(next)
      )
        return false
      const back = location.hash !== '#' + here
      if (back) {
        try {
          history.pushState({}, '', '#' + here)
        } catch {
          return false
        }
      }
      ask({ next, back })
      return true
    })
    window.addEventListener('beforeunload', unload)
    return () => {
      remove()
      window.removeEventListener('beforeunload', unload)
    }
  }, [risk, practice])
  function leave() {
    if (!leaving) return
    allow.current = true
    if (leaving.back) history.back()
    else goto(leaving.next)
  }
  return (
    leaving && (
      <NightSheet title={tr('Leave without saving?')} close={() => ask(undefined)}>
        <p>{tr('We make one here. Only you need it, and it’s gone if you close this page.')}</p>
        <button className="btn primary" onClick={() => ask(undefined)}>
          {tr('Stay here')}
        </button>
        <button className="btn soft" onClick={leave}>
          {tr('Leave')}
        </button>
      </NightSheet>
    )
  )
}

function LocalCode({
  code,
  seen,
  saved,
  copied,
}: {
  code: string
  seen: () => void
  saved: () => void
  copied: boolean
}) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [show, reveal] = useState(false)
  const [manual, select] = useState(false)
  async function copy() {
    seen()
    try {
      await navigator.clipboard.writeText(code)
      saved()
      select(false)
    } catch {
      reveal(true)
      select(true)
      requestAnimationFrame(() => {
        input.current?.focus()
        input.current?.select()
      })
    }
  }
  return (
    <div className="local-code">
      <SetupCode
        code={code}
        visible={show}
        reveal={(on) => {
          if (on) seen()
          reveal(on)
          select(false)
        }}
        input={input}
      />
      <button type="button" className="btn soft compact" onClick={copy}>
        {copied && !manual ? <Check /> : <Clipboard />}
        {copied && !manual ? tr('Code copied') : tr('Copy setup code')}
      </button>
      {manual && show && <p role="status">{tr('Copy the selected code.')}</p>}
    </div>
  )
}

type Way = 'browser' | 'computer'
type Step = [string, string, ReactNode?]
function desktopSteps(): Step[] {
  return [
    [
      tr('Get Node.js 24'),
      tr('It’s free, for Mac and Windows.'),
      <a href="https://nodejs.org/en/download" target="_blank" rel="noreferrer">
        {tr('Get Node.js')}
      </a>,
    ],
    [
      tr('Unzip the installer and open it'),
      tr('It signs in to Cloudflare, makes the database and gives you a code.'),
      <p>
        {tr(
          'Use the .command file on Mac or .cmd on Windows. Type Y to continue. Sign in to Cloudflare and approve the temporary access.',
        )}
      </p>,
    ],
    [tr('Keep the folder'), tr('You’ll need it to update, or if you lose the code.')],
  ]
}
function zipSteps(): Step[] {
  return [
    [
      tr('Get a personalised ZIP'),
      tr('The installer prepares a copy in this browser. Save the matching setup code privately.'),
    ],
    [
      tr('Upload it to Cloudflare Pages'),
      tr(
        'The installer walks you through the upload and shows you how to connect an empty D1 database.',
      ),
    ],
    [
      tr('Invite the group'),
      tr(
        'Open your new address and enter the code. Name your squad, save your private link and invite your mates.',
      ),
    ],
  ]
}
function browserSteps(code: ReactNode): Step[] {
  return [
    [
      tr('Save your setup code'),
      tr('We make one here. Only you need it, and it’s gone if you close this page.'),
      code,
    ],
    [
      tr('Make a private copy'),
      tr('Cloudflare asks to connect GitHub or GitLab. Keep the copy private.'),
      <details>
        <summary>{tr('How it works')}</summary>
        <p>
          {tr(
            'Connect GitHub or GitLab and tick “Create private Git repository”. Give your club a unique project name.',
          )}
        </p>
        <p>
          {tr(
            'Choose “+ Create new” for D1. Paste your code into RIOT_SETUP_CODE. Turn off “Enable Preview builds” and select Deploy.',
          )}
        </p>
      </details>,
    ],
    [tr('Open your new address'), tr('Paste the code, name the squad and send the invite.')],
  ]
}
function FinePrint() {
  return (
    <div className="host-answers">
      <a
        href="https://developers.cloudflare.com/workers/platform/pricing/"
        target="_blank"
        rel="noreferrer"
      >
        <Database />
        <span>
          <b>{tr('What it costs')}</b>
          <small>{tr('Padel Riot is free. Your provider’s limits and prices apply')}</small>
        </span>
        <ChevronRight />
      </a>
      <div>
        <ShieldCheck />
        <span>
          <b>{tr('Who can see it')}</b>
          <small>{tr('Anyone can find the front page. Only players you approve get further')}</small>
        </span>
      </div>
      <a href={upstream + '/blob/main/docs/self-hosting.md'} target="_blank" rel="noreferrer">
        <Server />
        <span>
          <b>{tr('Rather use your own machine?')}</b>
          <small>{tr('Follow the server guide')}</small>
        </span>
        <ChevronRight />
      </a>
    </div>
  )
}

export function InstallGuide({ practice = false }: { practice?: boolean }) {
  const kit = typeof document !== 'undefined' && document.documentElement.dataset.riotKit === 'on'
  const both = kit || !!deployment
  const [code] = useState(() => (!kit && deployment ? newInstallCode() : ''))
  const [way, choose] = useState<Way>(both ? 'browser' : 'computer')
  const [used, setUsed] = useState(false)
  const [saved, mark] = useState(false)
  const confirm = useCodeExit(used && !saved, practice)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [practice])
  if (practice)
    return (
      <>
        <PracticeSetup exit="#install" />
        {confirm}
      </>
    )
  const browser = both && way === 'browser'
  const seen = () => setUsed(true)
  const steps = !browser
    ? desktopSteps()
    : kit
      ? zipSteps()
      : browserSteps(<LocalCode code={code} seen={seen} saved={() => mark(true)} copied={saved} />)
  return (
    <Door
      moment="work"
      kind="own-setup"
      top={
        <header className="door-top">
          <a className="door-back" aria-label={tr('Back to site')} href="#top">
            <span className="back">
              <ChevronLeft />
            </span>
          </a>
          <div className="door-tools">
            <LanguagePicker />
            <ThemeSwitch />
          </div>
        </header>
      }
    >
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-shout">{tr('Your own clubhouse.')}</h1>
          <p className="night-lead">
            {tr(
              'Same app, on your own account. One of you sets it up. Everyone else just opens an invite.',
            )}
          </p>
          <div className="host-pitch" aria-hidden>
            <NightCourt
              layout="wall"
              turf="green"
              players={[null, null, null, null]}
              inscription={tr('Your server')}
            />
          </div>
        </div>
        <div className="door-form">
          {both && (
            <Tabs<Way>
              label={tr('How to install')}
              value={way}
              options={[
                ['browser', tr('In this browser')],
                ['computer', tr('On my computer')],
              ]}
              onChange={choose}
            />
          )}
          <ol className="install-steps">
            {steps.map(([title, lead, extra], i) => (
              <li key={title}>
                <span aria-hidden>{i + 1}</span>
                <div>
                  <b>{title}</b>
                  <p>{lead}</p>
                  {extra}
                </div>
              </li>
            ))}
          </ol>
          <FinePrint />
          <div className="setup-mast">
            <Brand href="#top" />
          </div>
        </div>
        <div className="door-dock">
          {!browser ? (
            <a className="btn primary" href={sourceZip} rel="noreferrer">
              <Download />
              {tr('Download the installer')}
            </a>
          ) : kit ? (
            <a className="btn primary" href="/cloudflare.html">
              <Cloud />
              {tr('Start browser setup')}
            </a>
          ) : (
            <a className="btn primary" href={deployment} target="_blank" rel="noreferrer" onClick={seen}>
              {tr('Open Cloudflare')}
            </a>
          )}
          <a href="#install/practice" className="btn soft">
            {tr('Practise first')}
          </a>
        </div>
      </div>
      {confirm}
    </Door>
  )
}
