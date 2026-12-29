import { privateLink, plainText } from './private-link.js'
import { type Group, type ID, type Concern, player, uid, requireOK } from './model.js'

// Keep private credentials out of group chat. Banter is welcome, direct
// threats and encouragement of self-harm are not. Reports still matter.
export function safePost(text: string) {
  const s = plainText(text).toLowerCase()
  return (
    !privateLink(text) &&
    !/\b(kill yourself|i(?:'|’)?ll kill you|go kill yourself|te voy a matar|ti ammazzo|je vais te tuer|vou matar-te|ich bringe dich um|ik vermoord je|jag ska döda dig|jeg slår dig ihjel|tapan sinut)\b/u.test(
      s,
    )
  )
}

export const activeConcerns = (g: Group, now: number) =>
  g.concerns?.filter((c) => now - c.at < 30 * 86400000) ?? []

export function flag(
  g: Group,
  by: ID,
  who: ID,
  at: number,
  kind: Concern['kind'],
  game?: ID,
  post?: ID,
) {
  const target = player(g, who)
  requireOK(
    target && who !== by && who !== g.owner && by !== g.owner,
    'Contact your host to report the organiser.',
  )
  if (kind === 'photo')
    requireOK(target.photo && g.settings.photos, 'This photo is no longer available.')
  const prior = activeConcerns(g, at)
  if (prior.some((c) => c.player === who && c.kind === kind && c.post === post && c.from === by))
    return false
  requireOK(
    prior.filter((c) => c.from === by).length < 8 && prior.length < 96,
    'Your organiser has open reports to review.',
  )
  const id = uid()
  g.concerns = [...prior, { from: by, id, player: who, at, kind, game, post }]
  return id
}

export function blocked(g: Group, a: ID, b: ID) {
  return !!(player(g, a)?.blocked?.includes(b) || player(g, b)?.blocked?.includes(a))
}

export function privateView(g: Group, me: ID, now: number) {
  const quiet = new Set(g.players.filter((p) => p.id !== me && blocked(g, p.id, me)).map((p) => p.id))
  if (me !== g.owner) delete g.concerns
  else if (g.concerns) g.concerns = activeConcerns(g, now)
  for (const p of g.players) {
    if (p.id !== me) {
      delete p.blocked
      delete p.muteChat
      delete p.caughtUpTo
      delete p.confirmCourtName
      if (me !== g.owner) delete p.limited
    }
    if (quiet.has(p.id)) {
      delete p.photo
      delete p.alias
      delete p.phrases
      delete p.avatar
    }
  }
  for (const m of g.games) {
    for (const id of quiet) {
      delete m.reactions[id]
      if (m.seen) delete m.seen[id]
    }
    if (m.messages && quiet.size) {
      m.messages = m.messages.filter((p) => !quiet.has(p.by))
      const visible = new Set(m.messages.map((p) => p.id))
      for (const post of m.messages) {
        if (post.replyTo && !visible.has(post.replyTo)) post.replyTo = ''
        if (post.reactions) for (const id of quiet) delete post.reactions[id]
      }
    }
  }
  g.notices = g.notices.filter((n) => !n.chatBy || !quiet.has(n.chatBy))
  // Delivery and read lists must not reveal a player's block choices.
  for (const n of g.notices)
    if (n.chatBy) {
      delete n.audience
      n.read = n.read.filter((id) => id === me)
    }
}
