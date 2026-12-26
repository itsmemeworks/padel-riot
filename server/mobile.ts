import { operations } from '../shared/run-club.js'
import { lostMatch } from '../shared/excuses.js'
import { playerRGB } from '../shared/avatars.js'
import { catchUp, finishStats } from '../shared/finish.js'
import { resultIndex } from '../shared/results.js'
import { runBook } from '../shared/runs.js'
import { season } from './season.js'
import { nextTarget } from '../shared/badges.js'
import { targets } from '../shared/stats.js'
import { digest, handle, type Runtime } from './api.js'
import {
  active,
  available,
  confirmed,
  due,
  hasFour,
  history,
  name,
  fullName,
  names,
  pretty,
  responded,
  scoreLine,
  type Board,
} from '../shared/model.js'
import { version, protocol } from '../shared/release.js'
import { nextChange } from '../shared/clock.js'
import { boardFor, change, round } from '../shared/play.js'
import { pairEvidence } from '../shared/draw-options.js'
import {
  lineup,
  pairs as pairChoices,
  verifyRecords,
  rotation,
  currentCup,
  cupLength,
  needsLineup,
} from '../shared/rotation.js'
import { leaderboard, duos } from '../shared/stats.js'
import type { Reply } from '../shared/protocol.js'
import { openWindows, windowResults, pollRange } from '../shared/windows.js'
import { openPolls, rematch } from '../shared/schedule.js'
import { benchWatch, canSwap, closes, departure, pendingSwap, reserveTurn } from '../shared/standby.js'
import { localTime } from '../shared/time.js'
import { resultMoment } from '../shared/moments.js'
import { smallFrame } from '../shared/identity.js'
import { seriesFor, recap, comparison } from '../shared/match-story.js'
import { makeDemo, simulateCup } from '../shared/demo.js'
import { cupStory } from '../shared/cup-race.js'
import { insights } from './insights.js'

const responseHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}
export const respond = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: responseHeaders })
// Self-hosting keeps the existing operator / single-use setup gate. This endpoint
// advertises transport compatibility only. No player information or credentials
// are needed to check a host, and a private host can never enable store checkout.
export async function localAPI(req: Request, rt: Runtime): Promise<Response> {
  const u = new URL(req.url)
  switch (u.pathname) {
    case '/api/riot':
      return handle(req, rt)
    case '/api/mobile':
      return mobile(req, rt)
    case '/api/demo':
      if (req.method === 'GET') return demoResponse(rt, u.searchParams)
      break
    case '/api/config':
      if (req.method === 'GET')
        return respond({
          edition: 'self-hosted',
          api: protocol,
          version,
          billing: 'none',
          purchaseEnabled: false,
          registration:
            rt.singleInstall && (await rt.store.occupied())
              ? 'claimed'
              : rt.operator
                ? 'open'
                : rt.setupHash
                  ? 'setup'
                  : 'missing',
        })
      break
    default:
      return respond({ error: 'Unknown route.' }, 404)
  }
  return respond({ error: 'Use GET.' }, 405)
}

// Report verification for the open match only. Missing evidence is not a failed check.
export async function checkPickChain(board: Board) {
  const match = board.group.games.find((g) => g.id === board.detail && !g.cancelled)
  if (!match?.records.length || board.group.id === 'sample') return
  return !!board.group.publicKey && (await verifyRecords(match.records, board.group.publicKey))
}

export function view(
  board: Board,
  page = 0,
  pageSize = 24,
  withStats = false,
  rich = false,
  withResults = false,
  cupId?: string,
) {
  const { group: g, me, now, revision, pending, devices, latestDraw } = board
  const who = (id: string) => name(g, id)
  const cue = (r: NonNullable<Board['latestDraw']>) => ({
    id: r.id,
    game: r.game,
    actor: r.actor,
    kind: r.kind,
    by: who(r.actor),
    at: r.at,
    players: names(g, r.four, ', '),
    four: r.four,
    queue: r.queue,
    eligible: r.eligible,
    companion: r.companion,
    mixRound: r.mix ? (r.mix.serial % 14) + 1 : undefined,
    basis: r.basis,
  })
  const done = history(g, now),
    people = active(g)
  const rows = leaderboard(people, done)
  const pairs = duos(people, done)
  const photos = new Map(
    people.map((p) => [p.id, g.settings.photos && p.photo && smallFrame(p.photo) ? p.photo : undefined]),
  )
  const turns = rotation(g, now)
  const liveCup = currentCup(g, now)
  const open = g.games
    .filter((m) => !m.cancelled && !confirmed(m, now))
    .sort((a, b) => a.starts - b.starts)
  const focus = board.detail && g.games.find((m) => m.id === board.detail && !m.cancelled)
  // The native demo downloads its fictional season once. Real squads load
  // pages of summaries and one private thread at a time.
  page = Math.min(page, Math.max(0, Math.ceil(done.length / pageSize) - 1))
  const { latest: finish, more } = rich ? catchUp(g, me, now) : { latest: undefined, more: 0 }
  const list = [...open, ...done.slice(page * pageSize, (page + 1) * pageSize)]
  if (finish && !list.includes(finish)) list.push(finish)
  if (focus && !list.includes(focus)) list.push(focus)
  const form = rich
    ? runBook(
        done,
        g.id === 'sample' ? list : focus ? [focus] : [],
        people.map((p) => p.id),
      )
    : undefined
  const matches = list.map((m) => {
    const accepted = confirmed(m, now),
      played = m.slots.includes(me),
      admin = g.owner === me,
      scored = !!m.score
    const canPick = admin || m.by === me
    const reserve = m.reserve
    const cup = m.cup ? g.cups.find((c) => c.id === m.cup) : undefined
    const competition = m === focus && !scored && m.paired && hasFour(m) && cup
    const manageCup = rich && admin && g.id !== 'sample' && m === focus && cup
    const { current: offer, next: start, waiting: queued, changeAt } = reserveTurn(m, now, me)
    const slotDay = (stamp?: number) => {
      if (stamp === undefined) return
      const day = localTime(stamp, m.timeZone).day
      if (day !== localTime(now, m.timeZone).day) return day
    }
    const pendingSub = pendingSwap(m, now)
    // Hints, never a reservation. The write still checks the current roster, permissions and Cup.
    let turnGuide, pairGuide
    if (m === focus && !scored && rich) {
      const ready = available(g, m)
      if (!m.slots.length && ready.length >= (m.secondCourt ? 8 : 4)) {
        const friendly = lineup(g, m, false, true, now)
        const pick = m.secondCourt ? friendly : lineup(g, m, false, false, now)
        turnGuide = {
          runs: rotation(g, m.starts)
            .filter((x) => ready.includes(x.id))
            .map(({ id, run }) => ({ id, run })),
          order: [...pick.four, ...pick.queue],
          friendly: [...friendly.four, ...friendly.queue],
          cup: pick.cup,
          reason: pick.reason,
        }
      }
      if (hasFour(m) && !m.paired) {
        const { chosen, options, sample } = pairEvidence(
          pairChoices(m.slots),
          done.filter((x) => x.starts < Math.min(m.starts, now)),
        )
        pairGuide = {
          chosen: { four: chosen.four, basis: chosen.basis },
          options: options.map(({ four, repeats }) => ({ four, repeats })),
          sample,
        }
      }
    }
    return {
      id: m.id,
      booker: m.by,
      turnGuide,
      pairGuide,
      secondCourt: m.secondCourt,
      related: m.session?.other,
      otherLabel: m.session?.label,
      starts: m.starts,
      date: pretty(m.day),
      day: m.day,
      cupPreview: competition ? cupStory(g, competition, now, undefined, m)?.preview : undefined,
      cupName: cup?.title,
      cupAction:
        manageCup && !scored && !m.session
          ? 'move'
          : manageCup && scored && hasFour(m)
            ? 'settle'
            : undefined,
      cupProposal: manageCup && scored && hasFour(m) ? m.review?.change?.score : undefined,
      cupDecisions: rich && m === focus ? cup?.decisions?.filter((d) => d.game === m.id) : undefined,
      cupOption:
        liveCup && !m.secondCourt && m.starts >= liveCup.at && !m.slots.length && !scored
          ? liveCup.title
          : undefined,
      time: m.time,
      minutes: m.minutes,
      venue: m.venue,
      link: m.link,
      court: m.court,
      sampleCourt: g.id === 'sample' && /^Court [1-4]$/.test(m.court) ? m.court.slice(-1) : undefined,
      zone: m.timeZone,
      status:
        admin && needsLineup(g, m, now)
          ? 'Who played?'
          : accepted
            ? 'Confirmed'
            : scored
              ? m.review?.change
                ? 'Correction'
                : 'In review'
              : m.paired
                ? m.starts <= now
                  ? 'Awaiting score'
                  : 'Teams locked'
                : hasFour(m)
                  ? 'Four locked'
                  : m.starts <= now
                    ? 'Started'
                    : 'Taking replies',
      reply: m.answers[me],
      available: available(g, m).length,
      replied: responded(g, m),
      answers: m.answers,
      paired: m.paired,
      slots: m.slots,
      waiting: m.waiting,
      departure: rich
        ? departure(m, me, now, m.session ? open.find((x) => x.id === m.session!.other) : undefined)
        : undefined,
      benchWatch:
        rich && (m === focus || g.id === 'sample')
          ? benchWatch(m, now, me, admin, g.settings.timeZone)
          : undefined,
      standby:
        !scored && !played && reserve && now < closes(m) && m.waiting.includes(me)
          ? {
              willing: reserve.willing.includes(me),
              missed: !!reserve.passed?.includes(me),
              shared: offer?.shared,
              queued,
              key: offer?.key,
              until: offer ? localTime(offer.until, m.timeZone).time : undefined,
              untilDay: slotDay(offer?.until),
              next: start ? localTime(start, m.timeZone).time : undefined,
              nextDay: slotDay(start),
              refresh: Math.min(closes(m), changeAt ?? closes(m)) - now,
            }
          : undefined,
      swap: pendingSub ?? (m.swap?.confirmedBy ? m.swap : undefined),
      canSwap: canSwap(m, now) && !pendingSub && (admin || played) && m.waiting.some((id) => id !== me),
      teamA: names(g, m.slots.slice(0, 2)),
      teamB: names(g, m.slots.slice(2)),
      bench: names(g, m.waiting, ', '),
      canAnswer: !scored && (m.starts > now || (!m.slots.length && now < m.starts + m.minutes * 60000)),
      canRecordLineup: needsLineup(g, m, now) ? admin : undefined,
      canLock:
        !scored &&
        !m.slots.length &&
        available(g, m).length >= (m.secondCourt ? 8 : 4) &&
        (canPick || m.answers[me] === true),
      canPair: !scored && hasFour(m) && !m.paired && (canPick || played),
      // A reserve who joined after the draw is not taking a rotation turn.
      // No other player's turn status or hidden calls go over the wire.
      onBench: rich && m.paired && !accepted ? m.rested.includes(me) : undefined,
      canPredict: !scored && hasFour(m) && m.paired && m.starts > now,
      prediction: m.predictions[me]?.sets,
      calls:
        (m === focus || (rich && g.id === 'sample')) && m.paired && !m.cancelled && !accepted
          ? (m.picked ?? Object.keys(m.predictions)).map((id) => ({
              id,
              sets: m.starts <= now || id === me ? m.predictions[id]?.sets : undefined,
            }))
          : undefined,
      runs: form?.byGame.get(m.id),
      series: m === focus || g.id === 'sample' ? seriesFor(m, done, now) : undefined,
      recap: m === focus || g.id === 'sample' ? recap(m, done, g.players, now) : undefined,
      canScore: !scored && hasFour(m) && played && m.paired && m.starts <= now,
      canReview: scored && !accepted && played && !!m.review,
      // Per-match votes are already visible on the web. Select the fields
      // explicitly so private reveal bookkeeping never enters the projection.
      scoreCheck:
        rich && m === focus && scored && m.review
          ? {
              by: m.review.by,
              at: m.review.at,
              approved: m.review.approved,
              due: accepted || m.review.change ? undefined : due(m),
              change: m.review.change
                ? {
                    by: m.review.change.by,
                    at: m.review.change.at,
                    approved: m.review.change.approved,
                    score: m.review.change.score,
                  }
                : undefined,
              acceptedAt: m.review.acceptedAt,
              settledByOrganiser: m.review.settledByOrganiser,
              ruling: m.review.ruling,
            }
          : undefined,
      // A replay is personal and read-only. Project one requested, confirmed
      // fixture, without marking it seen or adding every player's story to history.
      resultReplay:
        rich && m === focus && !m.imported && accepted && m.review && played && hasFour(m)
          ? { id: m.id, round: m.review.at, more: 0, ...finishStats(g, m, me, now) }
          : undefined,
      historical: rich && m === focus && m.imported ? true : undefined,
      round: round(m),
      score: m.score ? scoreLine(m.score) : '',
      rematch: accepted ? rematch(m, now).day : undefined,
      moment: accepted && m.score ? resultMoment(m.score) : undefined,
      sets: m.score?.sets,
      timed: m.score?.timed,
      tiebreak: m.score?.tiebreak,
      corrected: m.review?.change ? scoreLine(m.review.change.score) : '',
      approved: m.review?.approved.includes(me) ?? false,
      agreed: m.review?.change?.approved.includes(me) ?? false,
      confirmed: accepted,
      canExcuse:
        g.settings.chat &&
        lostMatch(m, me, now) &&
        !m.messages?.some((p) => p.excuse) &&
        !g.players.find((p) => p.id === me)?.limited,
      messages: (m.messages ?? []).map((v) => ({
        ...v,
        author: who(v.by),
        seenBy: people.filter((p) => p.id !== v.by && m.seen?.[p.id] === v.id).map((p) => p.id),
      })),
      lastSeen: m.seen?.[me],
      messageCount: m.messageCount ?? m.messages?.length ?? 0,
      // m comes from the viewer's filtered board. Old apps still consume
      // reactions and reaction. Only an open fixture needs the list of voters.
      reactionBy: rich && (m === focus || g.id === 'sample') ? m.reactions : undefined,
      reactions: Object.values(m.reactions),
      reaction: m.reactions[me],
      draws: m.records.map(cue),
    }
  })
  const stats = withStats ? insights(board, done, rows, pairs, cupId, rich) : undefined
  const goals = rich ? (stats?.badges ?? targets(g, me, now)) : undefined
  const pin = people.find((p) => p.id === me)?.pin
  const style = g.style
  return {
    id: g.id,
    editStamp: rich && g.owner === me ? (g.styleAt ?? 0) : undefined,
    look: style
      ? {
          palette: style.palette,
          badge: style.badge,
          lines: style.lines,
          greetings: style.greetings,
          calls: style.calls,
          clips: style.clips,
          soundName: style.soundName,
          stamp: g.styleAt,
        }
      : undefined,
    threadFeatures: 1,
    formWatch: form?.home,
    goal: goals ? nextTarget(goals, pin) : undefined,
    unlocks: goals?.filter((b) => b.earned).map(({ key, art, title }) => ({ key, art, title })),
    // Only the position and status the squad can see, in the same order as
    // the web app. Keep the older run field as-is for clients using it on Home.
    restOrder: rich
      ? rotation(g, open.find((m) => !m.slots.length && m.starts > now)?.starts).map(
          ({ id, run, last }) => ({ id, run, rested: !!last }),
        )
      : undefined,
    resultSearch: rich ? 1 : undefined,
    results: rich && withResults ? resultIndex(g, now) : undefined,
    season: rich && stats ? season(board, stats.badges) : undefined,
    name: g.name,
    me,
    nickname: fullName(g, me),
    courtName: people.find((p) => p.id === me)?.courtName,
    confirmCourtName: people.find((p) => p.id === me)?.confirmCourtName,
    wake: nextChange(g, now),
    admin: g.owner === me,
    owner: g.owner,
    now,
    revision,
    capacity: g.settings.capacity,
    hasBackup: board.hasBackup,
    // Same expiry as the web organiser. No link, name or secret in a club refresh.
    inviteUntil: g.owner === me ? (board.inviteUntil ?? 0) : undefined,
    recoveryReminder: g.owner === me ? board.recoveryReminder : undefined,
    reconnectUntil:
      rich && g.owner === me && g.id !== 'sample' ? (board.reconnectUntil ?? {}) : undefined,
    historyOpen: g.owner === me ? g.settings.history : undefined,
    operations: rich && g.owner === me ? operations(g, now, pending) : undefined,
    host: board.host,
    space: board.space,
    archiveBudget: board.archiveBudget,
    retainDays: g.retainDays,
    polls: openPolls(g, now),
    pollRange: pollRange(now, g.settings.timeZone),
    windows: openWindows(g, now).map((p) => {
      const { slots, unavailable, pending } = windowResults(g, p, now)
      return { ...p, slots, unavailable, pending }
    }),
    usageSharing: board.usageSharing,
    freeThrough: board.freeThrough,
    passes: board.passes,
    timeZone: g.settings.timeZone ?? 'Europe/London',
    venue: g.settings.venue,
    hasChat: g.settings.chat,
    canEnableChat: g.owner === me && !g.settings.chat,
    muted: people.find((p) => p.id === me)?.muteChat ?? false,
    concerns: g.concerns,
    allowPhotos: g.settings.photos,
    pending,
    devices,
    handover: board.handover,
    historyCount: done.length,
    page,
    matches,
    latestDraw: latestDraw?.id,
    finish: finish
      ? {
          id: finish.id,
          round: finish.review!.at,
          day: finish.day,
          more,
          ...finishStats(g, finish, me, now),
        }
      : undefined,
    // Clients on the home screen have not fetched the match's private thread.
    // Send just the signed selection's public fields for the simultaneous reveal.
    reveal: latestDraw && now - latestDraw.at < 8000 ? cue(latestDraw) : undefined,
    standings: rows.map(
      (
        {
          id,
          wins,
          losses,
          draws,
          total,
          rate,
          streak,
          peak,
          form,
          setsFor,
          setsAgainst,
          gamesFor,
          gamesAgainst,
        },
        i,
      ) => ({
        id,
        name: fullName(g, id),
        courtName: people.find((p) => p.id === id)?.courtName,
        photo: photos.get(id),
        blocked: people.find((p) => p.id === me)?.blocked?.includes(id) ?? false,
        limited: people.find((p) => p.id === id)?.limited,
        recentRate: comparison(rows[i]).recent,
        chosePhoto: people.find((p) => p.id === id)?.chosePhoto ?? false,
        avatarRGB: playerRGB(people.find((p) => p.id === id)?.colour),
        avatar: g.id === 'sample' ? people.find((p) => p.id === id)?.avatar : undefined,
        pin: people.find((p) => p.id === id)?.pin,
        alias: people.find((p) => p.id === id)?.alias,
        phrases: people.find((p) => p.id === id)?.phrases,
        wins,
        losses,
        draws,
        total,
        rate,
        streak,
        peak,
        form,
        setsFor,
        setsAgainst,
        gamesFor,
        gamesAgainst,
        run: turns.find((t) => t.id === id)?.run ?? 0,
      }),
    ),
    stats,
    pairs: pairs.map(({ id, partner, wins, total, rate }) => ({
      id,
      partner,
      name: names(g, [id, partner]),
      wins,
      total,
      rate,
    })),
    notices: g.notices.slice(0, rich ? 90 : 30).map((n) => ({
      id: n.id,
      at: n.at,
      game: n.game,
      windowId: n.windowId,
      title: n.title,
      body: n.body,
      copy: n.copy,
      read: n.read.includes(me),
    })),
  }
}
function demoOptions(query?: URLSearchParams) {
  const requested = query?.get('players') ?? ''
  // A six-person demo remains the default for clients without the size picker.
  const size = /^(?:[4-9]|1[0-6])$/.test(requested) ? Number(requested) : 6
  const cup = query?.get('cup')
  const format = cup === 'mini' || cup === 'full' ? cup : undefined
  const rounds = format ? Math.max(0, Math.min(48, parseInt(query?.get('rounds') ?? '0', 10) || 0)) : 0
  return { size, format, rounds } as const
}

// Only the public, synthetic response is shared. Keep at most eight combinations
// per process or Worker isolate. No URL, cookie or request object is retained.
const samples = new Map<string, string>()
let sampleMinute = -1

export async function demoResponse(rt: Pick<Runtime, 'store' | 'now' | 'ip'>, query: URLSearchParams) {
  const at = rt.now?.() ?? Date.now()
  const minute = Math.floor(at / 60_000)
  const bucket = 'demo:' + (await digest((rt.ip || 'local') + ':' + minute))
  if ((await rt.store.limit(bucket, at + 60_000, at)) > 60) {
    const limit = respond({ error: 'Lots of requests. Try again in a minute.' }, 429)
    limit.headers.set('Retry-After', String(60 - Math.floor((at % 60_000) / 1000)))
    return limit
  }
  if (sampleMinute !== minute) {
    samples.clear()
    sampleMinute = minute
  }
  const key = JSON.stringify(demoOptions(query))
  let sample = samples.get(key)
  if (!sample) {
    sample = JSON.stringify(demo(at, query))
    if (samples.size >= 8) samples.delete(samples.keys().next().value!)
    samples.set(key, sample)
  }
  return new Response(sample, { headers: { ...responseHeaders, 'Content-Type': 'application/json' } })
}

export function demo(at = Date.now(), query?: URLSearchParams) {
  const { size, format, rounds } = demoOptions(query)
  const sample = makeDemo(at, size)
  if (format) {
    change(
      sample.group,
      sample.me,
      { type: 'cup', format, title: format === 'mini' ? 'The Thursday Sprint' : 'The Thursday Cup' },
      at,
    )
    const length = cupLength(sample.group.cups[0])
    const count = Math.min(length, rounds)
    // Replay the same deterministic rounds as the sample advances. No storage.
    for (let i = 0; i < count; i++) simulateCup(sample.group, at)
  }
  sample.group = boardFor(sample.group, sample.me, at)
  // Include all 96 previous results plus up to 48 Cup matches in a 16-player Full Cup.
  return { club: { ...view(sample, 0, 144, true, true, true), demoSizes: true }, demo: true }
}
const session = /^[a-f0-9-]{36}\.[a-zA-Z0-9_-]{43}$/
export function nativeRequest(req: Request, rt: Runtime) {
  // Only the explicit native credential is accepted. Cookies sent by browsers
  // are never forwarded to an endpoint which returns a device credential.
  const u = new URL(req.url),
    platform = req.headers.get('X-Riot-Native')
  if (
    !['iOS', 'Android'].includes(platform ?? '') ||
    req.headers.get('Sec-Fetch-Site') === 'cross-site' ||
    (req.headers.has('Origin') && req.headers.get('Origin') !== u.origin)
  )
    return
  const keys = (req.headers.get('X-Riot-Devices') || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  if (keys.length > 16 || !keys.every((s) => session.test(s))) return
  const prefix = rt.secure ? '__Host-riot-' : 'riot-'
  const headers = new Headers({
    Origin: u.origin,
    'User-Agent': 'RiotNative/' + platform,
    'Accept-Language': (req.headers.get('Accept-Language') || '').slice(0, 2),
    'X-Riot': '1',
    Cookie: keys.map((k) => prefix + k.replace('.', '=')).join('; '),
  })
  if (req.method === 'POST') {
    if (req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return
    headers.set('content-type', 'application/json')
    const condition = req.headers.get('If-Match')
    if (condition !== null) headers.set('If-Match', condition)
  }
  return headers
}

export async function mobile(req: Request, rt: Runtime) {
  if (!['POST', 'GET'].includes(req.method)) return respond({ error: 'Use GET or POST.' }, 405)
  const url = new URL(req.url),
    headers = nativeRequest(req, rt)
  if (!headers) return respond({ error: 'Reopen the Padel Riot app.' }, 403)
  const platform = req.headers.get('X-Riot-Native') === 'iOS' ? 'iOS' : 'Android'
  rt = { ...rt, nativePlatform: platform }
  const u = new URL('/api/riot', url)
  u.searchParams.set('sync', '2')
  if (req.method === 'POST') {
    if (url.searchParams.has('kit')) u.searchParams.set('kit', url.searchParams.get('kit')!)
    const init: RequestInit & { duplex: 'half' } = {
      method: 'POST',
      headers,
      body: req.body,
      signal: req.signal,
      duplex: 'half',
    }
    const res = await handle(new Request(u, init), rt)
    const v = (await res.json()) as Reply
    const key = res.headers.get('Set-Cookie')?.match(/^(?:__Host-)?riot-([a-f0-9-]{36})=([\w-]{43});/)
    // The full board is fetched via GET after mutations, including activation.
    const { board, ...rest } = v
    return respond(
      { ...rest, device: key ? key[1] + '.' + key[2] : undefined, group: key?.[1] ?? board?.group.id },
      res.status,
    )
  }
  if (url.searchParams.has('kitAt')) {
    u.searchParams.set('group', url.searchParams.get('group') ?? '')
    u.searchParams.set('kitAt', url.searchParams.get('kitAt')!)
    return handle(new Request(u, { headers, signal: req.signal }), rt)
  }
  if (url.searchParams.has('audio')) {
    u.searchParams.set('group', url.searchParams.get('group') ?? '')
    u.searchParams.set('audio', url.searchParams.get('audio')!)
    return handle(new Request(u, { headers, signal: req.signal }), rt)
  }
  for (const param of ['group', 'focus', 'wait', 'rev', 'wake', 'stats'])
    if (url.searchParams.has(param)) u.searchParams.set(param, url.searchParams.get(param)!)
  const page = Math.max(0, Math.min(999, parseInt(url.searchParams.get('page') ?? '0', 10) || 0))
  return handle(new Request(u, { headers, signal: req.signal }), {
    ...rt,
    renderNative: async (board) =>
      respond({
        club: {
          nativeAlerts: !!rt.alerts?.available(platform),
          checkedPick: board.detail,
          checkedPicks: url.searchParams.get('lens') === '1' ? await checkPickChain(board) : undefined,
          ...view(
            board,
            page,
            24,
            url.searchParams.get('stats') === '1',
            url.searchParams.get('lens') === '1',
            url.searchParams.get('results') === '1',
            url.searchParams.get('cupView') ?? undefined,
          ),
        },
      }),
  })
}
