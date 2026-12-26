import { buildPushPayload, type PushSubscription } from '@block65/webcrypto-web-push'
import { localTime, possibleStarts, shift, type Group, type Notice } from '../shared/model.js'
import { windowFor } from '../shared/standby.js'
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
  'New match',
  'Reserve place open',
  'Result removed',
  'Match cancelled',
  'Line-up changed',
  'The four are locked',
  'You’re playing!',
  'You’re resting this one.',
  'You’re resting this one. Want to be on standby?',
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
// The draw runner can be selected too. An outcome, unlike a status
// update about pressing the button, belongs to everyone who opted in.
export function drawOutcome(n: Notice) {
  return (
    n.title === 'You’re playing!' ||
    n.title === 'You’re resting this one.' ||
    n.title === 'You’re resting this one. Want to be on standby?'
  )
}

// Keep a last-minute change actionable for a match tonight or tomorrow
// morning. Everything else can wait for the same local 08:00 as standby.
export function waitForDaylight(g: Group, notice: Notice) {
  if (notice.title !== 'Reserve place open' && notice.title !== 'Line-up changed') return
  const m = g.games.find((m) => m.id === notice.game)
  if (!m) return
  const timeZone = g.settings.timeZone
  const { day, time } = localTime(notice.at, timeZone)
  if (time >= '08:00' && time < '22:00') return
  const morning = time < '08:00' ? day : shift(day, 1)
  const kickoff = localTime(m.starts, timeZone)
  if (kickoff.day < morning || (kickoff.day === morning && kickoff.time < '12:00')) return
  return possibleStarts({ day: morning, time: '08:00', timeZone })[0]
}

// The inbox includes team news. A lock screen is for the people who
// need to act on it, plus account security and explicit test alerts.
export function needsAlert(g: Group, n: Notice, player: string) {
  if (n.skip === player || (n.audience && !n.audience.includes(player))) return false
  if (n.copy?.body?.key === '{0} booked {1}. Are you in?') return true
  switch (n.title) {
    case 'Booking updated':
    case 'Match cancelled':
    case 'Join request':
    case 'Admin handover':
    case 'A new device joined':
    case 'Availability check':
    case 'Score posted':
    case 'Score challenged':
      return true
    case 'Reserve place open': {
      const match = g.games.find((m) => m.id === n.game)
      return !!match && windowFor(match, n.at, player)?.id === player
    }
    case 'You’re resting this one.':
    case 'You’re resting this one. Want to be on standby?': {
      const match = g.games.find((m) => m.id === n.game)
      return !!match && match.waiting.includes(player) && n.at < match.starts
    }
    case 'You’re playing!':
    case 'Teams are locked':
    case 'Line-up changed': {
      const match = g.games.find((m) => m.id === n.game)
      return !!match && match.slots.includes(player) && n.at < match.starts + match.minutes * 60000
    }
    default:
      return false
  }
}
export function notificationLabel(notice: Notice) {
  if (notice.copy?.body?.key === '{0} booked {1}. Are you in?') return 'New match'
  const title = notice.copy?.title?.key ?? notice.title
  if (notice.chatBy || title === '{0} in match chat') return 'Match chat'
  if (title === '{0} is in' || title === '{0} can’t play') return 'Line-up changed'
  return headings.has(title) ? title : 'Your squad has an update'
}
// Keep the wire vocabulary finite, including if a newer sender meets
// an older service worker. Never use a notice's title or arguments verbatim.
const lockCopy: Record<string, string> = {
  'You’re playing!': 'You’re playing. See who you’re with.',
  'Teams are locked': 'Teams are locked',
  'You’re in!': 'You’re in. Come and meet everyone.',
  'New match': 'There’s a new booking. Are you in?',
  'Your test alert arrived': 'This is the test. It got here.',
  'Your squad has an update': 'Your squad has an update',
  'Booking updated': 'Booking updated',
  'Match cancelled': 'Match cancelled',
  'Join request': 'Join request',
  'Admin handover': 'Admin handover',
  'A new device joined': 'A new device joined',
  'Availability check': 'Availability check',
  'Score posted': 'Score posted',
  'Score challenged': 'Score challenged',
  'Reserve place open': 'Reserve place open',
  'You’re resting this one.': 'You’re resting this one.',
  'You’re resting this one. Want to be on standby?': 'You’re resting this one. Want to be on standby?',
  'Line-up changed': 'Line-up changed',
}
export const lockLines = Object.values(lockCopy)
export function lockLabel(notice: Notice) {
  const id = notificationLabel(notice)
  return Object.hasOwn(lockCopy, id) ? lockCopy[id] : 'Your squad has an update'
}
// Approval can happen hours later. Keep time-sensitive match updates short-lived.
export function alertTTL(notice: Notice) {
  return notice.welcome ? 86400 : 3600
}
export async function sendPush(
  sub: PushSubscription,
  notice: Notice,
  group: string,
  keys: Keys,
  expired?: () => void,
) {
  if (!validPush(sub.endpoint)) return false
  const packet = await buildPushPayload(
    {
      data: {
        title: 'Padel Riot',
        body: lockLabel(notice),
        ...(notice.welcome ? { welcome: true } : {}),
        game: notice.game || '',
        ...(notice.windowId ? { windowId: notice.windowId } : {}),
        id: notice.id,
        group,
      },
      options: { urgency: 'high', ttl: alertTTL(notice) },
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
  if (res.status === 404 || res.status === 410) expired?.()
  return res.ok
}
