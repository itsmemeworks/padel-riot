import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import { invitationProof, parseSecret, type InvitePreview } from '../shared/protocol'
import { request, Problem } from './api'
import { cloud } from './edition'
import { LanguagePicker, locale, problemText, tr, useLanguage } from './language'
import { replaceRoute } from './navigation'
import { stepView, useMode } from './Plan'
import { Conduct } from './Safety'
import { ThemeSwitch, useTheme } from './Theme'
import { Brand } from './ui'
import './joining.css'

function JoinTerms() {
  const mode = useMode()
  return (
    <div className="setup-pricing">
      <span>{tr('Free to join')}</span>
      {mode === 'beta'
        ? tr(
            'No automatic charges. After the beta, the four players on court each need a £1.49 monthly pass to record a score.',
          )
        : tr('The four players on court each need a £1.49 monthly pass to record a score.')}
    </div>
  )
}

function Faces({ photos }: { photos: string[] }) {
  const [expanded, toggle] = useState(false)
  const short = photos.length > 6
  return (
    <div className="join-faces" data-expanded={expanded}>
      {(short && !expanded ? photos.slice(0, 5) : photos).map((photo, i) => (
        <img key={i} alt="" src={photo} width="52" height="52" />
      ))}
      {short && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={tr('Player photos')}
          onClick={() => toggle((x) => !x)}
        >
          {expanded ? '−' : '+' + (photos.length - 5)}
        </button>
      )}
    </div>
  )
}
function JoinError({ message }: { message: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const alert = ref.current
    alert?.focus({ preventScroll: true })
    alert?.scrollIntoView({ block: 'nearest' })
  }, [message])
  return (
    <p className="join-error" ref={ref} tabIndex={-1} id="join-error" role="alert">
      {problemText(message)}
    </p>
  )
}

export function Invitation({ route }: { route: string }) {
  useLanguage()
  const dark = useTheme()
  const [preview, show] = useState<InvitePreview>()
  const [nickname, rename] = useState('')
  const [busy, sending] = useState(false)
  const [error, report] = useState('')
  const [tries, retry] = useState(0)
  const invite = parseSecret('#' + route)
  const group = invite?.group,
    token = invite?.token
  const invalid = 'This invitation has expired or been revoked. Ask for a new link.'
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    stepView('join')
    window.scrollTo(0, 0)
    const ctl = new AbortController()
    controller.current = ctl
    async function open() {
      if (!group || !token) {
        report(invalid)
        return
      }
      const { lobby } = await request(undefined, '', ctl.signal)
      if (ctl.signal.aborted) return
      // Existing access is independent of whether the shared link still works.
      if (lobby?.groups.some((g) => g.id === group)) {
        replaceRoute('s/' + group + '/rejoin')
        return
      }
      const proof = await invitationProof(token)
      if (ctl.signal.aborted) return
      const { invitation } = await request({ op: 'previewInvite', group, proof }, '', ctl.signal)
      if (ctl.signal.aborted) return
      if (invitation) show(invitation)
      else report(invalid)
    }
    open().catch((e) => {
      if (!ctl.signal.aborted)
        report(
          e instanceof Problem
            ? e.message
            : tr('Connection interrupted. Check the latest details before retrying.'),
        )
    })
    return () => ctl.abort()
  }, [group, token, tries])
  async function send(e: FormEvent) {
    e.preventDefault()
    if (!group || !token || busy || !preview) return
    const signal = controller.current?.signal
    sending(true)
    report('')
    try {
      await request({ op: 'join', group, token, name: nickname.trim() }, '?sync=2', signal)
      if (signal?.aborted) return
      stepView('sent')
      replaceRoute('s/' + group + '/start')
    } catch (e) {
      if (signal?.aborted) return
      const message = (e as Error).message
      if (
        message === 'Already signed into this squad. Switch devices from your profile.' ||
        message === 'You already have a request awaiting approval.'
      ) {
        replaceRoute('s/' + group + '/rejoin')
        return
      }
      if (message === invalid || (e instanceof Problem && e.code === 'access')) {
        show(undefined)
        report(invalid)
      } else report(message)
    } finally {
      sending(false)
    }
  }
  const day = preview?.nextDay
  return (
    <main className={'entry app join-page' + (dark ? '' : ' day')}>
      <header>
        <Brand href="#app" />
        <div className="join-preferences">
          <ThemeSwitch />
          <LanguagePicker />
        </div>
      </header>
      {preview ? (
        <div className="join-grid">
          <section className="join-identity">
            {!preview.photos?.length && <ShieldCheck className="join-symbol" aria-hidden="true" />}
            <h1>
              <span>{tr('{0} wants you in', preview.organiser)}</span> {preview.squad}
            </h1>
            {preview.photos?.length ? <Faces photos={preview.photos} /> : null}
            <p>
              {preview.players === 1 ? tr('1 player') : tr('{0} players', preview.players)}
              {day !== undefined && (
                <>
                  {' '}
                  ·{' '}
                  {tr(
                    'Next match {0}',
                    new Date(Date.UTC(2026, 0, 4 + day)).toLocaleDateString(locale(), {
                      weekday: 'long',
                      timeZone: 'UTC',
                    }),
                  )}
                </>
              )}
            </p>
          </section>
          <section className="join-panel">
            <form onSubmit={send}>
              <label>
                {tr('What do they call you?')}
                <input
                  required
                  maxLength={22}
                  autoComplete="nickname"
                  value={nickname}
                  placeholder={tr('Name on the leaderboard')}
                  aria-describedby={error ? 'join-error' : undefined}
                  onChange={(e) => {
                    rename(e.target.value)
                    report('')
                  }}
                />
              </label>
              {error && <JoinError message={error} />}
              <button disabled={busy || !nickname.trim()} className="btn primary">
                {busy ? tr('One moment…') : tr('Join {0}', preview.squad)}
              </button>
              <p>{tr('{0} gets a ping and lets you in.', preview.organiser)}</p>
              {cloud && <JoinTerms />}
              <Conduct />
            </form>
          </section>
        </div>
      ) : (
        <div className="join-panel join-check">
          {error ? (
            <>
              <h1>{tr('Join the squad')}</h1>
              <JoinError message={error} />
              {error !== invalid && (
                <button
                  className="btn primary"
                  onClick={() => {
                    report('')
                    retry((i) => i + 1)
                  }}
                >
                  {tr('Try again')}
                </button>
              )}
              <a href="#app" className="btn soft">
                {tr('Back to clubhouses')}
              </a>
            </>
          ) : (
            <p role="status">{tr('Checking this device…')}</p>
          )}
        </div>
      )}
    </main>
  )
}
