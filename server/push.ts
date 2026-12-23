import { buildPushPayload, type PushSubscription } from '@block65/webcrypto-web-push'
import type { Notice } from '../shared/model.js'
export type Keys = { publicKey: string; privateKey: string; subject: string }
export function validPush(value: string) {
  try {
    const u = new URL(value)
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      u.pathname.length > 8 &&
      ([
        'fcm.googleapis.com',
        'updates.push.services.mozilla.com',
        'push.services.mozilla.com',
        'web.push.apple.com',
      ].includes(u.hostname) ||
        u.hostname.endsWith('.push.apple.com') ||
        u.hostname.endsWith('.notify.windows.com'))
    )
  } catch {
    return false
  }
}
// Never forward a canonical title or translation parameters to a lock
// screen. These may contain private nicknames, court times or scorelines.
const headings = new Set([
  'Roster changed',
  'Season closed',
  'History added',
  'Availability check',
  'Booking updated',
  'Result removed',
  'Match cancelled',
  'Line-up changed',
  'The four are locked',
  'Teams are locked',
  'Your call',
  'Score posted',
  'Score challenged',
  'Score confirmed',
  'Join request',
  'You’re in!',
  'A new device joined',
  'Admin handover',
  'New organiser',
  'Your test alert arrived',
])
export function notificationLabel(notice: Notice) {
  const title = notice.copy?.title?.key ?? notice.title
  if (notice.chatBy || title === '{0} in match chat') return 'Match chat'
  if (title === '{0} is in' || title === '{0} can’t play') return 'Line-up changed'
  return headings.has(title) ? title : 'Your squad has an update'
}
export async function sendPush(sub: PushSubscription, notice: Notice, group: string, keys: Keys) {
  if (!validPush(sub.endpoint)) return false
  const packet = await buildPushPayload(
    {
      data: {
        title: 'Padel Riot',
        body: notificationLabel(notice),
        ...(notice.welcome ? { welcome: true } : {}),
        game: notice.game || '',
        ...(notice.windowId ? { windowId: notice.windowId } : {}),
        id: notice.id,
        group,
      },
      options: { urgency: 'high', ttl: 3600 },
    },
    sub,
    keys,
  )
  const res = await fetch(sub.endpoint, {
    ...packet,
    redirect: 'manual',
    signal: AbortSignal.timeout(4500),
  })
  await res.body?.cancel().catch(() => {})
  return res.ok
}
