import { ArrowUpRight, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { useContext, useId, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { Session, useClub } from './context'
import { tr } from './language'
import './setting-list.css'

export interface SettingItem {
  key: string
  label: string
  note?: ReactNode
  Icon?: LucideIcon
  face?: ReactNode
  value?: ReactNode
  count?: number
  to?: string
  href?: string
  tap?: () => void
  outside?: boolean
  risk?: boolean
}
export type SettingGroup = { title?: string; items: (SettingItem | false | null | undefined)[] }

const query = typeof matchMedia === 'function' ? matchMedia('(min-width: 46rem)') : null
function watch(change: () => void) {
  query?.addEventListener('change', change)
  return () => query?.removeEventListener('change', change)
}
export function useTwinSettings() {
  return useSyncExternalStore(
    watch,
    () => !!query?.matches,
    () => false,
  )
}

export function SettingLine({
  item,
  active = false,
  scope = 'account',
}: {
  item: SettingItem
  active?: boolean
  scope?: string
}) {
  // Instructions can appear while a guest is still waiting for approval.
  // Only a link to a squad page requires a signed-in navigation context.
  const go = useContext(Session)?.go
  const { label, note, Icon, face, value, count, to, tap, href, outside, risk } = item
  const target = !!(href || tap || (to && go))
  const body = (
    <>
      {face ??
        (Icon && (
          <span className="setting-icon">
            <Icon aria-hidden="true" />
          </span>
        ))}
      <span className="setting-name">
        <b>{label}</b>
        {note && <small>{note}</small>}
      </span>
      {value != null && value !== '' && <span className="setting-value">{value}</span>}
      {count != null && count > 0 && <b className="setting-dot">{count}</b>}
      {target &&
        (outside ? (
          <ArrowUpRight className="setting-arrow" aria-hidden="true" />
        ) : (
          <ChevronRight className="setting-arrow" aria-hidden="true" />
        ))}
    </>
  )
  const attrs = {
    className: 'setting-line' + (risk ? ' warning-line' : ''),
    'aria-current': active ? ('page' as const) : undefined,
    ['data-' + scope]: item.key,
  }
  return href ? (
    <a
      {...attrs}
      href={href}
      target={outside ? '_blank' : undefined}
      rel={outside ? 'noopener noreferrer' : undefined}
    >
      {body}
    </a>
  ) : target ? (
    <button type="button" {...attrs} onClick={tap ?? (() => go?.(to))}>
      {body}
    </button>
  ) : (
    <div {...attrs}>{body}</div>
  )
}

export function SettingsBlock({
  group,
  active,
  scope,
}: {
  group: SettingGroup
  active?: string
  scope?: string
}) {
  const any = group.items.some(Boolean)
  return any ? (
    <section className="settings-block">
      {group.title && <h2>{group.title}</h2>}
      <div className="settings-box">
        {group.items.map(
          (item) =>
            item && (
              <SettingLine key={item.key} scope={scope} item={item} active={item.key === active} />
            ),
        )}
      </div>
    </section>
  ) : null
}

export function SettingsFrame({
  nav,
  heading,
  scope,
  groups,
  opening,
  page,
  focus,
  children,
  tools,
  back,
}: {
  nav: string
  heading?: string
  scope: string
  groups: SettingGroup[]
  opening?: ReactNode
  page?: string
  focus: string
  children: ReactNode
  tools?: ReactNode
  back?: () => void
}) {
  const { back: previous } = useClub()
  const wide = useTwinSettings()
  const bar = (label?: string) => (
    <div className="settings-back">
      <button type="button" className="icon-btn" onClick={back ?? previous} aria-label={tr('Back')}>
        <ChevronLeft />
      </button>
      {label && <h1>{label}</h1>}
      {tools}
    </div>
  )
  return (
    <div className={'settings-grid ' + scope + '-view' + (wide ? ' twin-settings' : ' single-settings')}>
      {(wide || !page) && (
        <nav className="setting-nav" aria-label={nav}>
          {bar(nav)}
          {opening}
          {groups.map((group) => (
            <SettingsBlock
              key={group.title}
              scope={scope}
              group={group}
              active={wide ? focus : undefined}
            />
          ))}
        </nav>
      )}
      {(wide || page) && (
        <div className="settings-page">
          {!wide && bar(heading)}
          {children}
        </div>
      )}
    </div>
  )
}
export function SettingTitle({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="setting-lead">
      <h1 className="night-title">{label}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}
export function SettingsFoot({ children, conflict }: { children: ReactNode; conflict?: boolean }) {
  const label = useId()
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const choices = panel.current
    if (!conflict || !choices) return
    // Reveal the warning and both decisions together once. An edit while
    // the same warning is open must leave focus in the player's field.
    choices.focus({ preventScroll: true })
    if (document.activeElement === choices)
      choices.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [conflict])
  return (
    <div
      className="setting-foot"
      ref={panel}
      role={conflict ? 'group' : undefined}
      aria-labelledby={conflict ? label : undefined}
      tabIndex={conflict ? -1 : undefined}
    >
      {conflict && (
        <p id={label} className="setting-alert" role="status">
          {tr('Another device saved changes. Your edits are still here. Which version do you want?')}
        </p>
      )}
      {children}
    </div>
  )
}

export function SaveChanges({
  label,
  saving,
  blocked,
  invalid,
}: {
  label: string
  saving: boolean
  blocked: boolean
  invalid?: string
}) {
  const { status } = useClub()
  const id = useId()
  const reason = status === 'offline' ? tr('You’re offline. Try again when you’re connected.') : invalid
  return (
    <>
      <small id={id} role="status" className="save-reason">
        {saving ? '' : reason}
      </small>
      <button
        type="submit"
        className="btn primary"
        disabled={blocked || saving || !!reason}
        aria-busy={saving}
        aria-describedby={reason ? id : undefined}
      >
        {saving ? tr('Saving…') : label}
      </button>
    </>
  )
}
