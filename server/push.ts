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
export async function sendPush(sub: PushSubscription, notice: Notice, group: string, keys: Keys) {
  if (!validPush(sub.endpoint)) return false
  const packet = await buildPushPayload(
    {
      data: {
        title: 'Padel Riot',
        body: notice.title,
        copy: notice.copy?.title ?? null,
        game: notice.game || '',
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
