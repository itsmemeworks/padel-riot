import { createContext, useContext } from 'react'
import type { Decide } from './Decision'
import type { Voices } from './useVoices'
import type { Action } from '../shared/schema'
import type { Board, Group, ID, Game, RecordOfDraw } from '../shared/model'
import type { Reply } from '../shared/protocol'
export type Run = (body: Record<string, unknown> & { op: string }, before?: number) => Promise<Reply>
export type DemoTool = (
  command: 'reset' | 'decade' | 'switch' | 'cup' | 'round' | 'play' | 'approve' | 'rsvp' | 'replies',
  id?: string,
) => void
export interface ClubProps {
  recovery?: { url: string; reminder?: string; creating?: boolean; restored?: boolean }
  forgetKey?: () => void
  loadSquads?: (signal: AbortSignal) => Promise<import('../shared/protocol').Lobby['groups'] | undefined>
  alreadyJoined?: boolean
  board: Board
  loadAudio?: (stamp: number, signal: AbortSignal) => Promise<string[] | undefined>
  path: string
  run: Run
  demo?: DemoTool
  demoBar?: import('react').ReactNode
  demoIntro?: import('react').ReactNode
  resetUndo?: { restore: () => void; discard: () => void }
  status: 'demo' | 'live' | 'offline'
  lastRead?: number
  networkNote?: string
}
export type Reversal =
  | ({ type: 'reply' } & import('./last-word').PriorReply)
  | { type: 'style'; action: Extract<Action, { type: 'style' }> }
  | { type: 'handover'; player: string }
export type DraftEditor = 'profile' | 'prefs'
export interface AppState extends ClubProps {
  shelf: ReturnType<typeof import('./Inbox').useOpened>
  champion?: NonNullable<ReturnType<typeof import('../shared/finish').homeChampion>> & {
    dismiss: () => void
  }
  decide: Decide
  offerUndo: (step: Reversal) => void
  invite?: import('../shared/protocol').KeyResult
  holdInvite: (invite?: import('../shared/protocol').KeyResult) => void
  arriving: boolean
  me: ID
  g: Group
  admin: boolean
  now: number
  games: Game[]
  base: string
  go: (path?: string, options?: { fresh?: boolean }) => void
  back: () => void
  busy: boolean
  move: (action: Action, success?: string) => Promise<Reply | undefined>
  send: (
    body: Parameters<Run>[0],
    success?: string | (() => boolean),
    before?: number,
    handled?: (error: unknown) => boolean,
  ) => Promise<Reply | undefined>
  toast: (msg: string, bad?: boolean) => void
  editDraft: (editor: DraftEditor) => (message: string) => boolean
  watched: (r: RecordOfDraw) => void
  replay: (r: RecordOfDraw) => void
  dark: boolean
  quiet: boolean
  sound: boolean
  voices: Voices
  pref: (key: 'dark' | 'quiet' | 'sound', v: boolean) => void
}
export const Session = createContext<AppState | null>(null)
export const useClub = () => useContext(Session)!
