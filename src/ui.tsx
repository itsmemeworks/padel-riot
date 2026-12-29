import { letters } from '../shared/court-name'
import { minimumText, avatarTint, avatarInk } from './design'
import { BrandArt } from './BrandArt'
import { sitePrefix } from './edition'
import { locale, tr } from './language'
import { Session } from './context'
import {
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { Check, ChevronDown, Copy, Share2 } from 'lucide-react'
import { type Group, type Player, type ID, player } from './display.js'
import type { Result } from '../shared/stats.js'
export function counted(n: number, label: string, plural = label + 's') {
  return n.toLocaleString(locale()) + ' ' + tr(n === 1 ? label : plural)
}
// The offline app embeds the artwork once, however many places use the ball.
export function Ball({ size, className }: { size?: number; className?: string }) {
  return <img src={sitePrefix + '/ball.webp'} width={size} height={size} className={className} alt="" />
}
export function Brand({ href = '#top' }: { href?: string }) {
  return (
    <a className="brand" href={href} aria-label={tr('Padel Riot home')}>
      <BrandArt />
    </a>
  )
}
export function formDescription(form?: Result[]) {
  if (!form?.length) return ''
  if (form.length === 1) return ' · ' + tr('Last match') + ' · ' + tr(form[0])
  return tr(' · Last {0} · {1}', form.length, form.map((r) => tr(r)).join(' '))
}
export function Avatar({
  p,
  size = 34,
  form,
  decorative = false,
  unassigned = false,
}: {
  unassigned?: boolean
  p?: Player
  size?: number
  form?: Result[]
  decorative?: boolean
}) {
  const n = p?.avatar,
    tag = p?.courtName || p?.name || tr('Open spot')
  const tint = unassigned ? 'var(--pr-c-lilac)' : avatarTint(p?.colour ?? n)
  const style: CSSProperties = {
    ['--person' as string]: tint,
    width: size,
    height: size,
    fontSize: Math.max(minimumText, size * 0.39),
  }
  const portrait = n !== undefined && !p?.photo
  if (portrait) style.backgroundPosition = (n % 3) * 50 + '% ' + Math.floor(n / 3) * 50 + '%'
  else if (!p?.photo) {
    style.backgroundColor = tint
    style.color = avatarInk
  }
  const alt = tag + formDescription(form)
  return (
    <span
      className={portrait ? 'avatar club-portrait' : 'avatar'}
      style={style}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : alt}
      title={decorative ? undefined : alt}
    >
      {p?.photo ? (
        <img alt="" src={p.photo} />
      ) : n === undefined ? (
        (p?.name && letters(tag)[0]?.toUpperCase()) || '?'
      ) : null}
    </span>
  )
}
export function Stack({
  g,
  list,
  size = 33,
  limit = 6,
  profiles = false,
}: {
  profiles?: boolean
  g: Group
  list: ID[]
  size?: number
  limit?: number
}) {
  const session = useContext(Session)
  // Overlap decorative stacks only. Each profile has its own tap area.
  const overlap = profiles && session ? 0 : size * 0.245
  return (
    <span className="avatar-stack" style={{ '--gap': -overlap + 'px' } as CSSProperties}>
      {list.slice(0, limit).map((id, i) => {
        const p = player(g, id)
        return profiles && session && p ? (
          <button
            key={id + i}
            type="button"
            className="person-link face-link"
            data-form-player={id}
            aria-label={p.courtName ?? p.name}
            onClick={() => session.go('player/' + id)}
          >
            <Avatar size={size} p={p} decorative />
          </button>
        ) : (
          <Avatar key={id + i} size={size} p={p} />
        )
      })}
      {list.length > limit && (
        <span className="avatar extras" style={{ height: size, width: size }}>
          +{list.length - limit}
        </span>
      )}
    </span>
  )
}
export function FormDots({ values }: { values: Result[] }) {
  return (
    <span
      className="form-dots"
      aria-label={
        values.length
          ? tr('Last results, oldest first. {0}', values.map((r) => tr(r)).join(', '))
          : tr('No results')
      }
    >
      {values.map((r, i) => (
        <span className={'f-' + r} key={i}>
          {tr(r)}
        </span>
      ))}
    </span>
  )
}
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (v: T) => void
  disabled?: boolean
}) {
  return (
    <span className="sel">
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </span>
  )
}
export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (v: T) => void
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([k, v]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>
          {v}
        </button>
      ))}
    </div>
  )
}
export function Toggle({
  on,
  onChange,
  children,
  disabled = false,
}: {
  on: boolean
  onChange: (v: boolean) => void
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      role="switch"
      aria-checked={on}
      className="toggle"
      onClick={() => onChange(!on)}
    >
      <span>{children}</span>
      <span className="switch" />
    </button>
  )
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="meter">
      <i style={{ width: Math.min(100, Math.max(0, value * 100)) + '%' }} />
    </span>
  )
}
export function Share({
  text: content,
  credit = false,
  label = tr('Share'),
  copy = false,
  onSaved,
}: {
  text: string
  credit?: boolean
  label?: string
  copy?: boolean
  onSaved?: () => void
}) {
  const text = credit ? content + '\n🎾 Padel Riot' : content
  const [status, set] = useState('')
  useEffect(() => {
    if (status === 'Copied') {
      const id = setTimeout(() => set(''), 2200)
      return () => clearTimeout(id)
    }
  }, [status])
  async function run() {
    try {
      if (!copy && navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        set('Copied')
      }
      onSaved?.()
    } catch (e) {
      if ((e as Error).name !== 'AbortError') set('Select to copy')
    }
  }
  return (
    <>
      <button type="button" className="btn soft compact" onClick={run}>
        {status === 'Copied' ? <Check /> : copy ? <Copy /> : <Share2 />}
        {status ? tr(status) : label}
      </button>
      {status === 'Select to copy' && (
        <textarea
          aria-label={tr('Text to share')}
          readOnly
          onFocus={(e) => e.target.select()}
          onCopy={(e) => {
            const el = e.currentTarget
            if (el.selectionStart === 0 && el.selectionEnd === text.length) onSaved?.()
          }}
          value={text}
        />
      )}
    </>
  )
}
export function download(text: string, file: string, mime = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: mime })),
    a = document.createElement('a')
  a.download = file
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Burst({ count = 32 }: { count?: number }) {
  return (
    <div className="burst" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const a = (Math.PI * 2 * i) / count,
          r = 90 + ((i * 71) % 135)
        return (
          <i
            key={i}
            style={
              {
                '--x': Number((Math.cos(a) * r).toFixed(2)) + 'px',
                '--y': Number((Math.sin(a) * r).toFixed(2)) + 'px',
                '--rot': 186 + 53 * i + 'deg',
                animationDelay: (i % 6) * 0.03 + 's',
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
export const px = (n: number) => (n > 0 ? '+' + n : String(n))
export const isReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
function observeMotion(change: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}
export const useReducedMotion = () => useSyncExternalStore(observeMotion, isReduced, () => false)
export const stash = (key: string, value?: string | null) => {
  try {
    if (value === null) localStorage.removeItem('riot:' + key)
    else if (value !== undefined) localStorage.setItem('riot:' + key, value)
    return localStorage.getItem('riot:' + key)
  } catch {
    return null
  }
}
