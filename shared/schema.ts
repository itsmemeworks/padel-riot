import { courtName } from './court-name.js'
import { validPin } from './badges.js'
import { z } from 'zod'
import { linkIsPlaytomic, MAX_PLAYERS, validZone } from './model.js'
import {
  call,
  extraPhrases,
  tidyPhrase,
  clean,
  groupName,
  nickname,
  jpeg,
  smallFrame,
  kitRule,
} from './identity.js'
export { groupName, nickname } from './identity.js'
export const id = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-zA-Z0-9-]+$/)
const team = z.array(id).length(4)
const scoreNum = z.number().int().min(0).max(99)
const score = z
  .object({
    sets: z
      .array(z.tuple([scoreNum, scoreNum]))
      .min(1)
      .max(3),
    tiebreak: z.boolean(),
    timed: z.boolean(),
  })
  .strict()
const opt = (n: number) => z.union([z.literal(''), clean(n)])
const timeZone = z.string().max(64).refine(validZone).optional()
const calendarDay = z.string().regex(/^20\d\d-[01]\d-[0-3]\d$/)
const windowSlot = z.string().regex(/^20\d\d-[01]\d-[0-3]\d-(am|pm|eve)$/)
const times = z.array(windowSlot).max(93)
const booking = z
  .object({
    timeZone,
    later: z.boolean().optional(),
    day: calendarDay,
    time: z.string().regex(/^[0-2]\d:[0-5]\d$/),
    minutes: z.number().int().min(15).max(300),
    venue: clean(80),
    court: opt(30),
    link: z
      .string()
      .max(1024)
      .refine((t) => !t || linkIsPlaytomic(t)),
  })
  .strict()
export const settings = z
  .object({
    timeZone,
    history: z.boolean(),
    chat: z.boolean(),
    photos: z.boolean(),
    capacity: z.union([z.literal(0), z.number().int().min(4).max(MAX_PLAYERS)]),
    venue: opt(80),
  })
  .strict()
export const createInput = z
  .object({
    name: groupName,
    admin: nickname,
    courtName: courtName.optional(),
    settings,
    photo: jpeg.refine(smallFrame).optional(),
    setup: z.string().max(180).optional(),
  })
  .strict()
// A historical score may have no recorded venue. A new booking still
// needs a place for players to meet.
const historyEntry = z
  .object({ booking: booking.extend({ venue: opt(80) }), slots: team, score })
  .strict()
const mode = z.enum(['rotation', 'lottery', 'mix'])
const game = { game: id }
export const move = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('pinBadge'),
      key: z
        .string()
        .max(34)
        .refine((k) => k === '' || validPin(k)),
    })
    .strict(),
  z
    .object({
      type: z.literal('book'),
      booking,
      poll: id.optional(),
      slot: windowSlot.optional(),
      secondCourt: clean(30).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('findGame'),
      from: calendarDay,
      to: calendarDay,
      choices: times.optional(),
    })
    .strict(),
  z
    .object({ type: z.literal('windowVote'), poll: id, choices: times, previous: times.nullable() })
    .strict(),
  z.object({ type: z.literal('ask'), booking }).strict(),
  z.object({ type: z.literal('vote'), poll: id, yes: z.boolean() }).strict(),
  z.object({ type: z.literal('closePoll'), poll: id }).strict(),
  z.object({ type: z.literal('edit'), ...game, booking, secondCourt: opt(30).optional() }).strict(),
  z.object({ type: z.literal('remove'), ...game }).strict(),
  z.object({ type: z.literal('answer'), ...game, yes: z.boolean() }).strict(),
  z
    .object({
      type: z.literal('lock'),
      ...game,
      mode,
      friendly: z.boolean(),
      cutoff: z.union([z.literal(0), z.literal(30), z.literal(60)]).optional(),
    })
    .strict(),
  z.object({ type: z.literal('standby'), ...game, willing: z.boolean() }).strict(),
  z.object({ type: z.literal('acceptReserve'), ...game, offer: id }).strict(),
  z
    .object({
      type: z.literal('swap'),
      ...game,
      seat: z.number().int().min(0).max(3),
      to: id,
      reason: z.enum(['absent', 'injury', 'delay']),
    })
    .strict(),
  z.object({ type: z.literal('confirmSwap'), ...game, request: id, accept: z.boolean() }).strict(),
  z
    .object({
      type: z.literal('pair'),
      ...game,
      mode: z.literal('closer').optional(),
      partner: id.optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('predict'),
      ...game,
      sets: z.tuple([z.number().int().min(0).max(3), z.number().int().min(0).max(3)]),
    })
    .strict(),
  z
    .object({ type: z.literal('played'), ...game, slots: z.union([team, z.array(id).length(8)]) })
    .strict(),
  z.object({ type: z.literal('score'), ...game, score, slots: team.optional() }).strict(),
  z
    .object({ type: z.literal('resolveCup'), ...game, score: score.nullable(), round: z.number().int() })
    .strict(),
  z.object({ type: z.literal('resolveFriendly'), ...game, score, round: z.number().int() }).strict(),
  z.object({ type: z.literal('revealResult'), ...game, round: z.number().int() }).strict(),
  z.object({ type: z.literal('suggest'), ...game, score, round: z.number().int() }).strict(),
  z
    .object({ type: z.literal('approve'), ...game, change: z.boolean(), round: z.number().int() })
    .strict(),
  z
    .object({ type: z.literal('react'), ...game, message: id.optional(), emoji: z.string().max(24) })
    .strict(),
  z
    .object({
      type: z.literal('post'),
      ...game,
      text: clean(300),
      replyTo: id.optional(),
      excuse: z.literal(true).optional(),
    })
    .strict(),
  z.object({ type: z.literal('erase'), ...game, message: id }).strict(),
  z.object({ type: z.literal('block'), player: id, blocked: z.boolean() }).strict(),
  z.object({ type: z.literal('muteChat'), muted: z.boolean() }).strict(),
  z.object({ type: z.literal('reportMember'), player: id, kind: z.enum(['photo', 'profile']) }).strict(),
  z.object({ type: z.literal('reportPost'), ...game, message: id }).strict(),
  z.object({ type: z.literal('restrict'), player: id, limited: z.boolean() }).strict(),
  z.object({ type: z.literal('hidePhoto'), player: id }).strict(),
  z.object({ type: z.literal('resolveReport'), id }).strict(),
  z.object({ type: z.literal('seen'), ...game, message: id }).strict(),
  z.object({ type: z.literal('history'), rows: z.array(historyEntry).min(1).max(100) }).strict(),
  z.object({ type: z.literal('cup'), title: groupName, format: z.enum(['mini', 'full']) }).strict(),
  z.object({ type: z.literal('closeCup'), cup: id }).strict(),
  z
    .object({
      type: z.literal('style'),
      kit: kitRule.nullable(),
      stamp: z.number().int().nonnegative(),
      original: groupName,
    })
    .strict(),
  z.object({ type: z.literal('enableChat') }).strict(),
  z.object({ type: z.literal('prefs'), name: groupName, settings }).strict(),
  z.object({ type: z.literal('order'), order: z.array(id).min(1) }).strict(),
  z
    .object({
      type: z.literal('profile'),
      before: z
        .object({ name: nickname, courtName: courtName.optional(), alias: opt(10).optional() })
        .strict()
        .optional(),
      name: nickname,
      courtName: courtName.optional(),
      alias: opt(10).refine((s) => s.split(/\s+/).length <= 2),
      phrases: z
        .object({
          before: z.array(z.string().max(10)).max(extraPhrases + 1),
          values: z.array(z.string().max(64).transform(tidyPhrase).pipe(call)).max(extraPhrases),
        })
        .strict()
        .optional(),
      photo: jpeg.or(z.literal('')).optional(),
    })
    .strict(),
  z.object({ type: z.literal('starter'), player: id, photo: jpeg.refine(smallFrame) }).strict(),
  z.object({ type: z.literal('retire'), player: id }).strict(),
  z.object({ type: z.literal('read') }).strict(),
])
export type Action = z.infer<typeof move>
export type Setup = z.infer<typeof createInput>
export type HistoryEntry = z.infer<typeof historyEntry>
