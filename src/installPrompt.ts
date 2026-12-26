// Chromium can offer installation before the squad bundle has loaded.
// Keep only the live event. A prompt is usable once and only from a tap.
type InstallEvent = Event & { prompt: () => Promise<unknown> }
let offer: InstallEvent | undefined
let added = false
export const alreadyAdded = () => added
export const canInstall = () => !!offer
const subscribers = new Set<() => void>()
const update = () => subscribers.forEach((fn) => fn())
export function watchInstall(fn: () => void) {
  subscribers.add(fn)
  const mode = matchMedia('(display-mode: standalone)')
  mode.addEventListener('change', fn)
  return () => {
    mode.removeEventListener('change', fn)
    subscribers.delete(fn)
  }
}
export async function requestInstall() {
  const e = offer
  if (!e) return
  offer = undefined
  update()
  try {
    await e.prompt()
  } catch {
    // A declined or unavailable prompt leaves the manual steps visible.
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    if (
      added ||
      !/Android|Chrome\/|Edg\//.test(navigator.userAgent) ||
      !('prompt' in e) ||
      typeof e.prompt !== 'function'
    )
      return
    e.preventDefault()
    offer = e as InstallEvent
    update()
  })
  window.addEventListener('appinstalled', () => {
    added = true
    offer = undefined
    update()
  })
}
