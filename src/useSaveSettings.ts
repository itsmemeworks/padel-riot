import { useRef } from 'react'
import type { Preferences } from './display.js'
import { useClub } from './context'

// The form is a draft. Live updates may advance the board while someone
// is typing, but only their own successful save advances this draft.
export function useSaveSettings() {
  const { board, send } = useClub()
  const revision = useRef(board.revision)
  return async (name: string, settings: Preferences, success?: string) => {
    const result = await send(
      { op: 'action', revision: revision.current, action: { type: 'prefs', name, settings } },
      success,
    )
    if (result?.settingsRevision) revision.current = result.settingsRevision
    return !!result
  }
}
