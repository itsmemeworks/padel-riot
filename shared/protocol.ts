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
export type KeyResult = { kind: 'invite' | 'link' | 'recovery'; value: string; until?: number }
export type StoragePreview = { revision: number; cutoff: number; count: number; bytes: number }
export type Reply = {
  update?: import('./release.js').Update
  storage?: StoragePreview
  board?: Board
  preview?: Partial<Booking>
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
  waiting?: { code: string; name: string; until: number }
  lobby?: Lobby
  verified?: boolean
  error?: string
  errorCode?: string
  game?: ID
  windowId?: ID
  importBatch?: ID
  drawId?: string
  token?: KeyResult
  unchanged?: boolean
  signedOut?: boolean
  sent?: boolean
}
export type DeepLink = { kind: 'join' | 'device' | 'recover'; group: ID; token: string }
export function parseSecret(input: string): DeepLink | undefined {
  const found = input.match(/#(join|device|recover)\/([a-f0-9-]{36})\/([\w-]{43})(?![\w-])/)
  return found ? { kind: found[1] as DeepLink['kind'], group: found[2], token: found[3] } : undefined
}
