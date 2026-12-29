import { FeatureTour } from './Highlights'
import { useEffect, useState, type ReactNode, type FormEventHandler } from 'react'
import { ChevronLeft, ChevronRight, Smartphone } from 'lucide-react'
import { Brand, Share } from './ui'
import { cloud } from './edition'
import { tr, LanguagePicker, playerCount, locale, languageQuery } from './language'
import { ThemeSwitch, useTheme, useDark } from './Theme'
import { stepView } from './Plan'
import { useOffer } from './offer'
import { NightCourt } from './NightCourt'
import { useWidth } from './useWidth'
import { Names, type NameFields } from './Names'
import { type Player } from './display'
import { type InvitePreview } from '../shared/protocol'
import { groupName } from '../shared/schema'
import { goto } from './navigation'
import { type Moment } from './court-layout'
import './door.css'

export function DoorTop({
  exit,
  label,
  extra,
  prefs = true,
}: {
  exit?: string | (() => void)
  label?: string
  extra?: ReactNode
  prefs?: boolean
}) {
  return (
    <header className="door-top">
      {typeof exit === 'function' ? (
        <button type="button" className="door-back" aria-label={tr('Back')} onClick={exit}>
          <span className="back">
            <ChevronLeft aria-hidden />
          </span>
        </button>
      ) : exit ? (
        <a
          className="door-back"
          href={exit}
          aria-label={label ? tr('Back') + ' · ' + label : tr('Back')}
        >
          <span className="back">
            <ChevronLeft aria-hidden />
          </span>
          <span className="back-title">{label}</span>
        </a>
      ) : (
        <Brand href="#app" />
      )}
      <div className="door-tools">
        {extra}
        {prefs && (
          <>
            <LanguagePicker />
            <ThemeSwitch />
          </>
        )}
      </div>
    </header>
  )
}
export function Door({
  moment,
  keep = false,
  top,
  children,
  kind = '',
  backdrop,
  embedded,
}: {
  moment: Moment
  keep?: boolean
  top?: ReactNode
  children: ReactNode
  backdrop?: string
  embedded?: boolean
  kind?: string
}) {
  const dark = useTheme()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  if (embedded)
    return (
      <div className={kind + ' entry-campus'}>
        {top}
        {children}
      </div>
    )
  return (
    <div data-theme={dark && !keep ? 'night' : 'day'}>
      <div
        className={'app door ' + (!dark || keep ? 'day ' : '') + kind}
        style={backdrop ? ({ ['--landing']: backdrop } as import('react').CSSProperties) : undefined}
        data-moment={moment}
        data-keep={keep ? '' : undefined}
      >
        <main className="door-page">
          {top}
          {children}
        </main>
      </div>
    </div>
  )
}
export function DoorTerms({ demo, guest }: { demo?: boolean; guest?: string }) {
  const { firstMonthFree } = useOffer(!demo)
  function copy() {
    if (!cloud)
      return guest
        ? tr('{0} has to say yes. It’s free to join and free to play.', guest)
        : tr('You’ll be the organiser. It’s free, and it all stays on {0}.', location.host)
    if (!firstMonthFree)
      return [
        guest ? tr('{0} has to say yes.', guest) : tr('You’ll be the organiser. Free to start.'),
        tr('The four players on court each need a £1.49 monthly pass to record a score.'),
        tr('Nothing’s charged unless you choose it.'),
      ].join(' ')
    return guest
      ? tr(
          'Your free month starts when your organiser says yes. No automatic charges. Then the four on court each need a £1.49 monthly pass to record scores.',
        )
      : tr(
          'You’ll be the organiser. Free to start. After your first month, saving scores is £1.49 a month each. Nothing’s charged unless you choose it.',
        )
  }
  return (
    <div className="door-note">
      {demo ? (
        tr('Try the steps with made-up names. Nothing here creates a real squad.')
      ) : (
        <>
          {copy()}{' '}
          {cloud && (
            <>
              <a href={'/about.html' + languageQuery() + '#plan'} target="_blank" rel="noreferrer">
                {tr('How passes work')}
              </a>
              .{' '}
            </>
          )}
          {tr('Play fair, and only use photos people are happy with.')}
        </>
      )}
    </div>
  )
}
export function ClubCourt({
  squad,
  me,
  photos = [],
  join = false,
  moment = 'find',
}: {
  squad: string
  me?: Player
  photos?: string[]
  join?: boolean
  moment?: Moment
}) {
  const dark = useDark()
  const [expanded, more] = useState(false)
  const anonymous = Array.from({ length: 4 }, (_, i) =>
    photos[i] ? { id: 'photo-' + i, name: '', photo: photos[i] } : null,
  )
  const corner = useWidth(700)
  const spot = me ?? { id: 'new', name: '?' }
  return (
    <div
      data-new-player={me ? undefined : ''}
      className={'door-court' + (join ? ' at-gate' : '') + (!squad.trim() ? ' faint' : '')}
    >
      <div aria-hidden>
        <NightCourt
          moment={moment}
          layout={join ? 'gate' : 'wall'}
          night={dark}
          camera={corner ? 'corner' : 'side'}
          scale={(join ? 2.2 : 2.3) * (corner ? 0.82 : 1)}
          players={join ? [...anonymous, spot] : [spot, null, null, null]}
          label={(p) => (p === spot ? (me ? p.courtName || p.name : tr('You')) : '')}
          inscription={squad.trim() || tr('Your squad')}
        />
      </div>
      {join && photos.length > 4 && (
        <div className="door-faces">
          <button type="button" aria-expanded={expanded} onClick={() => more(!expanded)}>
            {tr('Player photos')} · {photos.length} {expanded ? '−' : '+'}
          </button>
          {expanded && (
            <div>
              {photos.map((p, i) => (
                <img key={i} alt="" src={p} width="52" height="52" />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
type Common = {
  names: NameFields
  submit: FormEventHandler<HTMLFormElement>
  busy: boolean
  error: string
  clear: () => void
}
const preview = (names: NameFields, colour = 0) =>
  names.issue ? undefined : { id: 'me-preview', name: names.clean, colour }
export function StartForm({
  names,
  submit,
  busy,
  error,
  clear,
  squad,
  type,
  exit,
  demo,
  practice,
}: Common & {
  practice?: ReactNode
  squad: string
  type: (value: string) => void
  exit: string
  demo: boolean
}) {
  useEffect(() => {
    if (!demo) stepView('details')
  }, [demo])
  const ok = names.valid && groupName.safeParse(squad).success
  return (
    <Door
      moment="find"
      kind={practice ? 'paint-club host-practice' : 'paint-club'}
      top={
        <>
          <DoorTop
            label={tr('Start a squad')}
            exit={exit}
            extra={demo && !practice && <strong>{tr('Practice run')}</strong>}
          />
          {practice}
        </>
      }
    >
      <form className="door-flow" onSubmit={submit}>
        <div className="door-story">
          <h1 className="night-title">
            {error
              ? tr('That didn’t work.')
              : ok
                ? tr('Now that’s a club.')
                : tr('What do you lot call yourselves?')}
          </h1>
          <p className="night-lead wide-note">
            {tr('The group chat name will do. It goes on your court, and you can change it later.')}
          </p>
        </div>
        <ClubCourt squad={squad} me={preview(names)} />
        <div className="door-form">
          <label className="door-field">
            {tr('Squad name')}
            <input
              required
              value={squad}
              maxLength={42}
              autoComplete="off"
              placeholder={tr('The group chat name will do')}
              onChange={(e) => {
                type(e.target.value)
                clear()
              }}
            />
          </label>
          <Names value={names} onEdit={clear} />
          {error && <p role="alert">{error}</p>}
          {!practice && <DoorTerms demo={demo} />}
          {demo && !practice && <FeatureTour />}
        </div>
        <div className="door-dock">
          <button disabled={busy || !ok} className="btn primary">
            {busy
              ? tr('Painting the lines')
              : demo && !practice
                ? tr('Preview squad')
                : tr('Start the squad')}
          </button>
        </div>
      </form>
    </Door>
  )
}
function focusHeading(element: HTMLHeadingElement | null) {
  element?.focus({ preventScroll: true })
}
export function ClosedInvite({ squad, incomplete = false }: { squad?: string; incomplete?: boolean }) {
  return (
    <Door moment="five" top={<DoorTop />}>
      <div className="door-flow">
        <div className="door-story">
          <h1 className="night-shout" tabIndex={-1} ref={focusHeading}>
            {squad
              ? tr('No room at the court.')
              : incomplete
                ? tr('This link looks incomplete.')
                : tr('This invite’s finished.')}
          </h1>
          <p className="night-lead">
            {squad
              ? tr(
                  'This squad’s full at the moment. Ask whoever sent the invite to make room, then open it again.',
                )
              : incomplete
                ? tr('Ask whoever sent it to copy the whole invite.')
                : tr(
                    'Invites last 48 hours, or until the organiser replaces them. Ask whoever sent it for a new one.',
                  )}
          </p>
        </div>
        <ClubCourt squad={squad ?? ''} join moment="five" />
        <div className="door-form">
          <a className="btn soft door-return" href="#returning">
            <Smartphone aria-hidden />
            <span>
              {tr('Played here before?')}
              <small>{tr('You don’t need an invite to come back')}</small>
            </span>
            <ChevronRight aria-hidden />
          </a>
          <Share
            label={squad ? tr('Tell the organiser') : tr('Ask for a new link')}
            text={
              squad
                ? tr('I tried to join {0}, but the squad is full. Could you make room for me?', squad)
                : tr('My Padel Riot invite no longer works. Can you send me a fresh one?')
            }
          />
        </div>
        <div className="door-dock">
          <a className="btn primary" href="#enter">
            {tr('I’ve got another link')}
          </a>
          <a className="btn soft" href={squad ? '#app' : '#top'}>
            {squad ? tr('Back to clubhouses') : tr('Go to the front page')}
          </a>
        </div>
      </div>
    </Door>
  )
}
export function JoinForm({
  names,
  submit,
  busy,
  error,
  clear,
  details,
  handoff,
}: Common & { details: InvitePreview; handoff?: ReactNode }) {
  const { squad, organiser, photos, players, nextDay } = details
  if (details.full) return <ClosedInvite squad={squad} />
  const weekday =
    nextDay === undefined
      ? ''
      : new Date(Date.UTC(2026, 0, 4 + nextDay)).toLocaleDateString(locale(), {
          weekday: 'long',
          timeZone: 'UTC',
        })
  return (
    <Door moment="five" top={<DoorTop />}>
      <form className="door-flow" onSubmit={submit}>
        <div className="door-story">
          <h1 className="night-shout">{tr('{0} wants you in.', organiser)}</h1>
          <p className="night-lead">
            <b>{squad}.</b>{' '}
            {players === 1
              ? tr('1 player so far. You’d be the second.')
              : weekday
                ? tr('{0} players, and the next match is on {1}.', players, weekday)
                : playerCount(players)}
          </p>
        </div>
        <ClubCourt
          squad={squad}
          me={preview(names, details.colour)}
          photos={photos}
          join
          moment="five"
        />
        <div className="door-form">
          {handoff}
          <Names value={names} onEdit={clear} again={() => goto('returning')} />
          {error && <p role="alert">{error}</p>}
          <DoorTerms guest={organiser} />
        </div>
        <div className="door-dock">
          <button className="btn primary" disabled={busy || !names.valid}>
            {busy ? tr('Asking {0}', organiser) : tr('Ask to join')}
          </button>
        </div>
      </form>
    </Door>
  )
}
