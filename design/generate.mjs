// Writes everything in this folder that's made from something else: the token files, the tables in
// README.md, and SCREENS.md and JOURNEYS.md. `--check` writes nothing and fails if anything is stale.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { esbuild, here, options } from './build.mjs'
import { COLOUR, GLASS, MOMENT, RADIUS, ROLE, SPACE, TYPE } from './tokens/source.mjs'
import { files as tokenFiles } from './tokens/write.mjs'

const LIVE = 'https://itsmemeworks.github.io/padel-riot/design/'
const cell = (value) => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.map(cell).join(' | ')} |`).join('\n')
/** Some lines end with a full stop already. */
const stop = (text) => (/[.!?…”]$/.test(text) ? text : text + '.')
const open = (id, state) =>
  `${LIVE}#s/${encodeURIComponent(id)}${state ? `?state=${encodeURIComponent(state)}` : ''}`

/** The screens are React, so bundle them once and read the data. */
async function load() {
  const dir = mkdtempSync(join(tmpdir(), 'riot-design-'))
  try {
    const file = join(dir, 'data.mjs')
    await esbuild.build({
      ...options,
      stdin: {
        contents: `export { SECTIONS } from './page/sections'; export { arrange } from './page/order.mjs'
export { LIMITS, NICK } from './rules/limits'; export { MARK, UNDER } from './rules/glass'; export { ACCESS } from './rules/access'; export { MOTION, RULES } from './rules/motion'`,
        resolveDir: here,
      },
      format: 'esm',
      outfile: file,
    })
    return await import(pathToFileURL(file).href)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export async function generate() {
  const { SECTIONS, arrange, LIMITS, NICK, MOTION, RULES, UNDER, MARK, ACCESS } = await load()
  const screens = arrange(SECTIONS)
  const journeys = SECTIONS.flatMap((section) => section.journeys ?? [])
  const known = new Map(screens.map((screen) => [screen.id, screen]))
  const out = new Map(Object.entries(tokenFiles()).map(([name, text]) => ['tokens/' + name, text]))

  const blocks = {
    counts: `${screens.length} screens, ${screens.reduce((sum, x) => sum + (x.states?.length || 1), 0)} states and ${journeys.length} journeys.`,
    moments: table(
      ['When', 'Sky by day', 'Headline by night', 'Court by day', 'Court by night'],
      MOMENT.map(([, when, sky, tone, day, night]) => [when, sky, tone, day || 'none', night || 'none']),
    ),
    roles: table(
      ['For', 'Plain page, day', 'Coloured page, day', 'Night'],
      Object.entries(ROLE).map(([role, values]) => [
        `\`${role}\``,
        ...values.map((v) =>
          v === '(moment)'
            ? 'the colour of the moment'
            : COLOUR[v]
              ? `${v} \`${COLOUR[v]}\``
              : `\`${v}\``,
        ),
      ]),
    ),
    type: table(
      ['Name', 'Font', 'Phone', 'Tablet', 'Wide', 'Line', 'Weight', 'For'],
      TYPE.map(([name, font, sizes, line, weight, use]) => [name, font, ...sizes, line, weight, use]),
    ),
    space: `Space: ${SPACE.join(', ')}. Corners: ${Object.entries(RADIUS)
      .map(([name, size]) => `${name} ${size}`)
      .join(', ')}.`,
    glass: table(
      ['Part', 'Value'],
      [
        ['Blur', `${GLASS.blur} points, colours ${GLASS.saturate} times stronger`],
        ['Line along the bottom', `1 pixel, \`ink\` at ${GLASS.line * 100}%`],
        ['Arrives over', `the first ${GLASS.over} points of scrolling, tied to the thumb`],
        [
          '`sky` in the glass by day',
          MOMENT.map(([id]) => `${id} ${Math.round(GLASS.tint[id] * 100)}%`).join(', '),
        ],
        ['`sky` in the glass at night', `${Math.round(GLASS.tint.night * 100)}%`],
        [
          'When it can’t blur, or can’t keep up',
          `${Math.round(GLASS.solid * 100)}%, with the same line`,
        ],
        ['Less transparency', 'solid `sky`, with the same line'],
        ['More contrast', `solid \`sky\`, with the line at ${Math.round(GLASS.strong * 100)}%`],
      ],
    ),
    under: [
      table(['When', 'What happens', 'iPhone and iPad', 'Android'], UNDER),
      `**Fast enough to blur?** ${MARK}`,
    ].join('\n\n'),
    access: ACCESS.map(([what, rule]) => `- **${stop(what)}** ${rule}`).join('\n'),
    names: NICK.map(([what, rule]) => `- **${stop(what)}** ${rule}`).join('\n'),
    limits: table(
      ['What', 'Limit', 'What people see'],
      LIMITS.map(([what, limit, see, tag]) => [what, tag ? `${limit} (${tag})` : limit, see]),
    ),
    motion: [
      RULES.map(([name, rule]) => `- **${stop(name)}** ${rule}`).join('\n'),
      table(
        ['Movement', 'When', 'What happens', 'Time in ms', 'With reduced motion'],
        MOTION.map((m) => [m.name, m.when, m.what, m.ms, m.still]),
      ),
    ].join('\n\n'),
  }
  let readme = readFileSync(join(here, 'README.md'), 'utf8')
  for (const [name, text] of Object.entries(blocks)) {
    const pattern = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`)
    if (!pattern.test(readme)) throw new Error('README.md has no place for ' + name)
    readme = readme.replace(pattern, (_, start, end) => `${start}\n\n${text}\n\n${end}`)
  }
  out.set('README.md', readme)

  const made = '<!-- Made by `npm run design`. Change the screens in design/src/screens instead. -->'
  const parts = [...new Set(screens.map((screen) => screen.section))]
  const status = { proposed: ' (Proposed: don’t build it yet)', new: ' (New)' }
  out.set(
    'SCREENS.md',
    [
      made,
      '# Every screen',
      `${blocks.counts} [See them all live](${LIVE}#screens).`,
      ...parts.flatMap((part) => [
        `## ${part}`,
        ...screens
          .filter((screen) => screen.section === part)
          .map((screen) =>
            [
              `### ${screen.title}${status[screen.status] ?? ''}`,
              `[\`${screen.id}\`](${open(screen.id)})${screen.only ? `, ${screen.only.map((p) => ({ ios: 'iOS', android: 'Android', web: 'web' })[p]).join(' and ')} only` : ''}`,
              screen.why,
              screen.states?.length > 1 &&
                `States: ${screen.states.map((state) => `[${state.name}](${open(screen.id, state.id)})`).join(', ')}.`,
              screen.build.all && `**Everywhere.** ${screen.build.all}`,
              screen.build.web && `**Web.** ${screen.build.web}`,
              screen.motion?.length && `**Movement.** ${screen.motion.join(', ')}.`,
            ]
              .filter(Boolean)
              .join('\n\n'),
          ),
      ]),
    ].join('\n\n') + '\n',
  )
  const step = (s) => `[${known.get(s.screen)?.title ?? s.screen}](${open(s.screen, s.state)})`
  for (const j of journeys)
    for (const s of [...j.steps, ...(j.edges ?? [])])
      if (!known.has(s.screen)) throw new Error(`${j.id} goes to ${s.screen}, which isn’t drawn`)
  out.set(
    'JOURNEYS.md',
    [
      made,
      '# Every journey',
      `[Walk through them live](${LIVE}#journeys).`,
      ...journeys.map((j) =>
        [
          `## ${j.title}`,
          `${stop(j.who)} ${stop(j.goal)}`,
          j.steps.map((s, i) => `${i + 1}. ${stop(s.does)} ${step(s)}`).join('\n'),
          j.edges?.length &&
            `When it doesn’t go to plan:\n\n${j.edges.map((s) => `- **${stop(s.when)}** ${stop(s.then)} ${step(s)}`).join('\n')}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      ),
    ].join('\n\n') + '\n',
  )
  for (const [name, text] of out)
    if (/\.(md|json|css)$/.test(name)) {
      const filepath = join(here, name)
      out.set(name, await format(text, { ...(await resolveConfig(filepath)), filepath }))
    }
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stale = []
  for (const [name, text] of await generate()) {
    const file = join(here, name)
    let now = ''
    try {
      now = readFileSync(file, 'utf8')
    } catch {
      // A new file.
    }
    if (now === text) continue
    stale.push(name)
    if (!process.argv.includes('--check')) writeFileSync(file, text)
  }
  if (stale.length && process.argv.includes('--check')) {
    console.error('Run `npm run design`. Out of date: ' + stale.join(', '))
    process.exit(1)
  }
  console.log(stale.length ? 'Updated ' + stale.join(', ') : 'The design files are up to date.')
}
