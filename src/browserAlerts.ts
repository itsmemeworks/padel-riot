import { standalone } from './edition'
import { language, tr } from './language'
export function alertSupport() {
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const mobile = apple || /Android|Mobile/.test(navigator.userAgent)
  const installed =
    matchMedia('(display-mode: standalone)').matches ||
    !!(navigator as Navigator & { standalone?: boolean }).standalone
  const capable = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
  return { apple, mobile, installed, capable }
}
export async function browserSubscription(vapid: string) {
  if (standalone) throw Error()
  await navigator.serviceWorker.register('/alerts.js')
  const sw = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, r) => setTimeout(() => r(Error(tr('Notification setup timed out.'))), 9000)),
  ])
  const sub =
    (await sw.pushManager.getSubscription()) ||
    (await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapid }))
  // A waiting friend can opt in before their first visit to the squad.
  sw.active?.postMessage({ action: 'riot-language', lang: language(), offline: true })
  return sub
}

// Re-read the settings when the OS returns focus to the browser.
export function systemName() {
  const agent = navigator.userAgent
  if (alertSupport().apple) return /iPad|Macintosh/.test(agent) ? 'iPadOS' : 'iOS'
  if (/Android/i.test(agent)) return 'Android'
  if (/Windows/.test(agent)) return 'Windows'
  if (/Mac/.test(agent)) return 'macOS'
  if (/CrOS/.test(agent)) return 'ChromeOS'
  if (/Linux/.test(agent)) return 'Linux'
  return ''
}

export async function renewLink(vapid: string, exclusive: boolean) {
  if (standalone) throw Error()
  if (exclusive) {
    const reg = await navigator.serviceWorker.getRegistration('/')
    const old = await reg?.pushManager.getSubscription()
    if (old) await old.unsubscribe()
  }
  return browserSubscription(vapid)
}
