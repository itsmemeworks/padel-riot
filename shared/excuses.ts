import {
  confirmed,
  counts,
  player,
  type Board,
  type ChatPost,
  type Game,
  type Group,
  type ID,
} from './model.js'
import { side } from './rotation.js'
import { blocked, safePost } from './safety.js'

export function lostMatch(m: Game, who: ID, now: number) {
  if (!m.slots.includes(who) || !m.score || !confirmed(m, now)) return false
  const { winner } = counts(m.score)
  return winner >= 0 && side(m, who) !== winner
}

export function shortExcuse(text: string) {
  const line = text.trim()
  return !!line && line.length <= 48 && !/[\r\n]/u.test(line) && line.split(/\s+/u).length <= 6
}

// Read the original post. Removing it, trimming the chat or blocking the
// author also removes the line from future recaps. No second copy is saved.
export function visibleExcuse(g: Group, me: ID, m: Game, post: ChatPost, now: number) {
  const author = player(g, post.by)
  if (
    !g.settings.chat ||
    !post.excuse ||
    !author ||
    author.retired ||
    blocked(g, me, post.by) ||
    !lostMatch(m, post.by, now) ||
    !shortExcuse(post.text) ||
    !safePost(post.text)
  )
    return
  const reactions = Object.keys(post.reactions ?? {}).filter(
    (id) => id !== post.by && !blocked(g, me, id),
  ).length
  return { game: m.id, by: post.by, at: post.at, text: post.text, reactions }
}

function ranked(board: Board, games: Game[]) {
  const { group: g, me, now } = board
  if (!g.settings.chat) return []
  const allowed = new Set(games.map((m) => m.id))
  const lines =
    board.excuses ??
    games.flatMap((m) => {
      const post = m.messages?.find((p) => p.excuse)
      const line = post && visibleExcuse(g, me, m, post, now)
      return line ? [line] : []
    })
  return lines
    .filter((x) => allowed.has(x.game))
    .sort((a, b) => b.reactions - a.reactions || b.at - a.at || a.game.localeCompare(b.game))
}

export function bestExcuses(board: Board, games: Game[]) {
  return ranked(board, games).slice(0, 3)
}

// Wrapped can change month, year or audience without a new native request.
// Only send the podium for each period, outside the saved score book.
export function recapExcuses(board: Board, games: Game[]) {
  const lines = ranked(board, games)
  if (!lines.length) return
  const index = new Map(games.map((m) => [m.id, m]))
  const recap: Record<string, typeof lines> = {}
  for (const line of lines) {
    const m = index.get(line.game)!
    for (const key of [m.day.slice(0, 4), m.day.slice(0, 7)]) {
      for (const scope of m.slots.includes(board.me) ? [key, key + '-me'] : [key]) {
        const group = (recap[scope] ??= [])
        if (group.length < 3) group.push(line)
      }
    }
  }
  return recap
}
