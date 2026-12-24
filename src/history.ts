import { nextChange } from '../shared/clock.js'
import { tr } from './language'
import { confirmed, player, resultTime, type Board, type Game } from '../shared/model.js'
import type { Reply } from '../shared/protocol.js'
import { Problem, request } from './api.js'

// A live snapshot exists only in memory, scoped to one squad and viewer.
// Keep every result for stats but retain at most one open thread.
export async function readClub(
  group: string,
  previous: Board | undefined,
  focus: string | undefined,
  wait = false,
  signal?: AbortSignal,
  serverNow = Date.now(),
  get: (query: string) => Promise<Reply> = (q) => request(undefined, q, signal),
  progress?: (loaded: number, total: number) => void,
  visits?: string,
): Promise<Reply> {
  const after = previous?.revision ?? 0
  const args = new URLSearchParams({ group, sync: '2', after: String(after) })
  if (focus) args.set('focus', focus)
  if (visits) args.set('visits', visits)
  if (wait && after) {
    args.set('wait', '1')
    args.set('rev', String(after))
    const wake = previous && nextChange(previous.group, previous.now)
    if (wake) args.set('wake', String(wake))
  }
  // Include fixtures crossing kick-off during this request. The server
  // redacts other players' predictions right up to the actual start.
  const until = serverNow + (wait ? 23_000 : 0)
  for (const m of previous?.group.games ?? [])
    if (m.picked && m.starts <= until) args.append('reveal', m.id)
  const updates = new Map<string, Game>()
  const pending = new Set<string>()
  let viewer = previous?.me
  for (;;) {
    if (signal?.aborted) throw new Problem(tr('Stopped loading.'), 'cancelled')
    const reply = await get('?' + args.toString())
    const { board, sync } = reply
    if (!board || !sync) return reply
    if (board.group.id !== group || (viewer && viewer !== board.me))
      throw new Problem(tr('Your active profile changed. Reopen the squad.'), 'access')
    viewer = board.me
    // A match can come back on a later page after another device has
    // already opened it. The latest page owns its presentation flag too.
    for (const m of board.group.games) {
      updates.set(m.id, m)
      pending.delete(m.id)
    }
    for (const id of board.group.pendingResults ?? []) pending.add(id)
    if (sync.cursor) {
      const cursor = sync.cursor.rev + ':' + sync.cursor.game
      if (cursor === args.get('cursor'))
        throw new Problem(tr('Could not finish loading the match history.'))
      args.set('cursor', cursor)
      args.delete('wait')
      progress?.(updates.size, sync.count)
      continue
    }
    if (previous && sync.after === previous.revision) {
      if (!sync.style && previous.group.styleAt === board.group.styleAt)
        board.group.style = previous.group.style
      if (!sync.photos) {
        const media = new Map(previous.group.players.map((p) => [p.id, p.photo]))
        for (const p of board.group.players) p.photo = media.get(p.id)
      }
      for (const id of previous.group.pendingResults ?? []) if (!updates.has(id)) pending.add(id)
      for (const m of previous.group.games) {
        if (updates.has(m.id)) continue
        if (m.id !== previous.detail && !sync.resetChat) updates.set(m.id, m)
        else {
          const { messages: _messages, seen: _seen, ...copy } = m
          updates.set(m.id, { ...copy, records: [], messageCount: sync.resetChat ? 0 : m.messageCount })
        }
      }
    }
    const through = player(board.group, board.me)?.caughtUpTo
    if (through !== undefined)
      for (const id of pending) {
        const m = updates.get(id)
        if (m && confirmed(m, board.now) && resultTime(m) <= through) pending.delete(id)
      }
    if (pending.size) board.group.pendingResults = Array.from(pending)
    else delete board.group.pendingResults
    if (updates.size !== sync.count)
      throw new Problem(tr('Could not verify all the results. Retrying the history.'), 'history')
    board.group.games = [...updates.values()].sort(
      (a, b) => b.starts - a.starts || a.id.localeCompare(b.id),
    )
    return reply
  }
}
