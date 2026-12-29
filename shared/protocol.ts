import type { Style } from './identity.js'
import type { Board, Booking, ID } from './model.js'
export type InstallStatus =
  | 'ready'
  | 'claimed'
  | 'missing'
  | 'database'
  | 'wrong-database'
  | 'unavailable'
export type Lobby = {
  installation?: InstallStatus
  canReport?: boolean
  operator: boolean
  groups: { id: ID; name: string; pending: boolean }[]
}
export type KeyResult = {
  kind: 'invite' | 'link' | 'recovery'
  value: string
  until?: number
  reminder?: ID
}
export type StoragePreview = { revision: number; cutoff: number; count: number; bytes: number }
export type InvitePreview = {
  /** Prospective initial. No slot is reserved until approval. */
  colour?: number
  /** Resolved 24-bit value for a native initial. */
  avatarRGB?: number
  palette?: Style['palette']
  full?: true
  photos?: string[]
  squad: string
  organiser: string
  players: number
  /** Sunday is 0. No date, time, booking or player details. */
  nextDay?: number
}
export type Reply = {
  settingsRevision?: number
  invitation?: InvitePreview
  recoveryPreview?: { player: string; squad: string }
  update?: import('./release.js').Update
  storage?: StoragePreview
  board?: Board
  preview?: Partial<Booking>
  highlights?: import('./booking-text.js').BookingHighlight[]
  otherDay?: string
  checkBooking?: boolean
  editingKit?: import('./identity.js').SquadKit
  audio?: string[]
  sync?: {
    after: number
    cursor?: { rev: number; game: string }
    photos: boolean
    style?: boolean
    resetChat: boolean
    count: number
  }
  waiting?: {
    palette?: Style['palette']
    /** Next available profile colour. Admission order can change this preview. */
    colour?: number
    avatarRGB?: number
    code: string
    name: string
    courtName?: string
    until: number
    squad?: string
    organiser?: string
    photos?: boolean
    hasPhoto?: boolean
    alias?: string
    alert?: boolean
    vapid?: string
    nativeAlerts?: boolean
  }
  lobby?: Lobby
  verified?: boolean
  error?: string
  errorCode?: string
  courtSuggestions?: string[]
  game?: ID
  windowId?: ID
  importBatch?: ID
  drawId?: string
  token?: KeyResult
  reconnect?: { value: string; until: number }
  unchanged?: boolean
  signedOut?: boolean
  sent?: boolean
}
export type DeepLink = { kind: 'join' | 'device' | 'recover'; group: ID; token: string }
export function parseSecret(input: string): DeepLink | undefined {
  const found = input.match(/#(join|device|recover)\/([a-f0-9-]{36})\/([\w-]{43})(?![\w-])/)
  return found ? { kind: found[1] as DeepLink['kind'], group: found[2], token: found[3] } : undefined
}

// An automatic link preview never presents the joining credential. This
// value cannot be used to submit a request, recover access or link a device.
export const previewTag = 'padel-riot/invite-preview/v1/'
export const recoveryTag = 'padel-riot/recovery-preview/v1/'
export const invitationProof = (token: string) => previewProof(previewTag, token)
export const recoveryProof = (token: string) => previewProof(recoveryTag, token)
async function previewProof(tag: string, token: string) {
  const digest = async (text: string) =>
    btoa(
      String.fromCharCode(
        ...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
      ),
    )
  return digest(tag + (await digest(token)))
}
