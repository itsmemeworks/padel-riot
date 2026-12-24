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
