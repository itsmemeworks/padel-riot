// Chromium can offer installation before the squad bundle has loaded.
// Keep only the live event. A prompt is usable once and only from a tap.
type InstallEvent = Event & { prompt: () => Promise<unknown> }
let offer: InstallEvent | undefined
let added = false
export const alreadyAdded = () => added
export function requestInstall() {
  const e = offer
  offer = undefined
  return e?.prompt()
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    if (!/Android/.test(navigator.userAgent) || !('prompt' in e) || typeof e.prompt !== 'function')
      return
    e.preventDefault()
    offer = e as InstallEvent
  })
  window.addEventListener('appinstalled', () => {
    added = true
    offer = undefined
  })
}
