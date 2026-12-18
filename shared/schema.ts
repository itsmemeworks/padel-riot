import { z } from 'zod'
import { linkIsPlaytomic, MAX_PLAYERS, validZone } from './model.js'
const clean = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((v) => !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(v))
export const nickname = clean(22)
export const groupName = clean(42)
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
const booking = z
  .object({
    timeZone,
    later: z.boolean().optional(),
    day: z.string().regex(/^20\d\d-[01]\d-[0-3]\d$/),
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
    capacity: z.number().int().min(4).max(MAX_PLAYERS),
    venue: opt(80),
  })
  .strict()
export const createInput = z
  .object({ name: groupName, admin: nickname, settings, setup: z.string().max(180).optional() })
  .strict()
const historyEntry = z.object({ booking, slots: team, score }).strict()
const mode = z.enum(['rotation', 'lottery'])
const game = { game: id }
export const move = z.discriminatedUnion('type', [
  z.object({ type: z.literal('book'), booking }).strict(),
  z.object({ type: z.literal('edit'), ...game, booking }).strict(),
  z.object({ type: z.literal('remove'), ...game }).strict(),
  z.object({ type: z.literal('answer'), ...game, yes: z.boolean() }).strict(),
  z.object({ type: z.literal('lock'), ...game, mode, friendly: z.boolean() }).strict(),
  z.object({ type: z.literal('pair'), ...game, partner: id.optional() }).strict(),
  z
    .object({
      type: z.literal('predict'),
      ...game,
      sets: z.tuple([z.number().int().min(0).max(3), z.number().int().min(0).max(3)]),
    })
    .strict(),
  z.object({ type: z.literal('score'), ...game, score }).strict(),
  z.object({ type: z.literal('suggest'), ...game, score, round: z.number().int() }).strict(),
  z
    .object({ type: z.literal('approve'), ...game, change: z.boolean(), round: z.number().int() })
    .strict(),
  z.object({ type: z.literal('react'), ...game, emoji: z.string().max(24) }).strict(),
  z.object({ type: z.literal('post'), ...game, text: clean(300) }).strict(),
  z.object({ type: z.literal('erase'), ...game, message: id }).strict(),
  z.object({ type: z.literal('seen'), ...game, message: id }).strict(),
  z.object({ type: z.literal('history'), rows: z.array(historyEntry).min(1).max(100) }).strict(),
  z.object({ type: z.literal('cup'), title: groupName, format: z.enum(['mini', 'full']) }).strict(),
  z.object({ type: z.literal('closeCup'), cup: id }).strict(),
  z.object({ type: z.literal('prefs'), name: groupName, settings }).strict(),
  z.object({ type: z.literal('order'), order: z.array(id).min(1).max(MAX_PLAYERS) }).strict(),
  z
    .object({
      type: z.literal('profile'),
      name: nickname,
      alias: opt(10).refine((s) => s.split(/\s+/).length <= 2),
      photo: z
        .string()
        .max(41000)
        .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
        .or(z.literal(''))
        .optional(),
    })
    .strict(),
  z.object({ type: z.literal('retire'), player: id }).strict(),
  z.object({ type: z.literal('read') }).strict(),
])
export type Action = z.infer<typeof move>
export type Setup = z.infer<typeof createInput>
export type HistoryEntry = z.infer<typeof historyEntry>
