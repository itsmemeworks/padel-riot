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
const watch = (update: () => void) => {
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
export function changeTheme(dark: boolean) {
  const value = dark ? '1' : '0'
  fallback = stash('dark', value) === value ? null : value
  window.dispatchEvent(new Event(change))
}
export function useDark() {
  return useSyncExternalStore(watch, read, () => true)
}
export function useTheme() {
  const dark = useDark()
  useEffect(() => {
    const el = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const before = el?.content
    const root = document.documentElement
    root.dataset.theme = dark ? 'night' : 'day'
    if (el) el.content = dark ? paint.night : paint.chalk
    return () => {
      delete root.dataset.theme
      if (el && before !== undefined) el.content = before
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
