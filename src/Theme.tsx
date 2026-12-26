import { paint } from './design'
import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore, useEffect } from 'react'
import { stash } from './ui'
import { tr } from './language'

let fallback: string | null = null
const systemLight = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null
function read() {
  const choice = fallback ?? stash('dark')
  if (choice === '0' || choice === '1') return choice === '1'
  return !systemLight?.matches
}
const change = 'riot:appearance'
export const watch = (update: () => void) => {
  const storage = (event: StorageEvent) => {
    if (event.key === 'riot:dark' || event.key === null) {
      fallback = null
      update()
    }
  }
  systemLight?.addEventListener('change', update)
  window.addEventListener(change, update)
  window.addEventListener('storage', storage)
  return () => {
    systemLight?.removeEventListener('change', update)
    window.removeEventListener(change, update)
    window.removeEventListener('storage', storage)
  }
}
export function followsDevice() {
  const held = fallback ?? stash('dark')
  return held !== '0' && held !== '1'
}
export function changeTheme(dark: boolean | null) {
  const value = dark === null ? null : dark ? '1' : '0'
  fallback = stash('dark', value) === value ? null : value
  window.dispatchEvent(new Event(change))
}
export function useDark() {
  return useSyncExternalStore(watch, read, () => true)
}
// A full-screen scene can sit inside the app's existing theme. Do not
// reset its parent on the way out.
let mounted = 0,
  initial: string | null | undefined
export function useTheme() {
  const dark = useDark()
  useEffect(() => {
    const el = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (mounted++ === 0) initial = el?.content
    const root = document.documentElement
    root.dataset.theme = dark ? 'night' : 'day'
    if (el) el.content = dark ? paint.night : paint.chalk
    return () => {
      if (--mounted > 0) return
      delete root.dataset.theme
      if (el && initial != null) el.content = initial
    }
  }, [dark])
  return dark
}
export function ThemeSwitch() {
  const dark = useSyncExternalStore(watch, read, () => true)
  const Icon = dark ? Sun : Moon
  const text = dark ? tr('Light mode') : tr('Dark mode')
  return (
    <button
      type="button"
      className="icon-btn theme-switch"
      aria-label={text}
      title={text}
      onClick={() => changeTheme(!dark)}
    >
      <Icon aria-hidden="true" />
    </button>
  )
}
