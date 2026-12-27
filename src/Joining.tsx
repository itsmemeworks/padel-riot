import { lazy, useEffect, useRef, useState, type FormEvent } from 'react'
import { JoinForm } from './Door'
import { useNames } from './Names'
import { invitationProof, parseSecret, type InvitePreview } from '../shared/protocol'
import { HandOffInvite } from './InstallView'
import { request, deepUrl, Problem } from './api'

import { LanguagePicker, problemText, tr, useLanguage } from './language'
import { replaceRoute } from './navigation'
import { stepView } from './Plan'

import { ThemeSwitch, useTheme } from './Theme'
import { Brand, Share } from './ui'
import './joining.css'

const AlreadyPlayed = lazy(async () => ({ default: (await import('./CheckedCourts')).AlreadyPlayed }))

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

export function Invitation({ route, recovering }: { route: string; recovering: boolean }) {
  useLanguage()
  const dark = useTheme()
  const [preview, show] = useState<InvitePreview>()
  const names = useNames()
  const [busy, sending] = useState(false)
  const [error, report] = useState('')
  const [tries, retry] = useState(0)
  const invite = parseSecret('#' + route)
  const group = invite?.group,
    token = invite?.token
  const invalid = 'This invitation has expired or been revoked. Ask for a new link.'
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    if (recovering) return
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
  }, [group, token, tries, recovering])
  async function send(e: FormEvent) {
    e.preventDefault()
    if (!group || !token || busy || !preview || preview.full || !names.valid) return
    const signal = controller.current?.signal
    sending(true)
    report('')
    try {
      await request(
        { op: 'join', group, token, name: names.name.trim(), courtName: names.clean },
        '?sync=2',
        signal,
      )
      if (signal?.aborted) return
      stepView('sent')
      replaceRoute('s/' + group + '/start')
    } catch (e) {
      if (signal?.aborted) return
      if (names.reject(e)) return
      const message = (e as Error).message
      // The last place may have gone while someone was typing.
      if (message === 'This squad is full.') {
        show({ ...preview, full: true })
        return
      }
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
  if (recovering) return <AlreadyPlayed back={() => history.back()} />
  if (preview)
    return (
      <JoinForm
        details={preview}
        handoff={group && token && <HandOffInvite invite={deepUrl(group, 'invite', token)} />}
        names={names}
        submit={send}
        busy={busy}
        clear={() => report('')}
        error={problemText(error)}
      />
    )
  return (
    <main className={'entry app join-page' + (dark ? '' : ' day')}>
      <header>
        <Brand href="#app" />
        <div className="join-preferences">
          <ThemeSwitch />
          <LanguagePicker />
        </div>
      </header>
      <div className="join-panel join-check">
        {error ? (
          <>
            {error === invalid ? (
              <>
                <h1
                  tabIndex={-1}
                  ref={(n) => {
                    if (n && document.activeElement === document.body) n.focus()
                  }}
                  className="night-title"
                >
                  {tr('This invite’s run out.')}
                </h1>
                <p>
                  {tr(
                    'Invites last 48 hours. Ask whoever sent it for a new one. It takes them a second.',
                  )}
                </p>
                <Share
                  label={tr('Ask for a new link')}
                  text={tr('My Padel Riot invite’s run out. Can you send me a fresh one?')}
                />
                <a href="#demo" className="btn soft">
                  {tr('Have a look round first')}
                </a>
              </>
            ) : (
              <>
                <h1>{tr('Join the squad')}</h1>
                <JoinError message={error} />
              </>
            )}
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
    </main>
  )
}
