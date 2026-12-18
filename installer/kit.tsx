// This file runs offline. All browser packaging and hashing happens on this device.
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import {
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileArchive,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'
import { newInstallCode } from '../shared/install'
import '../src/common.css'
import '../src/app-frames.css'
import '../src/setup.css'
import './kit.css'

const project = 'https://dash.cloudflare.com/?to=/:account/workers-and-pages'
const databases = 'https://dash.cloudflare.com/?to=/:account/workers/d1'
const labels = ['App ZIP', 'Upload', 'Database', 'Open']
const pack = (document.getElementById('app-pack') as HTMLTemplateElement).content.textContent!.trim()

async function personalise(code: string, filename: string) {
  const encoded = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))
  const digest = btoa(String.fromCharCode(...new Uint8Array(encoded)))
  const files = unzipSync(Uint8Array.from(atob(pack), (c) => c.charCodeAt(0)))
  const worker = strFromU8(files['_worker.js'])
  const marker = 'PADelRiOT_BROWSER_DIGEST_PLACEHOLDER'
  if (worker.split(marker).length !== 2)
    throw Error('This file is incomplete. Download a new copy of the installer.')
  files['_worker.js'] = strToU8(worker.replace(marker, digest))
  // A public filename helps the organiser match the saved code after switching tabs.
  // It is generated independently and carries no part of the credential.
  const index = strFromU8(files['index.html'])
  if (!index.includes('<html ') || !/^Padel-Riot-[a-f0-9]{6}\.zip$/.test(filename))
    throw Error('Unexpected app file')
  files['index.html'] = strToU8(index.replace('<html ', '<html data-riot-upload="' + filename + '" '))
  const zip = zipSync(files, { level: 5 })
  return URL.createObjectURL(new Blob([new Uint8Array(zip)], { type: 'application/zip' }))
}
function Kit() {
  const [code] = useState(newInstallCode)
  const [filename] = useState(
    () =>
      'Padel-Riot-' +
      crypto
        .getRandomValues(new Uint8Array(3))
        .reduce((v, x) => v + x.toString(16).padStart(2, '0'), '') +
      '.zip',
  )
  const [resuming, resume] = useState(false)
  const [phase, step] = useState(0),
    [url, link] = useState(''),
    [message, info] = useState(''),
    [visible, reveal] = useState(false),
    [copied, mark] = useState(false)
  const [saved, confirm] = useState(false),
    [downloaded, download] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    let live = true,
      address = ''
    personalise(code, filename)
      .then((href) => {
        if (live) {
          address = href
          link(href)
        } else URL.revokeObjectURL(href)
      })
      .catch(() =>
        info(
          'Couldn’t prepare the file. Open an unmodified copy in a current browser on your computer.',
        ),
      )
    return () => {
      live = false
      if (address) URL.revokeObjectURL(address)
    }
  }, [code, filename])
  useEffect(() => {
    if (!downloaded || saved) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [downloaded, saved])
  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [phase])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      mark(true)
      setTimeout(() => mark(false), 3000)
    } catch {
      reveal(true)
      requestAnimationFrame(() => {
        input.current?.focus()
        input.current?.select()
      })
      info('The code is selected. Copy it with your keyboard or phone.')
    }
  }
  const titles = ['Your own clubhouse.', 'Upload your app.', 'Connect storage.', 'Time to play.']
  return (
    <main className="app organiser pack" data-phase={phase}>
      <header className="setup-mast">
        <div className="brand">
          <img src="/logo.svg" width="35" height="35" alt="" />
          <span>
            PADEL <i>RIOT</i>
          </span>
        </div>
        <span className="setup-safe">
          <LockKeyhole size={15} /> Private installer
        </span>
      </header>
      <div className="setup-stage">
        <section className="setup-work">
          <nav className="setup-track" aria-label="Install progress">
            {labels.map((s, i) => (
              <span
                key={s}
                className={i < phase ? 'done' : ''}
                aria-current={phase === i ? 'step' : undefined}
              >
                <i />
                {i < phase && <Check size={13} />}
                {s}
              </span>
            ))}
          </nav>
          <div className="setup-fields setup-content" key={phase}>
            <div className="setup-intro">
              <h1 ref={heading} tabIndex={-1}>
                {titles[phase]}
              </h1>
            </div>
            {phase === 0 ? (
              <>
                <p>
                  Host your league in your own Cloudflare account. You’ll need a browser, a spare few
                  minutes and a squad name you can all agree on.
                </p>
                <div className="kit-line">
                  <ShieldCheck />
                  <p>
                    We made a unique ZIP and matching setup code on this device. Save the code privately,
                    then download the ZIP. Keep it zipped.
                  </p>
                </div>
                <label className="kit-saved">
                  <input type="checkbox" checked={saved} onChange={(e) => confirm(e.target.checked)} />
                  <span>
                    I’ve saved my setup code.
                    {downloaded && !saved && (
                      <span className="kit-hint" role="status">
                        Tick this to see the upload steps.
                      </span>
                    )}
                  </span>
                </label>
                <small>
                  You can start on Cloudflare’s free plan.{' '}
                  <a
                    href="https://developers.cloudflare.com/workers/platform/pricing/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Usage limits apply.
                  </a>{' '}
                  Only approved players can see the matches.
                </small>
              </>
            ) : phase === 1 ? (
              <>
                <ol className="kit-steps">
                  <li>
                    Sign in to Cloudflare and go to <b>Workers &amp; Pages</b>. Choose{' '}
                    <b>Create application</b>, then the <b>Pages</b> option.
                  </li>
                  <li>
                    Choose <b>Drag and drop your files</b>. Pick a name for the web address. Leave
                    private details out of it.
                  </li>
                  <li>
                    Drop in <b>{resuming ? 'your saved ZIP' : filename}</b>. Choose <b>Deploy site</b>.
                    Keep the project open for the next step.
                  </li>
                </ol>
                <a href={project} target="_blank" rel="noreferrer" className="btn soft">
                  <Cloud />
                  Open Workers &amp; Pages
                  <ExternalLink />
                </a>
                <small>The site will ask you to connect storage. That’s the next step.</small>
              </>
            ) : phase === 2 ? (
              <>
                <ol className="kit-steps">
                  <li>
                    Create a new <b>D1 database</b> in Cloudflare. Give it a name you’ll recognise, like{' '}
                    <b>padel-scores</b>.
                  </li>
                  <li>
                    Back in your Pages project, choose <b>Settings → Bindings → Add → D1 database</b>.
                    Make sure you’re editing <b>Production</b>.
                  </li>
                  <li>
                    Set the variable name to <strong>DB</strong> in capitals. Pick your new database and
                    save.
                  </li>
                  <li>
                    Open <b>Deployments</b> and create a new production deployment with the{' '}
                    <b>same ZIP</b>. This switches the connection on.
                  </li>
                </ol>
                <a href={databases} target="_blank" rel="noreferrer" className="btn soft">
                  <Database />
                  Open D1 databases
                  <ExternalLink />
                </a>
              </>
            ) : (
              <>
                <ol className="kit-steps">
                  <li>
                    Open your project’s main <b>pages.dev</b> address. Bookmark that address for next
                    time.
                  </li>
                  <li>
                    {resuming
                      ? 'Use the code you saved with the original ZIP.'
                      : 'Copy the code on this page.'}{' '}
                    Paste it into <b>Unlock your clubhouse</b>. Name your squad and choose the house
                    rules.
                  </li>
                  <li>
                    Save your new <b>recovery link</b> privately. Only the <b>group invite</b> goes in
                    the chat.
                  </li>
                </ol>
                <div className="kit-line">
                  <KeyRound />
                  <p>
                    One setup code. One squad. Once you’ve created the squad, the code stops working.
                  </p>
                </div>
              </>
            )}
            <div className="setup-actions">
              {phase > 0 && (
                <button
                  className="btn soft"
                  onClick={() => {
                    if (phase === 1) resume(false)
                    step(phase - 1)
                  }}
                >
                  Back
                </button>
              )}
              {phase === 0 && !downloaded ? (
                <a
                  className="btn primary"
                  download={filename}
                  aria-disabled={!url}
                  href={url || undefined}
                  onClick={() => {
                    if (url) download(true)
                  }}
                >
                  <Download /> Download my app
                </a>
              ) : phase < 3 ? (
                <button
                  className="btn primary"
                  disabled={phase === 0 && !saved}
                  onClick={() => step(phase + 1)}
                >
                  {phase === 0
                    ? 'Show upload steps'
                    : phase === 1
                      ? 'I’ve uploaded the ZIP'
                      : 'I’ve connected the database'}
                </button>
              ) : resuming ? (
                <a className="btn primary" href={project} target="_blank" rel="noreferrer">
                  <Cloud />
                  Open Cloudflare
                </a>
              ) : (
                <button className="btn primary" onClick={copy}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? 'Copied' : 'Copy setup code'}
                </button>
              )}
            </div>
            {phase === 0 && !downloaded && (
              <button
                className="kit-resume"
                onClick={() => {
                  resume(true)
                  step(1)
                }}
              >
                I already have a ZIP and code
              </button>
            )}
          </div>
        </section>
        <aside className="setup-pass kit-pass">
          <div className="pass-banner">
            <span>
              <i className="pass-light" /> Cloudflare Pages
            </span>
            <span>0{phase + 1} / 04</span>
          </div>
          <div className="kit-file">
            <FileArchive size={68} />
            <div>
              <strong>{resuming ? 'Your saved ZIP' : filename}</strong>
              <p>One squad · 4–16 players</p>
            </div>
          </div>
          {resuming ? (
            <>
              <div className="kit-key">
                <KeyRound size={30} />
                <strong>Pick up where you left off.</strong>
                <p>
                  Keep using the same Pages project and the ZIP you downloaded. If you’ve done a step
                  already, skip ahead.
                </p>
              </div>
              <div className="kit-once">
                <LockKeyhole size={18} />
                <p>
                  You only need your saved code when you open the app. The filename on the unlock screen
                  should match your ZIP.
                </p>
              </div>
              <button
                className="kit-repeat"
                onClick={() => {
                  resume(false)
                  step(0)
                }}
              >
                I need a new ZIP and code
              </button>
            </>
          ) : (
            <>
              {downloaded && url && (
                <a className="kit-repeat" download={filename} href={url}>
                  <Download size={16} /> Download the same ZIP again
                </a>
              )}
              <div className="kit-key">
                <div className="setup-code">
                  <label htmlFor="private-code">Your private setup code</label>
                  <input
                    ref={input}
                    type={visible ? 'text' : 'password'}
                    id="private-code"
                    readOnly
                    autoComplete="off"
                    value={code}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    type="button"
                    onClick={() => reveal(!visible)}
                    aria-label={visible ? 'Hide code' : 'Show code'}
                  >
                    {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <button className="btn primary" onClick={copy}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? 'Copied' : 'Copy code'}
                </button>
                {message && <p role="alert">{message}</p>}
              </div>
              <div className="kit-once">
                <LockKeyhole size={18} />
                <p>
                  This code matches only this ZIP. Reloading makes a new pair. Keep the code out of the
                  group chat.
                </p>
              </div>
            </>
          )}
        </aside>
      </div>
      <footer>
        <a
          href="https://developers.cloudflare.com/pages/get-started/direct-upload/"
          rel="noreferrer"
          target="_blank"
        >
          Cloudflare upload guide
        </a>{' '}
        ·{' '}
        <a
          href="https://developers.cloudflare.com/pages/functions/bindings/#d1-databases"
          target="_blank"
          rel="noreferrer"
        >
          Database help
        </a>{' '}
        · <a href="#notices">Licences</a>
      </footer>
    </main>
  )
}
createRoot(document.getElementById('kit')!).render(<Kit />)
