import { validPin } from './badges.js'
import {
  type Group,
  type Player,
  type Cup,
  type Game,
  type ID,
  type Booking,
  type NoticeText,
  type RecordOfDraw,
  active,
  ids,
  names,
  requireOK,
  uid,
  booking,
  kickoff,
  courtBooking,
  zone,
  startLabel,
  pretty,
  hasFour,
  confirmed,
  resultTime,
  latestTitle,
  scoreError,
  scoreLine,
  winnerFirst,
  player,
} from './model.js'
import { volunteer, proposeSwap, pendingSwap, windowFor, updateWindows } from './standby.js'
import {
  type Turn,
  currentCup,
  cupGames,
  cupLength,
  lock,
  recordLineup,
  assign,
  respond,
  audit,
  unique,
  confirmSwap,
  acceptOffer,
  companion,
} from './rotation.js'
import { assignStarters, callOptions, distinctPhrases } from './identity.js'
import {
  ballot,
  fitsSlot,
  newWindow,
  openWindows,
  pollsFull,
  removeFromPolls,
  windowResults,
} from './windows.js'
import { conflict, openPolls, otherCourt } from './schedule.js'
import { cupRows, podium } from './stats.js'
import { lostMatch, shortExcuse } from './excuses.js'
import { usedCourts, validCourt, occupied } from './court-name.js'
import { blocked, privateView, flag, activeConcerns, safePost } from './safety.js'
import type { Action } from './schema.js'
type Profile = Extract<Action, { type: 'profile' }>
function canChangePhrases(person: Player, a: Profile) {
  if (!a.phrases) return true
  const current = JSON.stringify([person.alias ?? '', ...(person.phrases ?? [])])
  return (
    current === JSON.stringify(a.phrases.before) ||
    current === JSON.stringify([a.alias, ...a.phrases.values])
  )
}
// A photo or a phrase edit also carries the current name and alias. Compare
// only the saved identity and any phrases the editor is actually changing.
export function profileMatches(person: Player, a: Profile) {
  const before = a.before
  return (
    !before ||
    (person.name === before.name &&
      person.courtName === before.courtName &&
      (person.alias ?? '') === (before.alias ?? '') &&
      canChangePhrases(person, a))
  )
}
export function message(key: string, ...values: NoticeText['values']): NoticeText {
  return { key, values }
}
function canonical(value: string | NoticeText) {
  if (typeof value === 'string') return value
  return value.key.replace(/\{(\d+)\}/g, (_, i) => {
    const v = value.values[Number(i)]
    return typeof v === 'object' ? pretty(v.day) : String(v)
  })
}
export function notify(
  g: Group,
  title: string | NoticeText,
  body: string | NoticeText,
  at: number,
  m?: Game,
  audience?: ID[],
  windowId?: ID,
) {
  const copy =
    typeof title === 'string' && typeof body === 'string'
      ? undefined
      : {
          title: typeof title === 'string' ? undefined : title,
          body: typeof body === 'string' ? undefined : body,
        }
  g.notices.unshift({
    id: uid(),
    title: canonical(title),
    body: canonical(body),
    copy,
    at,
    game: m?.id,
    ...(windowId ? { windowId } : {}),
    read: [],
    audience,
  })
  g.notices.length = Math.min(g.notices.length, 90)
  return g.notices[0].id
}
// A final agreement may be a clock change, without a write. Project the
// same notice on every read, then persist it on the next action (including
// "mark as read"). A later ruling updates its text, never its identity.
function announceCup(g: Group, c: Cup | undefined, at: number, update = false) {
  const f = c?.finale
  if (!c || !f || f.at > at || (f.announced && !update)) return
  const title = f.winners.length === 1 ? 'Cup champion' : 'Joint champions'
  const body = message('{0} · {1}', c.title, names(g, f.winners, ', '))
  const text = { title, body: canonical(body), copy: { body } }
  if (f.announced) {
    const existing = g.notices.find((n) => n.cup === c.id)
    if (existing) Object.assign(existing, text)
    return
  }
  f.announced = true
  const index = g.notices.findIndex((n) => n.at <= f.at)
  g.notices.splice(index < 0 ? g.notices.length : index, 0, {
    id: c.id,
    at: f.at,
    cup: c.id,
    ...text,
    read: [],
  })
  g.notices.length = Math.min(g.notices.length, 90)
}

export function refreshCupFinish(g: Group, c: Cup, at: number, trigger?: ID) {
  const games = cupGames(g, c)
  if (c.endedEarly || games.length !== cupLength(c) || games.some((m) => !m.score || m.review?.change)) {
    if (c.finale?.announced) g.notices = g.notices.filter((n) => n.cup !== c.id)
    delete c.finale
    return
  }
  // A dispute can make the last match to settle an earlier fixture.
  const when = (m: Game) => (m.review ? resultTime(m) : m.starts)
  const last = games.reduce((latest, m) =>
    when(m) > when(latest) || (when(m) === when(latest) && m.id === trigger) ? m : latest,
  )
  const winners = podium(cupRows({ games }, c, when(last))).map((r) => r.id)
  if (c.finale?.announced) c.finale.winners = winners
  else c.finale = { game: last.id, at: when(last), winners }
  announceCup(g, c, at, true)
}

export function editedBooking(b: Booking, m?: Game): Booking {
  // Older clients editing only the venue may omit both zone and occurrence.
  const later = b.later ?? (!b.timeZone && m?.time === b.time && m.day === b.day && !!m.later)
  return { ...courtBooking(b, m?.timeZone), later }
}
function checkPlayers(g: Group, m: Game, players: ID[]) {
  requireOK(!otherCourt(g, m, players), 'A player is already in another match at this time.')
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
// Remove the visible marker with its message, while ignoring late
// acknowledgements for messages earlier in the same conversation.
export function dropPost(m: Game, id: ID) {
  const index = m.messages?.findIndex((p) => p.id === id) ?? -1
  if (index < 0 || !m.messages) return
  const previous = m.messages[index - 1]?.id
  for (const receipts of [m.seenFloor, m.seen]) {
    if (!receipts) continue
    for (const [reader, message] of Object.entries(receipts)) {
      if (message !== id) continue
      delete receipts[reader]
      if (previous) (m.seenFloor ??= {})[reader] = previous
    }
  }
  m.messages.splice(index, 1)
  // Never retain a quoted copy of somebody else's words.
  for (const post of m.messages) if (post.replyTo === id) post.replyTo = ''
}
function requirePollSpace(g: Group, at: number) {
  requireOK(!pollsFull(g, at), 'Eight polls are open. Close one before starting another.')
}

export function change(
  g: Group,
  me: ID,
  a: Action,
  at = Date.now(),
  turns?: Turn[],
): { game?: string; windowId?: string; draw?: RecordOfDraw; importBatch?: string; unchanged?: boolean } {
  const admin = me === g.owner,
    person = player(g, me)
  // Keep the event for other members, including in a local demo. A second
  // device signed in as the person who acted should stay quiet as well.
  function announce(...args: Parameters<typeof notify>) {
    const id = notify(...args)
    g.notices[0].skip = me
    return id
  }
  requireOK(person && !person.retired, 'Rejoin the squad to continue.')
  announceCup(g, g.cups[0], at)
  const organiser = () => requireOK(admin, 'Only the organiser can do that.')
  const who = person.courtName ?? person.name
  if (
    person.limited &&
    (a.type === 'post' ||
      a.type === 'style' ||
      a.type === 'starter' ||
      (a.type === 'profile' &&
        (a.photo ||
          a.alias ||
          a.phrases?.values.length ||
          a.name !== person.name ||
          (a.courtName && a.courtName !== person.courtName))) ||
      (a.type === 'react' && a.emoji))
  )
    requireOK(false, 'Posting is paused for this profile.')
  const member = (id: ID) => {
    const p = player(g, id)
    requireOK(p && id !== me, 'Choose another player.')
    return p
  }
  const sent = (id: ID, kind: 'message' | 'profile' | 'photo', game?: ID, post?: ID) => {
    const report = flag(g, me, id, at, kind, game, post)
    if (!report) return { unchanged: true }
    announce(g, 'Report for review', 'Open squad settings to review.', at, undefined, [g.owner])
    g.notices[0].report = report
    return {}
  }
  switch (a.type) {
    case 'pinBadge':
      requireOK(!a.key || validPin(a.key), 'Invalid request.')
      if (a.key) person.pin = a.key
      else delete person.pin
      return {}
    case 'style':
      organiser()
      requireOK(
        (g.styleAt ?? 0) === a.stamp && g.name === a.original,
        'Squad style changed. Reopen this page before saving.',
      )
      if (a.kit) {
        requireOK(
          !a.kit.style.starters.length || g.settings.photos,
          'Turn on profile photos first or remove the starter photos.',
        )
        g.name = a.kit.name
        g.style = structuredClone(a.kit.style)
        g.audio = a.kit.audio
        assignStarters(g)
      } else {
        delete g.style
        delete g.audio
      }
      g.styleAt = (g.styleAt ?? 0) + 1
      return {}
    case 'enableChat':
      organiser()
      if (g.settings.chat) return { unchanged: true }
      g.settings = { ...g.settings, chat: true }
      return {}
    case 'prefs':
      organiser()
      requireOK(
        !a.settings.capacity || a.settings.capacity >= active(g).length,
        'You already have more players than that.',
      )
      if (!a.settings.photos) for (const p of g.players) delete p.photo
      if (!a.settings.chat)
        for (const m of g.games) {
          delete m.messages
          delete m.seen
        }
      if (!a.settings.photos && g.style) g.style.starters = []
      g.name = a.name
      g.settings = { ...a.settings, timeZone: a.settings.timeZone ?? g.settings.timeZone ?? zone }
      return {}
    case 'starter': {
      organiser()
      requireOK(g.settings.photos, 'The organiser has turned off profile uploads.')
      const target = player(g, a.player)
      requireOK(
        target && target.id !== me && !target.retired && !target.chosePhoto && !target.photo,
        'This player already chose a photo or initials.',
      )
      target.photo = a.photo
      announce(
        g,
        'Profile photos',
        message('{0} added a starter photo. You can replace it or use initials.', who),
        at,
        undefined,
        [target.id],
      )
      return {}
    }
    case 'profile':
      requireOK(
        profileMatches(person, a),
        'Someone made a change. Check the updated details and try again.',
      )
      requireOK(
        safePost(a.name) &&
          safePost(a.courtName ?? '') &&
          safePost(a.alias) &&
          (a.phrases?.values ?? []).every(safePost),
        'Check your message for private links or abusive language.',
      )
      requireOK(freeName(g, a.name, me), 'Someone already uses that nickname.')
      if (a.courtName !== undefined) {
        requireOK(validCourt(a.courtName), 'Check your court name.')
        requireOK(
          !occupied(a.courtName, usedCourts(g.players.filter((p) => p.id !== me))),
          'That court name’s taken.',
        )
      }
      if (!a.before)
        requireOK(
          canChangePhrases(person, a),
          'Your catchphrases changed on another device. Reopen your profile.',
        )
      requireOK(
        distinctPhrases([a.alias, ...(a.phrases?.values ?? person.phrases ?? [])].filter(Boolean)),
        'Use up to eight different catchphrases, each with at most two words and ten characters.',
      )
      if (a.phrases) {
        if (a.phrases.values.length) person.phrases = a.phrases.values
        else delete person.phrases
      }
      if (a.courtName !== undefined) {
        person.courtName = a.courtName
        delete person.confirmCourtName
      }
      person.name = a.name
      person.alias = a.alias
      if (a.photo !== undefined) {
        requireOK(!a.photo || g.settings.photos, 'The organiser has turned off profile uploads.')
        person.photo = a.photo || undefined
        person.chosePhoto = true
      }
      return {}
    case 'muteChat':
      person.muteChat = a.muted
      return {}
    case 'block': {
      member(a.player)
      const others = new Set(person.blocked)
      if (a.blocked) others.add(a.player)
      else others.delete(a.player)
      person.blocked = [...others]
      return {}
    }
    case 'reportMember':
      return sent(a.player, a.kind)
    case 'resolveReport': {
      organiser()
      const report = g.concerns?.find((r) => r.id === a.id)
      requireOK(report, 'Report no longer available.')
      g.concerns = activeConcerns(g, at).filter((r) => r.id !== a.id)
      announce(g, 'Report reviewed', 'Your organiser reviewed your report.', at, undefined, [
        report.from,
      ])
      return {}
    }
    case 'hidePhoto': {
      organiser()
      const p = member(a.player)
      requireOK(p.photo, 'This photo is no longer available.')
      delete p.photo
      p.chosePhoto = true
      return {}
    }
    case 'restrict': {
      organiser()
      const p = member(a.player)
      p.limited = a.limited
      if (a.limited) {
        delete p.photo
        p.chosePhoto = true
        delete p.alias
        delete p.phrases
      }
      announce(
        g,
        'Posting permissions',
        a.limited ? 'Posting is paused for this profile.' : 'You can post again.',
        at,
        undefined,
        [p.id],
      )
      return {}
    }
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
        !g.games.some((m) => !m.cancelled && m.score && !confirmed(m, at) && m.slots.includes(p.id)),
        'Resolve outstanding scores first.',
      )
      for (const m of g.games) {
        // Replies on linked courts change together. Check at the point of
        // use, since the previous iteration may already have replaced them.
        if (m.starts <= at || m.score || m.cancelled || !m.answers[p.id]) continue
        const d = respond(g, m, p.id, at, false)
        if (d) d.actor = me
      }
      p.retired = true
      delete p.photo
      delete p.alias
      delete p.phrases
      removeFromPolls(g, p.id)
      g.order = g.order.filter((i) => i !== p.id)
      announce(
        g,
        'Roster changed',
        message('{0} has left. Their past results stay on record.', p.courtName ?? p.name),
        at,
      )
      return {}
    }
    case 'cup': {
      organiser()
      requireOK(active(g).length >= 4, 'You need at least four members to start a Cup.')
      requireOK(!currentCup(g, at), 'Finish the current Cup before starting another.')
      g.cups.unshift({ id: uid(), title: a.title, format: a.format, roster: ids(g), at })
      announce(
        g,
        message('{0} is on!', a.title),
        message('{0} started a new season. The next eligible draw counts.', who),
        at,
      )
      return {}
    }
    case 'closeCup': {
      organiser()
      const c = currentCup(g, at)
      requireOK(c && c.id === a.cup, 'That Cup has already finished.')
      c.closed = at
      c.endedEarly = true
      delete c.finale
      for (const m of g.games) if (m.cup === c.id && !m.score) delete m.cup
      announce(
        g,
        'Season closed',
        message('{0} ended early. Your matches still count towards squad stats.', c.title),
        at,
      )
      return {}
    }
    case 'findGame': {
      requirePollSpace(g, at)
      const p = newWindow(g, me, at, a.from, a.to, a.choices)
      announce(
        g,
        'Availability check',
        p.from === p.to
          ? message('{0} is looking for a game on {1}. When are you free?', who, { day: p.from })
          : message(
              '{0} is looking for a game from {1} to {2}. When are you free?',
              who,
              { day: p.from },
              { day: p.to },
            ),
        at,
        undefined,
        undefined,
        p.id,
      )
      return { windowId: p.id }
    }
    case 'windowVote': {
      const open = openWindows(g, at)
      const p = open.find((p) => p.id === a.poll)
      requireOK(p, 'This poll is closed.')
      const choices = ballot(p, at, a.choices)
      const last = p.votes[me] ?? null
      if (JSON.stringify(last) === JSON.stringify(choices)) return { unchanged: true }
      requireOK(
        JSON.stringify(last) === JSON.stringify(a.previous),
        'Your reply changed on another device. Check your times and try again.',
      )
      p.votes[me] = choices
      g.windows = open
      if (!p.ready && (windowResults(g, p, at).best[0]?.players.length ?? 0) >= 4) {
        p.ready = true
        announce(
          g,
          'Availability check',
          'Four players can make the same slot. Check the poll before you book.',
          at,
          undefined,
          [p.by],
          p.id,
        )
      }
      return {}
    }
    case 'ask': {
      requirePollSpace(g, at)
      const b = courtBooking(a.booking, g.settings.timeZone)
      const starts = kickoff(b)
      requireOK(starts > at, 'Choose a future time.')
      const open = openPolls(g, at)
      requireOK(
        !open.some((p) => p.starts === starts) && !conflict(g, { ...b, court: '', starts }),
        'This booking is already in the calendar.',
      )
      // A proposal cannot hold a Playtomic reference, place or draw.
      g.polls = [...open, { ...b, link: '', court: '', id: uid(), starts, by: me, votes: {} }]
      announce(
        g,
        'Availability check',
        message(
          '{0} is asking about {1} · {2}. No court booked yet.',
          who,
          { day: b.day },
          startLabel(b),
        ),
        at,
      )
      return {}
    }
    case 'vote':
    case 'closePoll': {
      if (a.type === 'closePoll') {
        const windows = openWindows(g, at)
        const w = windows.find((x) => x.id === a.poll)
        if (w) {
          requireOK(admin || w.by === me, 'Only the organiser or booker can edit this match.')
          g.windows = windows.filter((x) => x !== w)
          return {}
        }
      }
      const open = openPolls(g, at),
        p = open.find((x) => x.id === a.poll)
      requireOK(p, 'Choose a future time.')
      if (a.type === 'closePoll') {
        requireOK(admin || p.by === me, 'Only the organiser or booker can edit this match.')
        g.polls = open.filter((x) => x !== p)
      } else {
        if (p.votes[me] === a.yes) return { unchanged: true }
        p.votes[me] = a.yes
        g.polls = open
      }
      return {}
    }
    case 'book': {
      const m = booking(uid(), courtBooking(a.booking, g.settings.timeZone), me)
      requireOK(m.starts > at, 'Use Add past result for a match that already started.')
      if (a.secondCourt) {
        requireOK(
          m.court.trim() && m.court.trim().toLowerCase() !== a.secondCourt.trim().toLowerCase(),
          'Give each court a different name.',
        )
        requireOK(
          !g.settings.capacity || g.settings.capacity >= 8,
          'Eight players need to be in for two courts.',
        )
        m.secondCourt = a.secondCourt
      }
      requireOK(!conflict(g, m), 'This booking is already in the calendar.')
      if (a.slot) {
        const windows = openWindows(g, at)
        const p = windows.find((x) => x.id === a.poll)
        requireOK(p, 'This poll is closed.')
        requireOK(admin || p.by === me, 'Only the organiser or booker can edit this match.')
        requireOK(fitsSlot(m, p, a.slot), 'Check the date and time against the selected slot.')
        const selected = windowResults(g, p, at).slots.find((s) => s.key === a.slot)
        requireOK(
          selected && selected.players.length >= 4,
          'Fewer than four players are free. Check the poll again.',
        )
        g.windows = windows.filter((x) => x !== p)
      }
      if (g.polls || (a.poll && !a.slot)) {
        const polls = openPolls(g, at)
        if (a.poll && !a.slot)
          requireOK(
            polls.some((p) => p.id === a.poll && (admin || p.by === me)),
            'Only the organiser or booker can edit this match.',
          )
        g.polls = polls.filter((p) => p.id !== a.poll && p.starts !== m.starts)
      }
      g.games.unshift(m)
      const winner = latestTitle(g, at)?.finale
      if (winner?.announced) winner.superseded = true
      announce(
        g,
        message('{0} · {1}', { day: m.day }, startLabel(m)),
        message('{0} booked {1}. Are you in?', who, m.venue),
        at,
        m,
      )
      return { game: m.id }
    }
    case 'history': {
      requireOK(admin || g.settings.history, 'Past results are restricted to the organiser.')
      const importBatch = uid()
      for (const row of a.rows) {
        const m = booking(uid(), courtBooking(row.booking, g.settings.timeZone), me)
        const error = scoreError(row.score)
        requireOK(!error, error)
        requireOK(m.starts <= at, 'A past result must have started.')
        requireOK(
          unique(row.slots) && row.slots.length === 4 && row.slots.every((i) => ids(g).includes(i)),
          'Select four different players.',
        )
        requireOK(
          !conflict(g, m) && !otherCourt(g, m, row.slots),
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
      announce(
        g,
        'History added',
        a.rows.length === 1
          ? message('{0} added 1 past match.', who)
          : message('{0} added {1} past matches.', who, a.rows.length),
        at,
      )
      return { importBatch }
    }
    case 'read':
      for (const n of g.notices)
        if ((n.report ? me === g.owner : !n.audience || n.audience.includes(me)) && !n.read.includes(me))
          n.read.push(me)
      return {}
  }
  const m = g.games.find((x) => x.id === a.game)
  requireOK(m && !m.cancelled, 'This match is no longer available.')
  const when = [{ day: m.day }, startLabel(m)] as const
  const open = () => requireOK(!m.score, 'This match already has a score.')
  const playing = () =>
    requireOK(hasFour(m) && m.slots.includes(me), 'Only one of the four players can do that.')
  let draw: RecordOfDraw | undefined
  const season =
    m.cup && ['score', 'suggest', 'approve', 'resolveCup'].includes(a.type)
      ? g.cups.find((c) => c.id === m.cup)
      : undefined
  // Do not announce a completed season from a previous server on correction.
  const historical =
    season &&
    !season.finale &&
    a.type === 'resolveCup' &&
    cupGames(g, season).filter((x) => confirmed(x, at)).length === cupLength(season)
  switch (a.type) {
    case 'edit': {
      open()
      requireOK(admin || me === m.by, 'Only the organiser or booker can edit this match.')
      requireOK(!m.session, 'A locked match cannot be rescheduled. Cancel it if the booking changed.')
      const next = editedBooking(a.booking, m)
      if (a.secondCourt !== undefined) {
        requireOK(!m.slots.length, 'The four are already locked. Replay the pick instead.')
        requireOK(
          !a.secondCourt || !g.settings.capacity || g.settings.capacity >= 8,
          'Eight players need to be in for two courts.',
        )
        m.secondCourt = a.secondCourt || undefined
      }
      if (m.secondCourt)
        requireOK(
          next.court.trim() && next.court.trim().toLowerCase() !== m.secondCourt.trim().toLowerCase(),
          'Give each court a different name.',
        )
      const starts = kickoff(next)
      const rescheduleCup = admin && !!m.cup
      requireOK(starts > at && (m.starts > at || rescheduleCup), 'Choose a future time.')
      requireOK(
        !conflict(g, { ...next, starts, secondCourt: m.secondCourt }, m.id),
        'This booking is already in the calendar.',
      )
      const moving = m.starts !== starts
      if (moving && !rescheduleCup) {
        requireOK(
          !m.slots.length,
          'A locked match cannot be rescheduled. Cancel it if the booking changed.',
        )
        m.answers = {}
      }
      Object.assign(m, next, { starts })
      if (moving && rescheduleCup) {
        checkPlayers(g, m, [...m.slots, ...m.waiting])
        // Preserve the signed draw, including any confirmed substitution. A request
        // from the old date or an old reserve link cannot fill a place on the new date.
        if (!m.swap?.confirmedBy) delete m.swap
        if (m.reserve) {
          delete m.reserve.offer
          delete m.reserve.passed
          updateWindows(m, at, g.settings.timeZone)
        }
      }
      announce(
        g,
        'Booking updated',
        message('{0} · {1} at {2}', { day: m.day }, startLabel(m), m.venue),
        at,
        m,
      )
      break
    }
    case 'remove':
      requireOK(
        admin || (m.by === me && !m.slots.length && !m.score),
        'Only the organiser can remove a locked match.',
      )
      if (m.cup) {
        requireOK(admin, 'Only the organiser can remove a locked match.')
        open()
      }
      if (m.session) {
        const other = companion(g, m)
        requireOK(other, 'This match is no longer available.')
        // The remaining court retains the reference and its own result.
        if (m.session.lead && !other.link) other.link = m.link
        other.rested = [...new Set([...m.rested, ...other.rested])]
        for (const id of m.slots)
          if (id && other.answers[id] && !other.waiting.includes(id)) other.waiting.push(id)
        delete other.session
        delete m.session
      }
      m.cancelled = true
      if (!m.score) m.cancelledBy = me
      announce(
        g,
        m.score ? 'Result removed' : 'Match cancelled',
        message('{0} removed {1} · {2}.', who, ...when),
        at,
        m.score ? undefined : m,
      )
      break
    case 'answer':
      open()
      requireOK(
        at < m.starts || (!m.slots.length && at < m.starts + m.minutes * 60000),
        'This match has already started.',
      )
      const other = companion(g, m)
      if (other)
        requireOK(
          at < m.starts || (!m.paired && !other.paired && !other.score),
          'This match has already started.',
        )
      if (a.yes) checkPlayers(g, m, [me])
      draw = respond(g, m, me, at, a.yes)
      const changed = other?.id === draw?.game && other ? other : m
      if (draw && m.reserve?.offer)
        announce(g, 'Reserve place open', 'Check the match for your turn on standby.', at, m, [
          ...m.reserve.offer.queue,
        ])
      // A new ID makes the fresh count unread, without building a feed of
      // every change of mind or reviving a previous match's notifications.
      g.notices = g.notices.filter((n) => !n.replies || (n.game !== m.id && n.game !== other?.id))
      if (draw) {
        announce(
          g,
          'Line-up changed',
          hasFour(changed)
            ? message('{0} New predictions needed.', names(g, changed.slots, ', '))
            : 'Waiting for a replacement. New predictions needed.',
          at,
          changed,
        )
      } else {
        const replies = ids(g).map((id) => m.answers[id])
        const yes = replies.filter((v) => v === true).length
        const no = replies.filter((v) => v === false).length
        announce(g, message('{0} in, {1} out', yes, no), message('{0} · {1}', ...when), at, changed)
        g.notices[0].replies = true
      }
      break
    case 'standby': {
      open()
      const before = windowFor(m, at)?.id
      if (!a.willing && !m.reserve?.willing.includes(me)) return { game: m.id, unchanged: true }
      if (a.willing && m.reserve?.willing.includes(me) && !m.reserve.offer)
        return { game: m.id, unchanged: true }
      volunteer(m, me, at, a.willing, g.settings.timeZone)
      const holder = windowFor(m, at)?.id
      if (holder && before !== holder && holder !== me)
        announce(g, 'Reserve place open', 'Check the match for your turn on standby.', at, m, [holder])
      break
    }
    case 'acceptReserve':
      open()
      draw = acceptOffer(g, m, me, at, a.offer)
      announce(
        g,
        'Line-up changed',
        message('{0} New predictions needed.', names(g, m.slots, ', ')),
        at,
        m,
      )
      break
    case 'swap': {
      open()
      const s = proposeSwap(g, m, me, at, a.seat, a.to, a.reason)
      announce(
        g,
        'Confirm substitution',
        message('{0} asked you to replace {1}.', who, names(g, [s.from])),
        at,
        m,
        [a.to],
      )
      break
    }
    case 'confirmSwap':
      open()
      draw = confirmSwap(g, m, me, at, a.request, a.accept)
      if (draw)
        announce(g, 'Line-up changed', 'Substitution confirmed. Previous predictions are void.', at, m)
      break
    case 'played':
      organiser()
      open()
      checkPlayers(g, m, a.slots)
      draw = recordLineup(g, m, me, at, a.slots)
      announce(
        g,
        'Teams are locked',
        message('{0} recorded who played on {1} at {2}.', who, ...when),
        at,
        m,
      )
      break
    case 'lock':
      open()
      if (m.secondCourt)
        requireOK(a.cutoff === undefined && a.friendly, 'Two courts are for friendlies only.')
      if (a.cutoff !== undefined) {
        requireOK(m.starts - a.cutoff * 60_000 > at, 'The reserve list is closed.')
      }
      requireOK(
        admin || m.by === me || m.answers[me] === true,
        'Reply first or ask the organiser to lock the four.',
      )
      checkPlayers(
        g,
        m,
        Object.keys(m.answers).filter((id) => m.answers[id]),
      )
      draw = lock(g, m, me, at, a.mode, a.friendly, turns)
      if (a.cutoff !== undefined) m.reserve = { cutoff: a.cutoff, willing: [] }
      // The reserve list is final as soon as the players are picked. A
      // subsequent pair draw (on either court) only alerts those playing.
      if (m.waiting.length && m.starts > at)
        notify(
          g,
          m.reserve ? 'You’re resting this one. Want to be on standby?' : 'You’re resting this one.',
          m.reserve
            ? 'Join standby for a timed offer. The clock pauses from 22:00 to 08:00 in squad time.'
            : 'You’re on the reserve list if a place opens up.',
          at,
          m,
          [...m.waiting],
        )
      if (m.session) {
        announce(
          g,
          'Both courts locked',
          message('{0} and {1} · {2}', m.court, m.session.label, startLabel(m)),
          at,
          m,
        )
        break
      }
      if (a.mode === 'mix') {
        notify(g, 'You’re playing!', message('Watch the team draw for {0} · {1}.', ...when), at, m, [
          ...m.slots,
        ])
        if (m.starts > at)
          announce(
            g,
            'Your call',
            message('On the bench? Predict the score before {0}.', startLabel(m)),
            at,
            m,
            m.waiting,
          )
        break
      }
      announce(
        g,
        'The four are locked',
        a.mode === 'lottery' || draw.queue.length
          ? 'Watch the line-up reveal.'
          : message('{0} are on court.', names(g, m.slots, ', ')),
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
      draw = assign(g, m, me, at, a.partner, a.mode, turns)
      notify(
        g,
        'You’re playing!',
        a.partner
          ? message('{0} vs {1}', names(g, m.slots.slice(0, 2)), names(g, m.slots.slice(2)))
          : message('Watch the team draw for {0} · {1}.', ...when),
        at,
        m,
        [...m.slots],
      )
      if (m.waiting.length && m.starts > at)
        announce(
          g,
          'Your call',
          message('On the bench? Predict the score before {0}.', startLabel(m)),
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
    case 'revealResult': {
      playing()
      const review = m.review
      if (
        !confirmed(m, at) ||
        !review?.reveal?.includes(me) ||
        review.at !== a.round ||
        resultTime(m) <= (person.caughtUpTo ?? -1)
      )
        return { unchanged: true }
      // Only the selected, confirmed match is needed in this transaction.
      // A vote or timeout after this result can still earn its own reveal.
      person.caughtUpTo = resultTime(m)
      review.reveal = review.reveal.filter((id) => id !== me)
      if (!review.reveal.length) delete review.reveal
      break
    }
    case 'score': {
      open()
      playing()
      requireOK(
        m.paired && m.starts <= at,
        'Lock the teams and wait for the start before submitting a score.',
      )
      requireOK(
        !a.slots || m.slots.every((p, i) => a.slots![i] === p),
        'Someone made a change. Check the updated details and try again.',
      )
      const error = scoreError(a.score)
      requireOK(!error, error)
      if (!m.swap?.confirmedBy) delete m.swap
      m.score = a.score
      m.review = { by: me, at, approved: [me], reveal: [...m.slots] }
      announce(
        g,
        'Score posted',
        message('{0} posted {1}. Check it within 12 hours.', who, scoreLine(a.score)),
        at,
        m,
        m.slots,
      )
      break
    }
    case 'resolveFriendly':
    case 'resolveCup': {
      organiser()
      const c = g.cups.find((season) => season.id === m.cup)
      requireOK(m.score && hasFour(m), 'This match is no longer available.')
      if (a.type === 'resolveFriendly') {
        requireOK(!m.cup && m.review?.change && !confirmed(m, at), 'The score is already confirmed.')
      } else requireOK(c, 'This match is no longer available.')
      requireOK(a.round === round(m), 'A newer review is open. Check the latest score.')
      const before = scoreLine(m.score)
      const challenge = m.review?.change && scoreLine(m.review.change.score)
      const after = a.score ? scoreLine(a.score) : undefined
      const decision = { game: m.id, day: m.day, by: me, at, before, challenge, after }
      if (a.score) {
        const error = scoreError(a.score)
        requireOK(!error, error)
        requireOK(
          !!challenge || before !== after || a.score.timed !== m.score.timed,
          'That score is already on the table.',
        )
        m.score = a.score
        // The organiser settled this. Do not mark the four as having approved it.
        m.review = {
          by: me,
          at: Math.max(at, round(m) + 1),
          approved: [],
          acceptedAt: at,
          settledByOrganiser: true,
          ...(!c && { ruling: decision }),
          // A decision can settle a challenge but must not replay a finished season.
          reveal: m.review?.reveal ?? (challenge ? [...m.slots] : undefined),
        }
        announce(
          g,
          c ? 'Cup decision' : 'Organiser decision',
          message('{0} set the score to {1}.', who, scoreLine(a.score)),
          at,
          m,
          c ? undefined : m.slots,
        )
      } else {
        requireOK(c, 'This match is no longer available.')
        // Leave a free place in a running Cup, but never restart a completed one.
        if (!c.closed && currentCup(g, at) !== c) {
          c.closed = at
          c.endedEarly = true
        }
        m.cancelled = true
        announce(g, 'Cup decision', message('{0} voided {1} on {2}.', who, before, { day: m.day }), at)
      }
      if (c) (c.decisions ??= []).push(decision)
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
        // Only the proposer switches sides. Votes for a previous correction
        // cannot carry over to a different score.
        r.approved = r.approved.filter((id) => id !== me)
        r.change = { by: me, at: Math.max(at, round(m) + 1), score: a.score, approved: [me] }
        announce(
          g,
          'Score challenged',
          message('{0} suggests {1}. Automatic confirmation is paused.', who, scoreLine(a.score)),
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
        // A voluntarily deleted profile can no longer respond. Other players
        // must still reach unanimous agreement on a disputed result.
        if (m.slots.every((id) => yes.includes(id) || player(g, id)?.retired)) {
          if (a.change) m.score = r.change!.score
          r.acceptedAt = at
          r.reveal = [...m.slots]
          r.approved = [...yes]
          delete r.change
          announce(
            g,
            'Score confirmed',
            message('{0} · {1} · {2}', ...when, scoreLine(winnerFirst(m.score))),
            at,
            m,
          )
        }
      }
      break
    }
    case 'react': {
      requireOK(isEmoji(a.emoji) || callOptions(g, person).includes(a.emoji), 'Choose one emoji.')
      let reactions = m.reactions
      if (a.message) {
        requireOK(g.settings.chat, 'Chat is turned off.')
        const post = m.messages?.find((p) => p.id === a.message && !blocked(g, p.by, me))
        requireOK(post, 'This message is no longer available.')
        reactions = post.reactions ??= {}
      }
      if ((reactions[me] ?? '') === a.emoji) return { game: m.id, unchanged: true }
      if (a.emoji) reactions[me] = a.emoji
      else delete reactions[me]
      break
    }
    case 'reportPost': {
      const p = m.messages?.find((p) => p.id === a.message)
      requireOK(p, 'This message is no longer available.')
      return { ...sent(p.by, 'message', m.id, p.id), game: m.id }
    }
    case 'post':
      requireOK(safePost(a.text), 'Check your message for private links or abusive language.')
      requireOK(g.settings.chat, 'Chat is turned off.')
      m.messages ??= []
      if (a.excuse) {
        requireOK(
          lostMatch(m, me, at),
          'Only the losing pair can post an excuse after the score is confirmed.',
        )
        requireOK(!a.replyTo && shortExcuse(a.text), 'Keep it to six words and 48 characters.')
        requireOK(!m.messages.some((p) => p.excuse), 'There’s already an excuse for this match.')
      }
      if (a.replyTo) {
        requireOK(
          m.messages.some((p) => p.id === a.replyTo && !blocked(g, p.by, me)),
          'This message is no longer available.',
        )
      }
      m.messages.push({
        id: uid(),
        at,
        by: me,
        text: a.text,
        ...(a.excuse ? { excuse: true as const } : {}),
        ...(a.replyTo ? { replyTo: a.replyTo } : {}),
      })
      while (m.messages.length > 60) dropPost(m, m.messages[0].id)
      announce(
        g,
        message('{0} in match chat', who),
        message('New message for {0} · {1}.', ...when),
        at,
        m,
        ids(g).filter((i) => i !== me && !blocked(g, i, me)),
      )
      g.notices[0].chatBy = me
      break
    case 'erase':
      requireOK(
        admin || m.messages?.find((p) => p.id === a.message)?.by === me,
        'Only the author or organiser can remove that message.',
      )
      dropPost(m, a.message)
      break
    case 'seen':
      if (!m.messages?.some((p) => p.id === a.message && !blocked(g, p.by, me)))
        return { game: m.id, unchanged: true }
      // Linked devices can deliver acknowledgements out of order, even in the
      // same millisecond. Thread order survives ties and a trimmed history.
      const position = (id?: ID) => m.messages!.findIndex((p) => p.id === id)
      if (position(a.message) <= Math.max(position(m.seen?.[me]), position(m.seenFloor?.[me])))
        return { game: m.id, unchanged: true }
      ;(m.seen ??= {})[me] = a.message
      if (m.seenFloor) delete m.seenFloor[me]
      break
  }
  if (season && !historical) refreshCupFinish(g, season, at, m.id)
  return { game: m.id, draw }
}
export function boardFor(g: Group, me: ID, at: number) {
  return filterBoard(structuredClone(g), me, at)
}

// Mutates a disposable read projection. Never pass a stored group, a board
// shared between players or the original state needed for another filter.
export function filterBoard(copy: Group, me: ID, at: number) {
  delete copy.pendingResults
  for (const c of copy.cups) {
    if (c.finale && c.finale.at > at) delete c.finale
    else announceCup(copy, c, at)
  }
  // An absent storage row is also how the last poll is removed. Explicit
  // empty lists tell connected clients to clear any previous ballots.
  copy.polls = openPolls(copy, at)
  copy.windows = openWindows(copy, at)
  if (copy.style && me !== copy.owner) copy.style.starters = []
  const muted = player(copy, me)?.muteChat
  const through = player(copy, me)?.caughtUpTo ?? -1
  // A report belongs to the current organiser. A handover transfers the
  // inbox action, without exposing its contents or the old delivery list.
  const reports = me === copy.owner ? new Set(activeConcerns(copy, at).map((r) => r.id)) : undefined
  copy.notices = copy.notices.filter((n) => {
    if (n.report) {
      if (!reports?.has(n.report)) return false
      n.audience = [me]
      n.read = n.read.filter((id) => id === me)
      return true
    }
    return n.skip !== me && !(muted && n.chatBy) && (!n.audience || n.audience.includes(me))
  })
  for (const n of copy.notices) delete n.skip
  for (const m of copy.games) {
    if (at < m.starts) {
      m.picked = Object.keys(m.predictions)
      m.predictions = m.predictions[me] ? { [me]: m.predictions[me] } : {}
    }
    if (!pendingSwap(m, at) && !m.swap?.confirmedBy) delete m.swap
    delete m.seenFloor
    if (m.review?.reveal) {
      if (m.review.reveal.includes(me) && (!confirmed(m, at) || resultTime(m) > through))
        (copy.pendingResults ??= []).push(m.id)
      delete m.review.reveal
    }
    if (!copy.settings.chat) {
      delete m.messages
      delete m.seen
    }
  }
  privateView(copy, me, at)
  return copy
}
