import type { Lobby } from '../shared/protocol'

export const messages = 'riot.chat.draft/'
export const scores = 'riot.score.v1/'
export const chalk = 'riot:chalk:'

export function endEdits(group: string, member?: string) {
  const suffix = group + '/' + (member ? member + '/' : '')
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(messages + suffix) || key.startsWith(scores + suffix))
        localStorage.removeItem(key)
    }
  } catch {
    /* Storage is optional. */
  }
}

// Reconcile only the drafts we saw when the picker requested memberships.
// Another tab may be writing or joining while the request is in flight.
export function checkEdits() {
  const saved: { key: string; group: string; value: string }[] = []
  try {
    for (const key of Object.keys(localStorage)) {
      const prefix = [messages, scores, chalk].find((p) => key.startsWith(p))
      if (!prefix) continue
      const [group, member] = key.slice(prefix.length).split(prefix === chalk ? ':' : '/')
      if (!group || !member) continue
      const value = localStorage.getItem(key)
      if (value !== null) saved.push({ key, group, value })
    }
  } catch {
    /* Storage is optional. */
  }
  return ({ installation, groups }: Lobby) => {
    // A setup error or the server's session limit can leave us without a complete list.
    if (installation !== undefined && installation !== 'claimed') return
    if (
      !Array.isArray(groups) ||
      groups.length >= 16 ||
      groups.some((g) => !g || typeof g.id !== 'string' || !g.id || typeof g.pending !== 'boolean') ||
      groups.some((g) => typeof g.name !== 'string') ||
      new Set(groups.map((g) => g.id)).size !== groups.length
    )
      return
    const keep = new Set(groups.filter((g) => !g.pending).map((g) => g.id))
    try {
      for (const { key, group, value } of saved) {
        if (!keep.has(group) && localStorage.getItem(key) === value) localStorage.removeItem(key)
      }
    } catch {
      /* Storage can become unavailable after the list opens. */
    }
    return keep
  }
}
