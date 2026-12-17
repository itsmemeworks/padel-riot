import {
  type Group,
  type Game,
  type ID,
  type Booking,
  type RecordOfDraw,
  active,
  ids,
  names,
  requireOK,
  uid,
  booking,
  kickoff,
  playtomicKey,
  pretty,
  hasFour,
  confirmed,
  scoreError,
  scoreLine,
  player,
} from './model.js'
import { type Turn, currentCup, lock, assign, respond, audit, unique } from './rotation.js'
import type { Action } from './schema.js'
export function notify(g: Group, title: string, body: string, at: number, m?: Game, audience?: ID[]) {
  g.notices.unshift({ id: uid(), title, body, at, game: m?.id, read: [], audience })
  g.notices.length = Math.min(g.notices.length, 90)
}
function duplicate(g: Group, b: Booking, exclude = '') {
  const ref = playtomicKey(b.link)
  return g.games.some(
    (m) =>
      !m.cancelled &&
      m.id !== exclude &&
      ((m.day === b.day && m.time === b.time) || !!(ref && ref === playtomicKey(m.link))),
  )
}
export function freeName(g: Group, n: string, except = '') {
  return !g.players.some(
    (p) =>
      p.id !== except &&
      !p.retired &&
      p.name.normalize('NFKC').toLowerCase() === n.normalize('NFKC').toLowerCase(),
  )
}
export const isEmoji = (v: string) =>
  !v ||
  (/(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3)/u.test(v) &&
    Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(v)).length === 1)
export const round = (m: Game) => m.review?.change?.at ?? m.review?.at ?? 0
export function change(
  g: Group,
  me: ID,
  a: Action,
  at = Date.now(),
  turns?: Turn[],
): { game?: string; draw?: RecordOfDraw; importBatch?: string } {
  const admin = me === g.owner,
    person = player(g, me)
  requireOK(person && !person.retired, 'Rejoin the squad to continue.')
  const organiser = () => requireOK(admin, 'Only the organiser can do that.')
  const who = person.name
  switch (a.type) {
    case 'prefs':
      organiser()
      requireOK(a.settings.capacity >= active(g).length, 'You already have more players than that.')
      if (!a.settings.photos) for (const p of g.players) delete p.photo
      if (!a.settings.chat)
        for (const m of g.games) {
          delete m.messages
          delete m.seen
        }
      g.name = a.name
      g.settings = a.settings
      return {}
    case 'profile':
      requireOK(freeName(g, a.name, me), 'Someone already uses that nickname.')
      person.name = a.name
      person.alias = a.alias
      if (a.photo !== undefined) {
        requireOK(!a.photo || g.settings.photos, 'The organiser has turned off profile uploads.')
        person.photo = a.photo || undefined
      }
      return {}
    case 'order':
      organiser()
      requireOK(
        unique(a.order) &&
          a.order.length === active(g).length &&
          ids(g).every((id) => a.order.includes(id)),
        'Include each current player once.',
      )
      g.order = a.order
      return {}
    case 'retire': {
      organiser()
      const p = player(g, a.player)
      requireOK(p && !p.retired && p.id !== me, 'Choose another active member.')
      requireOK(
        !currentCup(g, at)?.roster.includes(p.id),
        'Finish or close the active Cup before changing its roster.',
      )
      requireOK(
        !g.games.some((m) => m.score && !confirmed(m, at) && m.slots.includes(p.id)),
        'Resolve outstanding scores first.',
      )
      for (const m of g.games.filter((m) => !m.score && !m.cancelled && m.answers[p.id])) {
        const d = respond(g, m, p.id, at, false)
        if (d) d.actor = me
      }
      p.retired = true
      delete p.photo
      delete p.alias
      g.order = g.order.filter((i) => i !== p.id)
      notify(g, 'Roster changed', p.name + ' has left. Their past results stay on record.', at)
      return {}
    }
    case 'cup': {
      organiser()
      requireOK(active(g).length >= 4, 'You need at least four members to start a Cup.')
      requireOK(!currentCup(g, at), 'Finish the current Cup before starting another.')
      g.cups.unshift({ id: uid(), title: a.title, format: a.format, roster: ids(g), at })
      notify(g, a.title + ' is on!', who + ' started a new season. The next eligible draw counts.', at)
      return {}
    }
    case 'closeCup': {
      organiser()
      const c = currentCup(g, at)
      requireOK(c && c.id === a.cup, 'That Cup has already finished.')
      c.closed = at
      c.endedEarly = true
      for (const m of g.games) if (m.cup === c.id && !m.score) delete m.cup
      notify(
        g,
        'Season closed',
        c.title + ' ended early. Your matches still count towards squad stats.',
        at,
      )
      return {}
    }
    case 'book': {
      const m = booking(uid(), a.booking, me)
      requireOK(m.starts > at, 'Use Add past result for a match that already started.')
      requireOK(!duplicate(g, a.booking), 'This booking is already in the calendar.')
      g.games.unshift(m)
      notify(g, pretty(m.day) + ' · ' + m.time, who + ' booked ' + m.venue + '. Are you in?', at, m)
      return { game: m.id }
    }
    case 'history': {
      requireOK(admin || g.settings.history, 'Past results are restricted to the organiser.')
      const importBatch = uid()
      for (const row of a.rows) {
        const m = booking(uid(), row.booking, me)
        const error = scoreError(row.score)
        requireOK(!error, error)
        requireOK(m.starts <= at, 'A past result must have started.')
        requireOK(
          unique(row.slots) && row.slots.length === 4 && row.slots.every((i) => ids(g).includes(i)),
          'Select four different players.',
        )
        requireOK(
          !duplicate(g, m),
          'Duplicate booking on ' + pretty(m.day) + ' at ' + m.time + '. No results added.',
        )
        m.slots = row.slots
        m.paired = true
        m.score = row.score
        m.imported = true
        m.importBatch = importBatch
        m.answers = Object.fromEntries(row.slots.map((i) => [i, true]))
        g.games.push(m)
        audit(g, m, 'import', me, at)
      }
      notify(
        g,
        'History added',
        who + ' added ' + a.rows.length + ' past ' + (a.rows.length === 1 ? 'match' : 'matches') + '.',
        at,
      )
      return { importBatch }
    }
    case 'read':
      for (const n of g.notices)
        if ((!n.audience || n.audience.includes(me)) && !n.read.includes(me)) n.read.push(me)
      return {}
  }
  const m = g.games.find((x) => x.id === a.game)
  requireOK(m && !m.cancelled, 'This match is no longer available.')
  const info = pretty(m.day) + ' · ' + m.time
  const open = () => requireOK(!m.score, 'This match already has a score.')
  const playing = () =>
    requireOK(hasFour(m) && m.slots.includes(me), 'Only one of the four players can do that.')
  let draw: RecordOfDraw | undefined
  switch (a.type) {
    case 'edit': {
      open()
      requireOK(admin || me === m.by, 'Only the organiser or booker can edit this match.')
      const starts = kickoff(a.booking)
      requireOK(starts > at && m.starts > at, 'Choose a future time.')
      requireOK(!duplicate(g, a.booking, m.id), 'This booking is already in the calendar.')
      if (m.starts !== starts) {
        requireOK(
          !m.slots.length,
          'A locked match cannot be rescheduled. Cancel it if the booking changed.',
        )
        m.answers = {}
      }
      Object.assign(m, a.booking, { starts })
      notify(g, 'Booking updated', pretty(m.day) + ' · ' + m.time + ' at ' + m.venue, at, m)
      break
    }
    case 'remove':
      requireOK(
        admin || (m.by === me && !m.slots.length && !m.score),
        'Only the organiser can remove a locked match.',
      )
      requireOK(!m.cup, 'A Cup fixture cannot be removed once it is reserved. Close the season first.')
      m.cancelled = true
      notify(g, m.score ? 'Result removed' : 'Match cancelled', who + ' removed ' + info + '.', at)
      break
    case 'answer':
      open()
      requireOK(
        at < m.starts || (!m.paired && at < m.starts + m.minutes * 60000),
        'This match has already started.',
      )
      draw = respond(g, m, me, at, a.yes)
      notify(
        g,
        draw ? 'Line-up changed' : who + (a.yes ? ' is in' : ' can’t play'),
        draw
          ? (hasFour(m) ? names(g, m.slots, ', ') : 'Waiting for a replacement.') +
              ' New predictions needed.'
          : info,
        at,
        m,
      )
      break
    case 'lock':
      open()
      requireOK(
        admin || m.by === me || m.answers[me] === true,
        'Reply first or ask the organiser to lock the four.',
      )
      draw = lock(g, m, me, at, a.mode, a.friendly, turns)
      notify(
        g,
        'The four are locked',
        a.mode === 'lottery' ? 'Watch the line-up reveal.' : names(g, m.slots, ', ') + ' are on court.',
        at,
        m,
      )
      break
    case 'pair':
      open()
      requireOK(
        admin || m.slots.includes(me) || m.by === me,
        'Ask a player or the organiser to set the pairs.',
      )
      draw = assign(g, m, me, at, a.partner)
      notify(
        g,
        'Teams are locked',
        a.partner
          ? names(g, m.slots.slice(0, 2)) + ' vs ' + names(g, m.slots.slice(2))
          : 'Watch the team draw for ' + info + '.',
        at,
        m,
      )
      if (m.waiting.length && m.starts > at)
        notify(
          g,
          'Your call',
          'On the bench? Predict the score before ' + m.time + '.',
          at,
          m,
          m.waiting,
        )
      break
    case 'predict': {
      open()
      requireOK(
        hasFour(m) && m.paired && m.starts > at,
        'Predictions are open after the draw and before the start.',
      )
      const [x, y] = a.sets
      requireOK(x + y >= 1 && x + y <= 3, 'Predict one to three sets.')
      m.predictions[me] = { sets: a.sets, winner: x === y ? 2 : x > y ? 0 : 1 }
      break
    }
    case 'score': {
      open()
      playing()
      requireOK(
        m.paired && m.starts <= at,
        'Lock the teams and wait for the start before submitting a score.',
      )
      const error = scoreError(a.score)
      requireOK(!error, error)
      m.score = a.score
      m.review = { by: me, at, approved: [me] }
      notify(
        g,
        'Score posted',
        who + ' posted ' + scoreLine(a.score) + '. Check it within 12 hours.',
        at,
        m,
        m.slots,
      )
      break
    }
    case 'suggest':
    case 'approve': {
      playing()
      const r = m.review
      requireOK(m.score && r && !confirmed(m, at), 'The score is already confirmed.')
      requireOK(a.round === round(m), 'A newer review is open. Check the latest score.')
      if (a.type === 'suggest') {
        const error = scoreError(a.score)
        requireOK(!error, error)
        requireOK(
          scoreLine(a.score) !== scoreLine(m.score) &&
            (!r.change || scoreLine(a.score) !== scoreLine(r.change.score)),
          'That score is already on the table.',
        )
        r.approved = []
        r.change = { by: me, at: Math.max(at, round(m) + 1), score: a.score, approved: [me] }
        notify(
          g,
          'Score challenged',
          who + ' suggests ' + scoreLine(a.score) + '. Automatic confirmation is paused.',
          at,
          m,
          m.slots,
        )
      } else {
        requireOK(!a.change || r.change, 'There is no correction to approve.')
        const yes = a.change ? r.change!.approved : r.approved
        const no = a.change ? r.approved : r.change?.approved
        if (no?.includes(me)) no.splice(no.indexOf(me), 1)
        if (!yes.includes(me)) yes.push(me)
        if (yes.length === 4) {
          if (a.change) m.score = r.change!.score
          r.acceptedAt = at
          r.approved = [...m.slots]
          delete r.change
          notify(g, 'Score confirmed', info + ' · ' + scoreLine(m.score), at, m)
        }
      }
      break
    }
    case 'react':
      requireOK(isEmoji(a.emoji), 'Choose one emoji.')
      if (a.emoji) m.reactions[me] = a.emoji
      else delete m.reactions[me]
      break
    case 'post':
      requireOK(g.settings.chat, 'Chat is turned off.')
      m.messages ??= []
      m.messages.push({ id: uid(), at, by: me, text: a.text })
      m.messages = m.messages.slice(-60)
      notify(
        g,
        who + ' in match chat',
        'New message for ' + info + '.',
        at,
        m,
        ids(g).filter((i) => i !== me),
      )
      break
    case 'erase':
      requireOK(
        admin || m.messages?.find((p) => p.id === a.message)?.by === me,
        'Only the author or organiser can remove that message.',
      )
      m.messages = m.messages?.filter((p) => p.id !== a.message)
      break
    case 'seen':
      requireOK(
        m.messages?.some((p) => p.id === a.message),
        'Message unavailable.',
      )
      m.seen ??= {}
      m.seen[me] = a.message
      break
  }
  return { game: m.id, draw }
}
export function boardFor(g: Group, me: ID, at: number) {
  const copy = structuredClone(g)
  copy.notices = copy.notices.filter((n) => !n.audience || n.audience.includes(me))
  for (const m of copy.games) {
    if (at < m.starts) {
      m.picked = Object.keys(m.predictions)
      m.predictions = m.predictions[me] ? { [me]: m.predictions[me] } : {}
    }
    if (!g.settings.chat) {
      delete m.messages
      delete m.seen
    }
  }
  return copy
}
