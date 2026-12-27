import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { TriangleAlert } from 'lucide-react'
import { firstCourt, courtFeedback, courtLimit, usedCourts } from '../shared/court-name'
import { sameName, nickname } from '../shared/identity'
import { player, type Player, type Board } from './display'
import { useClub } from './context'
import { tr, problemText } from './language'
import { stash } from './ui'
import { Problem } from './api'
import { replaceRoute } from './navigation'
import { NightCourt } from './NightCourt'
import './door.css'

type Known = Pick<Player, 'name' | 'courtName' | 'retired'>
export function useNames(full = '', court?: string, known: Known[] = []) {
  const [name, rename] = useState(full)
  const [own, setOwn] = useState(court)
  const [declined, decline] = useState<{ court?: string; full?: string; offers: string[] }>()
  const value = own ?? firstCourt(name)
  const feedback = courtFeedback(value, name, usedCourts(known))
  const same =
    !!name.trim() &&
    (known.some((p) => !p.retired && sameName(name.trim(), p.name)) || name.trim() === declined?.full)
  const clash = !!feedback.value && declined?.court === feedback.value
  const issue = clash ? 'taken' : feedback.issue
  return {
    name,
    court: value,
    clean: feedback.value,
    count: feedback.count,
    over: feedback.over,
    valid: nickname.safeParse(name).success && !issue && !same,
    issue,
    same,
    rejected: !!declined,
    offers: clash ? declined.offers : feedback.suggestions,
    setName: (v: string) => {
      rename(v)
      decline(undefined)
    },
    setCourt: (v: string) => {
      setOwn(v)
      decline(undefined)
    },
    reject: (error: unknown) => {
      if (error instanceof Problem && error.code === 'courtTaken') {
        decline({ court: feedback.value, offers: error.courtSuggestions ?? [] })
        return true
      }
      if (
        error instanceof Error &&
        [
          'Choose another nickname or ask the organiser to review pending requests.',
          'Someone already uses that nickname.',
        ].includes(error.message)
      ) {
        decline({ full: name.trim(), offers: [] })
        return true
      }
      return false
    },
  }
}
export type NameFields = ReturnType<typeof useNames>
export function Names({
  value: v,
  mine = false,
  focus = false,
  again,
  onEdit,
}: {
  value: NameFields
  mine?: boolean
  focus?: boolean
  again?: () => void
  onEdit?: () => void
}) {
  const court = useRef<HTMLInputElement>(null),
    hint = useId()
  useLayoutEffect(() => {
    if (focus) {
      court.current?.focus({ preventScroll: true })
      court.current?.select()
    }
  }, [focus])
  const first = v.name.trim().split(/\s+/)[0],
    bad = !!v.issue && v.issue !== 'empty'
  const alert = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (v.rejected) {
      alert.current?.focus({ preventScroll: true })
      alert.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [v.rejected])
  const line = v.same
    ? tr('{0}’s already in. If that’s not you, add something to your name.', v.name.trim())
    : v.issue === 'taken'
      ? tr('There’s already a {0}. Two gets messy.', v.clean)
      : v.issue === 'long'
        ? tr('{0} too many. Nobody’s shouting all that.', v.over)
        : v.issue === 'blank'
          ? tr('It needs at least one letter or number.')
          : v.issue === 'invalid'
            ? tr('Check your court name.')
            : v.issue === 'empty' && first && !firstCourt(first)
              ? tr('{0}’s a lot to shout. What’s the short one?', first)
              : tr('Your court name’s what they shout. Six letters, tops.')
  return (
    <div className="names-block">
      <div className="two-names">
        <label className="door-field">
          <span>{tr('Your name')}</span>
          <input
            name="name"
            required
            autoComplete="name"
            autoCapitalize="words"
            maxLength={22}
            value={v.name}
            placeholder={tr('Alba de la Fuente')}
            onChange={(e) => {
              v.setName(e.target.value)
              onEdit?.()
            }}
            aria-invalid={v.same || undefined}
            aria-describedby={v.same ? hint : undefined}
          />
        </label>
        <label className="door-field">
          <span>
            {tr('Court name')}
            {v.count > 0 && (
              <b aria-hidden>
                {v.count}/{courtLimit}
              </b>
            )}
          </span>
          <input
            ref={court}
            name="courtName"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            required
            aria-label={tr('Court name')}
            aria-invalid={(bad && !v.same) || undefined}
            aria-describedby={hint}
            value={v.court}
            placeholder={v.name ? (v.offers[0] ?? '') : tr('Alba')}
            onChange={(e) => {
              v.setCourt(e.target.value)
              onEdit?.()
            }}
          />
        </label>
      </div>
      <div
        className="door-help"
        ref={alert}
        tabIndex={v.rejected ? -1 : undefined}
        id={hint}
        role={bad || v.same ? 'alert' : undefined}
        aria-live="polite"
      >
        {(bad || v.same) && <TriangleAlert aria-hidden size={18} />}
        <span>
          {line}
          {mine && !v.same && !bad && ' ' + tr('Old results change to match.')}
        </span>
      </div>
      {(v.same || v.issue) && (
        <div className="name-picks" role="group" aria-label={tr('Court names that fit')}>
          {again && (v.same || v.issue === 'taken') && (
            <button type="button" className="btn primary compact" onClick={again}>
              {tr('That’s me')}
            </button>
          )}
          {!v.same &&
            v.offers.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => {
                  v.setCourt(s)
                  onEdit?.()
                  court.current?.focus()
                }}
              >
                {s}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
const asked = new Set<string>()
const identity = (board: Board) => 'court-name-v1:' + board.group.id + ':' + board.me
export function useCourtPrompt(props: {
  board: Board
  path: string
  alreadyJoined?: boolean
  demo?: unknown
  status: string
}) {
  const { board, path, alreadyJoined, demo, status } = props
  const [eligible] = useState(!path && !alreadyJoined && !demo)
  useLayoutEffect(() => {
    if (!eligible || status !== 'live' || path || !player(board.group, board.me)?.confirmCourtName)
      return
    const key = identity(board)
    if (asked.has(key)) return
    asked.add(key)
    const attempts = Number(stash(key) || 0)
    if (
      attempts >= 3 ||
      board.group.games.some(
        (m) =>
          !m.score && !m.cancelled && m.starts <= board.now && board.now < m.starts + m.minutes * 60000,
      )
    )
      return
    stash(key, String(attempts + 1))
    replaceRoute('s/' + board.group.id + '/account/court-name')
  }, [eligible, path, status, board])
}
export function ConfirmName() {
  const { g, board, me, run, base } = useClub(),
    p = player(g, me)!
  const names = useNames(p.name, p.courtName, [
    ...g.players.filter((row) => row.id !== me),
    ...board.pending,
  ])
  const [error, report] = useState('')
  const [busy, sending] = useState(false)
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!names.valid || busy) return
    sending(true)
    report('')
    try {
      await run({
        op: 'action',
        revision: board.revision,
        action: {
          type: 'profile',
          name: names.name.trim(),
          courtName: names.clean,
          alias: p.alias || '',
        },
      })
      stash(identity(board), null)
      replaceRoute(base)
    } catch (error) {
      if (!names.reject(error)) report(problemText((error as Error).message))
    } finally {
      sending(false)
    }
  }
  return (
    <main className="door-page confirm-name">
      <header className="door-top">
        <b>{tr('One quick thing')}</b>
      </header>
      <form className="door-flow" onSubmit={save}>
        <div className="door-story">
          <h1 className="night-title">{tr('What do they shout?')}</h1>
          <p className="night-lead">
            {tr(
              'You’ve got a court name now. It goes over your coin, on the scorecard and in the table. Your full name’s still on your card.',
            )}
          </p>
        </div>
        <div className="door-court">
          <NightCourt
            moment="agree"
            night={false}
            scale={3.35}
            layout="centre"
            players={[{ ...p, id: 'preview', courtName: names.issue ? p.courtName : names.clean }]}
          />
        </div>
        <div className="door-form">
          <Names value={names} focus onEdit={() => report('')} />
          <small>{tr('Change it whenever you like. We only ask once.')}</small>
          {error && <div role="alert">{error}</div>}
        </div>
        <div className="door-dock">
          <button className="btn primary" disabled={!names.valid || busy}>
            {names.valid ? tr('Shout “{0}”', names.clean) : tr('Pick one that fits')}
          </button>
        </div>
      </form>
    </main>
  )
}
