import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
// @ts-expect-error The design folder is plain JavaScript.
import { generate } from '../design/generate.mjs'
// @ts-expect-error The design folder is plain JavaScript.
import { COLOUR, MOMENT, ROLE, TYPE, hex, ratio } from '../design/tokens/source.mjs'
import { LIMITS } from '../design/rules/limits'
import { call, groupName, nickname } from '../shared/identity'
import { paint } from '../src/design'

const read = (file: string) => readFileSync(file, 'utf8')
const walk = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)],
  )

test('the token files, tables and screen lists match the design they’re made from', async () => {
  const stale: string[] = []
  for (const [name, text] of (await generate()) as Map<string, string>)
    if (read('design/' + name) !== text) stale.push(name)
  deepStrictEqual(stale, [], 'Run npm run design')
})

test('text and outlines stand out in all three settings', () => {
  const faint: string[] = []
  const pairs = [
    ['ink', 'sky', 4.5],
    ['inkQuiet', 'sky', 4.5],
    ['headline', 'sky', 3],
    ['onPanel', 'panel', 4.5],
    ['onPanelQuiet', 'panel', 4.5],
    ['onPanel', 'raise', 4.5],
    ['onGo', 'go', 4.5],
    ['link', 'panel', 4.5],
    ['good', 'panel', 4.5],
    ['bad', 'panel', 4.5],
    ['edge', 'panel', 3],
  ] as const
  const roles = ROLE as Record<string, string[]>
  // The court and the team draw are dark by day, so they use light words.
  const skies = MOMENT.filter(([id]: string[]) => !['court', 'draw'].includes(id!))
  for (const [index, setting] of ['page', 'moment', 'night'].entries())
    for (const [front, back, least] of pairs)
      for (const [id, , day, night] of skies) {
        const value = (role: string) => {
          const token = roles[role]![index]!
          return hex(token === '(moment)' ? (role === 'headline' ? night : day) : token)
        }
        const found = ratio(value(front), value(back))
        if (found < least) faint.push(`${front} on ${back}, ${setting} ${id}: ${found.toFixed(2)}`)
      }
  deepStrictEqual([...new Set(faint)], [])
  for (const [name, , sizes] of TYPE) ok(Math.min(...sizes) >= 12, name + ' is too small')
})

test('the limits in the design are the ones the server uses', () => {
  const said = (what: string) =>
    LIMITS.find(([name]) => name === what)![1]
      .match(/\d+/g)!
      .map(Number)
  const holds = (schema: { safeParse(value: string): { success: boolean } }, most: number) => {
    equal(schema.safeParse('a'.repeat(most)).success, true)
    equal(schema.safeParse('a'.repeat(most + 1)).success, false)
  }
  holds(nickname, said('Full name')[0]!)
  holds(groupName, said('Squad name')[0]!)
  holds(call, said('Phrase')[0]!)
  equal(call.safeParse('a b').success, true)
  equal(call.safeParse('a b c').success, false)
  const schema = read('shared/schema.ts')
  const [club, court] = said('Club, court')
  ok(schema.includes(`venue: clean(${club})`))
  ok(schema.includes(`secondCourt: clean(${court})`))
  ok(schema.includes(`text: clean(${said('Message')[0]})`))
})

test('the app only gains colours that are in the design', () => {
  // The app’s colours from before this design. Take one out when nothing uses it. Never add one.
  const before = new Set<string>([
    '#7440ee',
    '#080e32',
    '#000000',
    '#161e50',
    '#222c5b',
    '#2b376b',
    '#354174',
    '#a7b3de',
    '#a9bdff',
    '#edf0ff',
    '#e3e8ff',
    '#d9def5',
    '#566488',
  ])
  const design = new Set(
    Object.values(COLOUR as Record<string, string>).concat(
      Object.values(ROLE as Record<string, string[]>).flat(),
    ),
  )
  deepStrictEqual(
    [...new Set(Object.values(paint))].filter((colour) => !design.has(colour) && !before.has(colour)),
    [],
  )
  deepStrictEqual(
    [...before].filter((colour) => !Object.values(paint).includes(colour as never)),
    [],
    'These are gone from the app, so take them out of the list',
  )
})

test('the design has no gradients and keeps private notes out', () => {
  const files = ['design/src', 'design/page', 'design/rules'].flatMap(walk)
  for (const file of files.filter((name) => /\.(tsx?|css)$/.test(name))) {
    const text = read(file)
    // These three draw stripes, a ticket’s cut-outs and a swatch with hard edges. None of them blend.
    const hard = [
      'design/src/screens/numbers.tsx',
      'design/src/screens/system.tsx',
      'design/page/system.tsx',
    ]
    if (!hard.includes(file))
      ok(!/(?:linear|radial|conic)-gradient\(/.test(text), 'No gradients: ' + file)
    ok(!/\b[A-Z]\w*\.(?:swift|kt)\b/.test(text), 'Keep native app notes with the native apps: ' + file)
  }
})
