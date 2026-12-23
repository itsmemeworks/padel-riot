import { paint } from './design'
import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore, useEffect } from 'react'
import { stash } from './ui'
import { tr } from './language'

let fallback: string | null = null
const read = () => (fallback ?? stash('dark')) !== '0'
const change = 'riot:appearance'
const watch = (update: () => void) => {
  const storage = (event: StorageEvent) => {
    if (event.key === 'riot:dark' || event.key === null) {
      fallback = null
      update()
    }
  }
  window.addEventListener(change, update)
  window.addEventListener('storage', storage)
  return () => {
    window.removeEventListener(change, update)
    window.removeEventListener('storage', storage)
  }
}
export function changeTheme(dark: boolean) {
  const value = dark ? '1' : '0'
  fallback = stash('dark', value) === value ? null : value
  window.dispatchEvent(new Event(change))
}
export function useTheme() {
  const dark = useSyncExternalStore(watch, read, () => true)
  useEffect(() => {
    const el = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const before = el?.content
    if (el) el.content = dark ? paint.night : paint.chalk
    return () => {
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
