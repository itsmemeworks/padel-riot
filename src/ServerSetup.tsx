import type { FormEvent, ReactNode } from 'react'
import { ChevronRight, CircleHelp, KeyRound, RotateCcw, Smartphone } from 'lucide-react'
import type { InstallStatus } from '../shared/protocol'
import { Door, DoorTop } from './Door'
import { NightCourt } from './NightCourt'
import { SetupCode } from './SetupCode'
import { useDark } from './Theme'
import { tr, problemText } from './language'
import './server-setup.css'

export function alreadySetUp(message: string) {
  return (
    message === 'This clubhouse is already set up. Use an invite, device or recovery link.' ||
    message === 'This setup link was already used. Try a device or recovery link.'
  )
}
export function setupProblem(message: string) {
  return message === 'That setup code didn’t match. Use the code from your Cloudflare setup.'
    ? tr('That isn’t the code this server was given. Check for a missing character at either end.')
    : problemText(message)
}
const consoleLink = 'https://dash.cloudflare.com/?to=/:account/workers-and-pages'
type Step = [string, ReactNode]
function How({ steps }: { steps: Step[] }) {
  return (
    <ol className="server-steps">
      {steps.map(([title, detail], i) => (
        <li key={i}>
          <span aria-hidden="true">{i + 1}</span>
          <div>
            <b>{title}</b>
            {detail && <p>{detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}
function FirstCourt({ quiet = false }: { quiet?: boolean }) {
  const night = useDark()
  return (
    <div className="door-court" aria-hidden>
      <NightCourt
        layout={quiet ? 'empty' : 'partners'}
        night={night}
        turf="blue"
        players={quiet ? [] : [null, null, null, null]}
        inscription={quiet ? undefined : tr('First squad')}
        motion={false}
      >
        {quiet && <i className="setup-ball" />}
      </NightCourt>
    </div>
  )
}
type Trouble = Exclude<InstallStatus, 'ready' | 'claimed'>
export function ServerTrouble({
  status,
  busy,
  retry,
  error,
}: {
  status: Trouble
  busy: boolean
  retry: () => void
  error: string
}) {
  const options: Record<Trouble, [string, string, Step[]]> = {
    database: [
      tr('Nowhere to keep score.'),
      tr('The app’s online, but it isn’t connected to a database yet.'),
      [
        [tr('Open your project in Cloudflare'), tr('Go to Settings, then Bindings.')],
        [tr('Add a D1 database'), tr('Call the variable DB and choose your database.')],
        [tr('Deploy it again'), tr('Then come back here and check.')],
      ],
    ],
    'wrong-database': [
      tr('That database isn’t ours.'),
      tr('It belongs to another project, or to a newer Padel Riot. We haven’t changed anything in it.'),
      [
        [tr('Make a new, empty D1 database'), tr('Leave the other one as it is.')],
        [tr('Point DB at the new one'), tr('Settings, then Bindings.')],
        [tr('Deploy it again'), tr('Then come back here and check.')],
      ],
    ],
    unavailable: [
      tr('The database isn’t answering.'),
      tr('Don’t change anything yet. It’s often back in a minute or two.'),
      [
        [tr('Wait a moment, then check again'), null],
        [tr('Still nothing?'), tr('Look at your provider’s status page, then at the DB binding.')],
      ],
    ],
    missing: [
      tr('One setting left.'),
      tr('The server needs a private setup code before anyone can start the squad.'),
      [
        [tr('Open your Worker in Cloudflare'), tr('Go to Settings, then Variables and Secrets.')],
        [
          tr('Add a secret called RIOT_SETUP_CODE'),
          tr('A new random password, 24 characters, no spaces. Save it somewhere private.'),
        ],
        [tr('Deploy it, then come back'), null],
      ],
    ],
  }
  const [heading, lead, steps] = options[status]
  return (
    <Door
      moment="work"
      kind={'server-page server-problem ' + status}
      top={<header className="door-top">{tr('For whoever runs this server')}</header>}
    >
      <div className="door-flow">
        <div className="door-story" aria-live="polite">
          <h1 className="night-title">{heading}</h1>
          <p className="night-lead">{lead}</p>
          <p className="door-note wide-note">
            {tr('Just here to play? Tell whoever sent you the link. There’s nothing you need to do.')}
          </p>
        </div>
        <FirstCourt quiet />
        <div className="setup-column">
          <div className="door-form">
            <How steps={steps} />
            <p className="door-note slim-note">
              {tr('Just here to play? Tell whoever sent you the link. There’s nothing you need to do.')}
            </p>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </div>
          <footer className="door-dock">
            <button type="button" className="btn primary" disabled={busy} onClick={retry}>
              <RotateCcw aria-hidden />
              {busy ? tr('Checking…') : tr('Check again')}
            </button>
            {status !== 'unavailable' && (
              <a href={consoleLink} rel="noreferrer" target="_blank" className="btn soft">
                {tr('Open Cloudflare')}
              </a>
            )}
          </footer>
        </div>
      </div>
    </Door>
  )
}
export function UsedSetup({ clear }: { clear: () => void }) {
  return (
    <Door moment="work" kind="server-page" top={<DoorTop exit="#app" />}>
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-title">{tr('That code’s been used.')}</h1>
          <p role="alert" className="night-lead">
            {tr(
              'Somebody’s already set up the squad here. If it was you, use a device link or your private link.',
            )}
          </p>
        </div>
        <FirstCourt />
        <div className="setup-column">
          <div className="door-form">
            <div className="server-options">
              <a href="#returning" onClick={clear}>
                <Smartphone aria-hidden />
                <span>
                  {tr('I’m still signed in somewhere')}
                  <small>{tr('Make a device link there')}</small>
                </span>
                <ChevronRight aria-hidden />
              </a>
              <a href="#enter" onClick={clear}>
                <KeyRound aria-hidden />
                <span>{tr('I saved my private link')}</span>
                <ChevronRight aria-hidden />
              </a>
            </div>
          </div>
          <footer className="door-dock">
            <a href="#enter" className="btn primary" onClick={clear}>
              {tr('Get back in')}
            </a>
          </footer>
        </div>
      </div>
    </Door>
  )
}
type CodeProps = {
  submit: (event: FormEvent) => void
  code: string
  edit: (value: string) => void
  visible: boolean
  show: (value: boolean) => void
  zip?: string
  busy: boolean
  error: string
}
export function ProveServer({ submit, code, edit, visible, show, zip, busy, error }: CodeProps) {
  return (
    <Door moment="work" kind="server-page" top={<DoorTop exit="#start" />}>
      <form className="door-flow" onSubmit={submit} autoComplete="off">
        <div className="door-story">
          <h1 className="night-title">{tr('Prove it’s your server.')}</h1>
          <p className="night-lead">
            {tr('Installing Padel Riot gave you a setup code. You need it once, for the first squad.')}
          </p>
          {zip && (
            <p className="door-note">
              {tr('Paste the setup code you saved with')} <b>{zip}</b>.
            </p>
          )}
        </div>
        <FirstCourt />
        <div className="setup-column">
          <div className="door-form">
            <SetupCode code={code} visible={visible} reveal={show} edit={edit} invalid={!!error} />
            {error && (
              <p className="error" role="alert" id="code-mismatch">
                {error}
              </p>
            )}
            <p id="code-note" className="door-note">
              {tr('Keep it to yourself. Nobody else in the squad needs it.')}
            </p>
            <details className="server-options">
              <summary>
                <CircleHelp aria-hidden />
                <span>
                  <b>{tr('Lost the code?')}</b>
                  <small>{tr('You can replace it until the first squad exists')}</small>
                </span>
                <ChevronRight aria-hidden />
              </summary>
              {zip ? (
                <p>
                  {tr(
                    'Reopen the browser installer and save a fresh code and ZIP. Upload the new ZIP to the',
                  )}{' '}
                  <b>{tr('same Pages project')}</b>{' '}
                  {tr(
                    'as a production deployment. Keep the existing database connected. Open the main project address and check that the filename matches.',
                  )}
                </p>
              ) : (
                <>
                  <p>
                    <b>{tr('Lost the code? It depends how you installed it.')}</b>
                  </p>
                  <How
                    steps={[
                      [
                        tr('From the browser'),
                        tr(
                          'In Cloudflare, open your Worker’s settings and replace the secret called RIOT_SETUP_CODE. Deploy it, then come back.',
                        ),
                      ],
                      [tr('With the desktop installer'), tr('Open it again from the same folder.')],
                      [
                        tr('On your own machine'),
                        tr('It’s in the settings you started the server with.'),
                      ],
                    ]}
                  />
                </>
              )}
              <p>
                {tr('This only works before the first squad exists. After that, use your private link.')}
              </p>
            </details>
          </div>
          <footer className="door-dock">
            <button className="btn primary" disabled={busy || !code.trim()}>
              {busy ? tr('Checking…') : tr('Unlock setup')}
            </button>
          </footer>
        </div>
      </form>
    </Door>
  )
}
