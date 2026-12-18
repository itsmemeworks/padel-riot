import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Clipboard,
  Cloud,
  CloudCheck,
  FlaskConical,
  FolderOpen,
  KeyRound,
  ShieldCheck,
  Users,
  Download,
  Laptop,
  LockKeyhole,
} from 'lucide-react'
import { newInstallCode } from '../shared/install'
import { SetupCode } from './SetupCode'
import { SetupDemo } from './Setup'
import { Brand } from './ui'
import { deployment } from './edition'
import { upstream } from '../shared/source'

const sourceZip = upstream + '/archive/refs/heads/main.zip'

function TemplateLaunch({ url, code }: { url: string; code: string }) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [copied, set] = useState(false),
    [show, reveal] = useState(false),
    [manual, select] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      set(true)
      select(false)
    } catch {
      reveal(true)
      set(false)
      select(true)
      requestAnimationFrame(() => {
        input.current?.focus()
        input.current?.select()
      })
    }
  }
  return (
    <>
      <SetupCode code={code} visible={show} reveal={reveal} input={input} />
      <button className="btn soft" onClick={copy}>
        {copied ? <Check /> : <Clipboard />}
        {copied ? 'Code copied' : 'Copy setup code'}
      </button>
      <p className="setup-note" role="status">
        {manual && show ? 'Copy the selected code. ' : ''}Save it privately. It stays here during
        practice. Reloading or leaving setup clears it.
      </p>
      <a className="btn primary" href={url} target="_blank" rel="noreferrer">
        <Cloud /> Deploy to Cloudflare
      </a>
    </>
  )
}

export function InstallGuide({ practice = false }: { practice?: boolean }) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [practice])
  const hasKit = typeof document !== 'undefined' && document.documentElement.dataset.riotKit === 'on'
  const template = !hasKit && !!deployment
  // Keep this code for a trip through the rehearsal. Leaving the installer
  // or reloading it discards it. The demo never receives the code.
  const [code] = useState(() => (template ? newInstallCode() : ''))
  if (practice) return <SetupDemo exit="#install" />
  const steps = template
    ? ([
        [
          KeyRound,
          'Save your setup code',
          'Only the organiser needs this. Keep this tab open and use the same code when the new site opens.',
        ],
        [
          Cloud,
          'Make a private copy',
          'Connect GitHub or GitLab and tick “Create private Git repository”. Give your club a unique project name.',
        ],
        [
          CloudCheck,
          'Deploy your site',
          'Choose “+ Create new” for D1. Paste your code into RIOT_SETUP_CODE. Turn off “Enable Preview builds” and select Deploy.',
        ],
        [
          Users,
          'Open your new address',
          'Choose Visit on Cloudflare. Unlock your squad, save the private recovery link, then share the group invite.',
        ],
      ] as const)
    : hasKit
      ? ([
          [
            Download,
            'Get a personalised ZIP',
            'The installer prepares a copy in this browser. Save the matching setup code privately.',
          ],
          [
            Cloud,
            'Upload it to Cloudflare Pages',
            'The installer walks you through the upload and shows you how to connect an empty D1 database.',
          ],
          [
            Users,
            'Invite the group',
            'Open your new address and enter the code. Name the squad, set the rules and send the group invite.',
          ],
        ] as const)
      : ([
          [
            Laptop,
            'Use a Mac or Windows PC',
            'Install Node.js 24 LTS first. Unzip the source file and keep that folder. It’s how you can get back to the same installation.',
          ],
          [
            FolderOpen,
            'Open “Install on Cloudflare”',
            'Use the .command file on Mac or .cmd on Windows. Type Y to continue. Sign in to Cloudflare and approve the temporary access.',
          ],
          [
            Users,
            'Name your squad',
            'The organiser setup opens automatically. Save your recovery link privately, then share the separate invitation with the group.',
          ],
        ] as const)
  return (
    <main className="app organiser install-page">
      <header className="setup-mast">
        <Brand />
        <span className="setup-safe">
          <LockKeyhole size={16} /> Your own account
        </span>
        <a className="setup-leave" href="#top">
          Back to site
        </a>
      </header>
      <div className="setup-stage">
        <section className="setup-fields">
          <div className="setup-eyebrow">
            <Cloud size={18} />
            Cloudflare
          </div>
          <div className="setup-intro">
            <h1>Your own clubhouse.</h1>
            <p>
              Keep the league in your own Cloudflare account. One person sets it up. Everyone else joins
              with an invite.
            </p>
          </div>
          {template ? (
            <>
              <TemplateLaunch url={deployment} code={code} />
              <details className="setup-help">
                <summary>Prefer to skip the Git connection?</summary>
                <p>
                  <a href={sourceZip} rel="noreferrer">
                    Download the desktop installer
                  </a>{' '}
                  and unzip it. With Node.js 24 installed, open “Install on Cloudflare” on Mac or
                  Windows. It creates its own code.
                </p>
              </details>
            </>
          ) : hasKit ? (
            <>
              <a className="btn primary" href="/cloudflare.html">
                <Cloud />
                Start browser setup
              </a>
              <p className="setup-note">
                <ShieldCheck size={18} />
                You only need your Cloudflare account. Your setup code stays on this device until you use
                it.
              </p>
              <details className="setup-help">
                <summary>Prefer automatic database setup?</summary>
                <p>
                  With Node.js 24,{' '}
                  <a href={sourceZip} rel="noreferrer">
                    download the desktop installer
                  </a>
                  . Unzip it and open “Install on Cloudflare” for your computer.
                </p>
              </details>
            </>
          ) : (
            <>
              <a className="btn primary" href={sourceZip} rel="noreferrer">
                <Download />
                Download desktop installer
              </a>
              <p className="setup-note">
                <ShieldCheck size={18} />
                Download the ZIP, extract it and keep the folder so you can reopen the installer.
              </p>
            </>
          )}
          <div className="install-note">
            <CloudCheck size={20} />
            <p>
              {hasKit
                ? 'Use a dedicated database for this squad.'
                : 'The installer creates the database.'}{' '}
              Anyone with the address can open the sign-in screen. Only approved players can see your
              matches.{' '}
              <a
                href="https://developers.cloudflare.com/workers/platform/pricing/"
                target="_blank"
                rel="noreferrer"
              >
                Cloudflare usage limits
              </a>{' '}
              apply.
            </p>
          </div>
        </section>
        <section className="install-how">
          <h2>How it works</h2>
          <ol>
            {steps.map(([Icon, title, blurb], i) => (
              <li key={title}>
                <span>
                  <Icon size={21} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>
                    {blurb}
                    {!template && !hasKit && i === 0 && (
                      <>
                        {' '}
                        <a href="https://nodejs.org/en/download" target="_blank" rel="noreferrer">
                          Get Node.js
                        </a>
                      </>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <a href="#install/practice" className="btn ghost">
            <FlaskConical />
            Try organiser setup first
          </a>
        </section>
      </div>
    </main>
  )
}
