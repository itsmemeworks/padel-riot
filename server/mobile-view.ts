// A projection of the viewer's filtered board. Keep it independent of
// storage, credentials and transport so a local example can use it too.
import { operations } from '../shared/run-club.js'
import { lostMatch } from '../shared/excuses.js'
import { playerRGB } from '../shared/avatars.js'
import { catchUp, finishStats, homeChampion } from '../shared/finish.js'
import { resultIndex } from '../shared/results.js'
import { runBook } from '../shared/runs.js'
import { season } from './season.js'
import { nextTarget } from '../shared/badges.js'
import { targets } from '../shared/stats.js'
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
  type Cup,
  type Game,
} from '../shared/model.js'
import { nextChange } from '../shared/clock.js'
import { round } from '../shared/play.js'
import { pairEvidence } from '../shared/draw-options.js'
import { lineup, pairs as pairChoices, rotation, currentCup, needsLineup } from '../shared/rotation.js'
import { leaderboard } from '../shared/stats.js'
import { pairTable } from '../shared/season.js'
import { openWindows, windowResults, pollRange } from '../shared/windows.js'
import { openPolls, rematch } from '../shared/schedule.js'
import { benchWatch, canSwap, closes, departure, pendingSwap, reserveTurn } from '../shared/standby.js'
import { localTime } from '../shared/time.js'
import { resultMoment } from '../shared/moments.js'
import { smallFrame } from '../shared/identity.js'
import { seriesFor, recap, comparison } from '../shared/match-story.js'
import { cupVoid } from '../shared/cup-desk.js'
import { cupStory } from '../shared/cup-race.js'
import { insights } from './insights.js'

export function view(
  board: Board,
  page = 0,
  pageSize = 24,
  withStats = false,
  rich = false,
  withResults = false,
  cupId?: string,
  deviceDemo = false,
) {
  const { group: g, me, now, revision, pending, devices, latestDraw } = board
  const who = (id: string) => name(g, id)
  const cupFor = (m?: Game) => (m?.cup ? g.cups.find((c) => c.id === m.cup) : undefined)
  const outside = (queue: string[], cup?: Cup) =>
    rich && cup ? queue.filter((id) => !cup.roster.includes(id)) : undefined
  const cue = (r: NonNullable<Board['latestDraw']>, cup?: Cup) => ({
    id: r.id,
    game: r.game,
    actor: r.actor,
    kind: r.kind,
    by: who(r.actor),
    at: r.at,
    players: names(g, r.four, ', '),
    four: r.four,
    queue: r.queue,
    // Project the reason from this fixture's Cup. Keep the signed record intact.
    outsideCup: r.kind === 'rotation' || r.kind === 'lottery' ? outside(r.queue, cup) : undefined,
    eligible: r.eligible,
    companion: r.companion,
    mixRound: r.mix ? (r.mix.serial % 14) + 1 : undefined,
    basis: r.basis,
  })
  const done = history(g, now),
    people = active(g)
  const rows = leaderboard(people, done)
  const meetings = pairTable(people, done, withStats)
  const photos = new Map(
    people.map((p) => [p.id, g.settings.photos && p.photo && smallFrame(p.photo) ? p.photo : undefined]),
  )
  const turns = rotation(g, now)
  const liveCup = currentCup(g, now)
  const open = g.games
    .filter((m) => !m.cancelled && !confirmed(m, now))
    .sort((a, b) => a.starts - b.starts)
  const next = open.find((m) => !m.slots.length && m.starts > now)
  // Only a locked four between these cutoffs can change the next turn.
  // Without an open booking the forecast includes every later reservation.
  const until = next?.starts ?? Infinity
  const ordered = !rich
    ? undefined
    : g.games.some((m) => m.starts >= now && m.starts < until && !m.cancelled && hasFour(m))
      ? rotation(g, until)
      : turns
  const optionsFor = (m: Game) => {
    const friendly = lineup(g, m, false, true, now)
    const pick = m.secondCourt ? friendly : lineup(g, m, false, false, now)
    const outsideCup =
      pick.cup && liveCup ? pick.eligible.filter((id) => !liveCup.roster.includes(id)) : undefined
    return { friendly, pick, outsideCup }
  }
  // An active Cup can move someone to the queue even on their first
  // appearance. Show the specific reason separately from the rest count.
  const nextOptions =
    rich &&
    next &&
    !next.secondCourt &&
    liveCup &&
    next.starts >= liveCup.at &&
    available(g, next).length > 4
      ? optionsFor(next)
      : undefined
  const restGuide =
    next && liveCup && nextOptions?.pick.cup
      ? {
          game: next.id,
          cup: nextOptions.pick.cup,
          title: liveCup.title,
          queue: nextOptions.pick.queue,
          friendly: nextOptions.friendly.queue,
          outsideCup: nextOptions.outsideCup ?? [],
        }
      : undefined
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
    // The bundled practice squad never fetches a fixture on navigation.
    // The request handlers only expand a single explicitly focused match.
    const detailed = m === focus || (deviceDemo && g.id === 'sample')
    const canPick = admin || m.by === me
    const pendingReview = rich && scored && !accepted && played ? m.review : undefined
    const reserve = m.reserve
    const cup = cupFor(m)
    const competition = detailed && !scored && m.paired && hasFour(m) && cup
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
    if (detailed && !scored && rich) {
      const ready = available(g, m)
      if (!m.slots.length && ready.length >= (m.secondCourt ? 8 : 4)) {
        const { friendly, pick, outsideCup } = m === next && nextOptions ? nextOptions : optionsFor(m)
        turnGuide = {
          outsideCup,
          runs: (m === next && ordered ? ordered : rotation(g, m.starts))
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
      cupVoid: manageCup && scored && hasFour(m) ? cupVoid(m, now, cup !== liveCup) : undefined,
      cupProposal: manageCup && scored && hasFour(m) ? m.review?.change?.score : undefined,
      cupDecisions: rich && detailed ? cup?.decisions?.filter((d) => d.game === m.id) : undefined,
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
      // A player who joined the queue later did not take a rest in the draw.
      outsideCup:
        rich && cup
          ? outside(
              m.waiting.filter((id) => m.rested.includes(id)),
              cup,
            )
          : undefined,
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
      onBench: rich && m.slots.length && !accepted ? m.rested.includes(me) : undefined,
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
      // Home needs the remaining voters, even before this player opens the match.
      // Someone who backed either score has responded. A retired player cannot.
      reviewWaiting: pendingReview
        ? m.slots.filter(
            (id) =>
              !pendingReview.approved.includes(id) &&
              !pendingReview.change?.approved.includes(id) &&
              people.some((p) => p.id === id),
          )
        : undefined,
      // Per-match votes are already visible on the web. Select the fields
      // explicitly so private reveal bookkeeping never enters the projection.
      scoreCheck:
        rich && detailed && scored && m.review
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
        rich && detailed && !m.imported && accepted && m.review && played && hasFour(m)
          ? { id: m.id, round: m.review.at, more: 0, ...finishStats(g, m, me, now) }
          : undefined,
      historical: rich && detailed && m.imported ? true : undefined,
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
      drawPreview:
        rich && m.drawPreview
          ? { ...m.drawPreview, by: who(m.drawPreview.actor) }
          : rich
            ? m.drawPreview
            : undefined,
      draws: m.records.map((r) => cue(r, cup)),
    }
  })
  const stats = withStats ? insights(board, done, rows, meetings, cupId, rich) : undefined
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
    restOrder: ordered?.map(({ id, run, last }) => ({ id, run, rested: !!last })),
    restGuide,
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
    freeEnded: rich ? board.freeEnded : undefined,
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
    champion: rich ? homeChampion(g, now) : undefined,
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
    reveal:
      latestDraw && now - latestDraw.at < 8000
        ? cue(latestDraw, cupFor(g.games.find((m) => m.id === latestDraw.game)))
        : undefined,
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
    pairs: meetings.pairs.map(({ id, partner, wins, total, rate }) => ({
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
      cup: rich ? n.cup : undefined,
      report: rich && g.owner === me ? n.report : undefined,
      windowId: n.windowId,
      title: n.title,
      body: n.body,
      copy: n.copy,
      read: n.read.includes(me),
    })),
  }
}
