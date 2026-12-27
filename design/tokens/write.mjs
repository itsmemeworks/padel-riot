import { COLOUR, ROLE, MOMENT, TYPE, SPACE, RADIUS, TIME, EASE, GLASS, hex } from './source.mjs'
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()),
  pc = (v) => Math.round(v * 100) + '%',
  up = (s) => s[0].toUpperCase() + s.slice(1)
/** Each token file by name, with the same values for CSS, Swift and Kotlin. */
export function files() {
  const out = {}
  const solid = Object.entries(ROLE),
    val = (r, i) => (ROLE[r][i].startsWith('(') ? (r === 'sky' ? null : hex('chalk')) : hex(ROLE[r][i]))
  out['tokens.json'] = JSON.stringify(
    {
      note: 'Generated. Same values as tokens.css, PadelTokens.swift and PadelTokens.kt.',
      colour: COLOUR,
      roles: Object.fromEntries(
        solid.map(([k, v]) => [k, { dayPage: v[0], dayMoment: v[1], night: v[2] }]),
      ),
      moments: MOMENT.map(([id, when, sky, tone, turfDay, turfNight]) => ({
        id,
        when,
        skyByDay: sky,
        headlineByNight: tone,
        turfDay,
        turfNight,
      })),
      type: TYPE.map(([name, family, [phone, tablet, wide], line, weight, use]) => ({
        name,
        family,
        phone,
        tablet,
        wide,
        line,
        weight,
        use,
      })),
      space: SPACE,
      radius: RADIUS,
      glass: GLASS,
      timeMs: TIME,
      ease: EASE,
    },
    null,
    1,
  )
  const block = (i) =>
    solid
      .map(([k]) => val(k, i) && `  --pr-${kebab(k)}: ${val(k, i)};`)
      .filter(Boolean)
      .join('\n')
  out['tokens.css'] = `/* Generated from the Padel Riot app design system. */\n:root {\n${Object.entries(
    COLOUR,
  )
    .map(([k, v]) => `  --pr-c-${kebab(k)}: ${v};`)
    .join('\n')}\n${SPACE.map((s, i) => `  --pr-space-${i + 1}: ${s}px;`).join('\n')}\n${Object.entries(
    RADIUS,
  )
    .map(([k, v]) => `  --pr-radius-${k}: ${v}px;`)
    .join('\n')}\n${Object.entries(TIME)
    .map(([k, v]) => `  --pr-time-${k}: ${v}ms;`)
    .join('\n')}\n${Object.entries(EASE)
    .map(([k, v]) => `  --pr-ease-${k}: cubic-bezier(${v});`)
    .join(
      '\n',
    )}\n  --pr-glass-blur: ${GLASS.blur}px;\n  --pr-glass-saturate: ${GLASS.saturate};\n  --pr-glass-line: ${pc(GLASS.line)};\n  --pr-glass-line-strong: ${pc(GLASS.strong)};\n  --pr-glass-solid: ${pc(GLASS.solid)};\n  --pr-glass-over: ${GLASS.over}px;\n}\n/* Put data-theme="day|night" on the root and data-moment on the page. "work" is the plain surface. */\n[data-theme=day] {\n${block(0)}\n  --pr-sky: var(--pr-c-chalk);\n}\n[data-theme=day] [data-moment]:where(:not([data-moment=work])) {\n${block(1)}\n}\n[data-theme=night], [data-theme=night] [data-moment] {\n${block(2)}\n}\n${MOMENT.map(([id, , sky, tone]) => `[data-theme=day] [data-moment=${id}] { --pr-sky: ${hex(sky)}; --pr-glass-tint: ${pc(GLASS.tint[id])}; }${['court', 'draw'].includes(id) ? ` [data-theme=day] [data-moment=${id}] { --pr-ink: #f5f6ff; --pr-ink-quiet: #d9dcf7; --pr-headline: #f5f6ff; --pr-go: #d8ff3e; --pr-on-go: #0c1240;${id === 'court' ? ' --pr-panel: #1b245f;' : ''} }` : ''}\n[data-theme=night] [data-moment=${id}] { --pr-headline: ${hex(tone)}; --pr-glass-tint: ${pc(GLASS.tint.night)}; }\n/* Reveals and results keep their colour in both themes. */\n[data-moment=${id}][data-keep] { --pr-sky: ${hex(sky)}; --pr-glass-tint: ${pc(GLASS.tint[id])}; }`).join('\n')}\n`
  const sw = (h) =>
    `Color(red: ${[1, 3, 5].map((i, n) => ['', ' green: ', ' blue: '][n] + (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(',')})`
  out['PadelTokens.swift'] =
    `// Generated from the Padel Riot app design system. Do not edit by hand.\nimport SwiftUI\n\nenum PadelColour {\n${Object.entries(
      COLOUR,
    )
      .map(([k, v]) => `    static let ${k} = ${sw(v)} // ${v}`)
      .join(
        '\n',
      )}\n}\n\n/// What a colour is for. Read it from the environment; never use PadelColour on a surface that changes.\nstruct PadelRoles {\n${solid.map(([k]) => `    let ${k}: Color`).join('\n')}\n\n${[
      ['dayPage', 0],
      ['dayMoment', 1],
      ['night', 2],
    ]
      .map(
        ([n, i]) =>
          `    static func ${n}(${i === 1 ? 'sky: Color' : i === 2 ? 'headline: Color = PadelColour.chalk, sky: Color = PadelColour.night' : ''}) -> PadelRoles {\n        PadelRoles(${solid.map(([k, v]) => `${k}: ${k === 'sky' && i > 0 ? 'sky' : k === 'headline' && i === 2 ? 'headline' : COLOUR[v[i]] ? 'PadelColour.' + v[i] : sw(hex(v[i]))}`).join(', ')})\n    }`,
      )
      .join(
        '\n\n',
      )}\n}\n\nenum PadelMoment: String, CaseIterable {\n    case ${MOMENT.map((m) => m[0]).join(', ')}\n    var sky: Color {\n        switch self {\n${MOMENT.map((m) => `        case .${m[0]}: PadelColour.${m[2]}`).join('\n')}\n        }\n    }\n    var headlineAtNight: Color {\n        switch self {\n${MOMENT.map((m) => `        case .${m[0]}: ${COLOUR[m[3]] ? 'PadelColour.' + m[3] : sw(m[3])}`).join('\n')}\n        }\n    }\n    /// How much of the sky stays in the glass header by day, and in reveals and results. At night use PadelGlass.night.\n    var glassTint: Double {\n        switch self {\n${MOMENT.map((m) => `        case .${m[0]}: ${GLASS.tint[m[0]]}`).join('\n')}\n        }\n    }\n}\n\n/// The header the page scrolls behind. See “Under the glass” in design/README.md.\nenum PadelGlass {\n    static let night: Double = ${GLASS.tint.night}\n    static let line: Double = ${GLASS.line}\n    static let strong: Double = ${GLASS.strong}\n    static let solid: Double = ${GLASS.solid}\n    static let over: CGFloat = ${GLASS.over}\n}\n\nenum PadelSpace { static let all: [CGFloat] = [${SPACE.join(', ')}] }\nenum PadelRadius {\n${Object.entries(
      RADIUS,
    )
      .map(([k, v]) => `    static let ${k}: CGFloat = ${v}`)
      .join('\n')}\n}\nenum PadelMotion {\n${Object.entries(TIME)
      .map(([k, v]) => `    static let ${k}: Double = ${v / 1000}`)
      .join(
        '\n',
      )}\n    static let spring = Animation.spring(response: 0.35, dampingFraction: 0.6)\n    static let settleCurve = Animation.timingCurve(${EASE.settle.join(', ')}, duration: enter)\n    static let gravityCurve = Animation.timingCurve(${EASE.gravity.join(', ')}, duration: enter)\n}\n`
  const kt = (h) => `Color(0xFF${h.slice(1).toUpperCase()})`
  out['PadelTokens.kt'] =
    `// Generated from the Padel Riot app design system. Do not edit by hand.\n// Add your own package line.\nimport androidx.compose.animation.core.CubicBezierEasing\nimport androidx.compose.animation.core.spring\nimport androidx.compose.runtime.Immutable\nimport androidx.compose.ui.graphics.Color\nimport androidx.compose.ui.unit.dp\n\nobject PadelColour {\n${Object.entries(
      COLOUR,
    )
      .map(([k, v]) => `    val ${k} = ${kt(v)}`)
      .join(
        '\n',
      )}\n}\n\n/** What a colour is for. Provide it with a CompositionLocal; map go/onGo to primary/onPrimary in the Material scheme. */\n@Immutable\ndata class PadelRoles(\n${solid.map(([k]) => `    val ${k}: Color,`).join('\n')}\n)\n\n${[
      ['dayPageRoles', 0],
      ['dayMomentRoles', 1],
      ['nightRoles', 2],
    ]
      .map(
        ([n, i]) =>
          `fun ${n}(${i === 1 ? 'sky: Color' : i === 2 ? 'headline: Color = PadelColour.chalk, sky: Color = PadelColour.night' : ''}) = PadelRoles(\n${solid.map(([k, v]) => `    ${k} = ${k === 'sky' && i > 0 ? 'sky' : k === 'headline' && i === 2 ? 'headline' : COLOUR[v[i]] ? 'PadelColour.' + v[i] : kt(hex(v[i]))},`).join('\n')}\n)`,
      )
      .join(
        '\n\n',
      )}\n\n/** glassTint is how much of the sky stays in the glass header by day, and in reveals and results. At night use PadelGlass.night. */\nenum class PadelMoment(val sky: Color, val headlineAtNight: Color, val glassTint: Float) {\n${MOMENT.map((m) => `    ${up(m[0])}(PadelColour.${m[2]}, ${COLOUR[m[3]] ? 'PadelColour.' + m[3] : kt(m[3])}, ${GLASS.tint[m[0]]}f),`).join('\n')}\n}\n\n/** The header the page scrolls behind. See “Under the glass” in design/README.md. */\nobject PadelGlass {\n    val blur = ${GLASS.blur}.dp\n    const val saturate = ${GLASS.saturate}f\n    const val night = ${GLASS.tint.night}f\n    const val line = ${GLASS.line}f\n    const val strong = ${GLASS.strong}f\n    const val solid = ${GLASS.solid}f\n    val over = ${GLASS.over}.dp\n}\n\nobject PadelSpace { val all = listOf(${SPACE.map((s) => s + '.dp').join(', ')}) }\nobject PadelRadius {\n${Object.entries(
      RADIUS,
    )
      .map(([k, v]) => `    val ${k} = ${v}.dp`)
      .join('\n')}\n}\nobject PadelMotion {\n${Object.entries(TIME)
      .map(([k, v]) => `    const val ${k} = ${v}`)
      .join('\n')}\n${Object.entries(EASE)
      .filter(([k]) => k !== 'spring')
      .map(([k, v]) => `    val ${k}Ease = CubicBezierEasing(${v.map((n) => n + 'f').join(', ')})`)
      .join('\n')}\n    fun <T> bounce() = spring<T>(dampingRatio = 0.6f, stiffness = 400f)\n}\n`
  return out
}
