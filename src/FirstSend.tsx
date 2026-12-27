import { useState } from 'react'
import { CalendarCheck, Check, Copy, Lock, Share2 } from 'lucide-react'
import { useClub } from './context'
import { useWidth } from './useWidth'
import { tr } from './language'
import { NightSheet } from './NightSheet'
import { readSlate, writeSlate } from './pencil'
import { active } from './display'
import { deepUrl } from './api'

export function FirstSend({ night = false }: { night?: boolean }) {
  const { board, g, go, now, busy, send, decide, invite, holdInvite, status } = useClub()
  const [tone, set] = useState(night ? 2 : 0)
  const [confirm, ask] = useState<'copy' | 'share' | false>(false)
  const [opening, working] = useState(false)
  const [error, fail] = useState('')
  const wide = useWidth(1080)
  const choices = [
    [
      tr('Cheeky'),
      tr(
        'I’ve made us a padel league. It draws the teams and keeps the scores, so nobody can lie about it any more. Get in:',
      ),
    ],
    [
      tr('Straight'),
      tr(
        'I’ve set up our padel squad. It sorts nights, teams and scores in one place. Takes a minute to join:',
      ),
    ],
    [tr('With a night'), tr('Padel on Thursday? I need three. Join here and say you’re in:')],
  ]
  const full = !!g.settings.capacity && active(g).length >= g.settings.capacity
  const good = !!board.inviteUntil && board.inviteUntil > now
  const canSend = !full && status === 'live' && !busy && !opening
  const copy = wide || !navigator.share
  async function share(link: boolean) {
    if (!canSend) return
    working(true)
    fail('')
    try {
      let key = invite
      if (!key?.until || key.until <= now || !good) {
        if (
          good &&
          !(await decide(
            tr('Replace link'),
            tr('Replace the current link? The previous one will stop working.'),
          ))
        )
          return
        key = (await send({ op: 'issue', kind: 'invite' }))?.token
        if (!key || key.kind !== 'invite') {
          fail(tr('Couldn’t create an invite. Try again.'))
          return
        }
        holdInvite(key)
      }
      const url = deepUrl(g.id, 'invite', key.value)
      const text = link ? url : choices[tone][1] + '\n\n' + url
      if (link || copy) await navigator.clipboard.writeText(text)
      else await navigator.share({ text })
      ask(link || copy ? 'copy' : 'share')
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        fail(tr('Sharing didn’t open. Try again or copy the link.'))
    } finally {
      working(false)
    }
  }
  return (
    <NightSheet
      close={() => go()}
      title={confirm ? tr('Did it go?') : tr('Get them in')}
      foot={
        confirm ? (
          <>
            <button
              className="btn primary"
              onClick={() => {
                writeSlate(board, { ...readSlate(board), sent: now })
                go()
              }}
            >
              {tr('Sent it')}
            </button>
            <button className="btn soft" onClick={() => ask(false)}>
              {tr('Pick another way')}
            </button>
          </>
        ) : (
          <>
            {full && <p role="alert">{tr('The roster is full. Increase the size in Admin first.')}</p>}
            {error && <p role="alert">{error}</p>}
            {status === 'offline' && <p role="status">{tr('Offline')}</p>}
            <button className="btn primary" disabled={!canSend} onClick={() => share(false)}>
              {copy ? <Copy /> : <Share2 />}
              {copy ? tr('Copy message and link') : tr('Send to the group chat')}
            </button>
            <button className="btn soft" disabled={!canSend} onClick={() => share(true)}>
              <Copy />
              {tr('Just the link')}
            </button>
          </>
        )
      }
    >
      <span role="status" className="sheet-copied">
        {confirm === 'copy' && (
          <>
            <Check aria-hidden />
            {tr('Copied')}
          </>
        )}
      </span>
      {confirm ? (
        <p>
          {tr(
            'We can’t see your group chat, so we only know once somebody knocks. You’ll get their name to say yes or no to.',
          )}
        </p>
      ) : (
        <>
          <div role="group" className="chip-line" aria-label={tr('How it sounds')}>
            {choices.map(([label], i) => (
              <button
                className={'btn compact ' + (tone === i ? 'primary' : 'soft')}
                onClick={() => set(i)}
                key={i}
                aria-pressed={tone === i}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="invite-bubble" key={tone} aria-live="polite">
            {choices[tone][1]}
            <br />
            <b>{tr('your invite link')}</b>
          </p>
          <div>
            <div className="night-row">
              <CalendarCheck />
              <div className="grow">
                <b>{tr('It works for 48 hours')}</b>
                <small>{tr('Make another any time')}</small>
              </div>
            </div>
            <div className="night-row">
              <Lock />
              <div className="grow">
                <b>{tr('You let each person in')}</b>
                <small>{tr('A link on its own gets nobody through the gate')}</small>
              </div>
            </div>
          </div>
        </>
      )}
    </NightSheet>
  )
}
