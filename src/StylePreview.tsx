import { useState } from 'react'
import { Moon, Shuffle, Sun } from 'lucide-react'
import { active, name, type Group } from './display'
import { greeting, type Style, type SquadKit } from '../shared/identity'
import { NightCourt } from './NightCourt'
import { useClub } from './context'
import { sitePrefix } from './edition'
import { useWidth } from './useWidth'
import { tr } from './language'
import { squadTurf } from './style-lab'

export function StyleBadge({ label, style }: { label: string; style: Style }) {
  return style.badge ? (
    <img className="kit-badge" alt="" src={style.badge} />
  ) : (
    <span className="kit-badge" aria-hidden="true" data-palette={style.palette}>
      {Array.from(label)[0]?.toLocaleUpperCase()}
    </span>
  )
}
const pick = (values: string[], seed: number) => values[seed % values.length] || ''
export function hello(g: Group, id: string, seed: number) {
  const who = name(g, id)
  return greeting(pick(g.style?.greetings ?? [], seed), who) || tr('Ready, {0}?', who)
}
export function quip(g: Group, id: string, seed: number) {
  return greeting(pick(g.style?.lines ?? [], seed), name(g, id))
}

export function Greeting() {
  const { me, g } = useClub()
  const [seed, shuffle] = useState(() => Math.floor(Math.random() * 99999))
  return (
    <button
      className="night-row night-panel squad-greeting"
      data-palette={g.style?.palette}
      aria-description={tr('Shuffle greeting')}
      onClick={() => shuffle(seed + 1)}
    >
      <span className="grow">
        <b>{hello(g, me, seed)}</b>
        <small>{quip(g, me, seed) || tr('Last one in brings the balls.')}</small>
      </span>
      <Shuffle size={18} />
    </button>
  )
}

export function StylePreview({ kit }: { kit: SquadKit }) {
  const { g, me, dark } = useClub()
  const [override, set] = useState<boolean>(),
    [seed, next] = useState(0)
  const wide = useWidth(1250)
  const night = override ?? dark
  const { style } = kit
  const sample = { ...g, style, name: kit.name.trim() || g.name }
  const roster = active(g)
    .sort((a, b) => Number(b.id === me) - Number(a.id === me))
    .slice(0, 4)
  const heading = style.greetings.length
    ? hello(sample, me, seed)
    : greeting(
        pick([tr('Ready, {name}?'), tr('Oh good. {name}’s here.'), tr('{name}. Bring balls.')], seed),
        name(g, me),
      )
  const line =
    quip(sample, me, seed) ||
    pick(
      [
        tr('That was going out. Probably.'),
        tr('Last one in brings the balls.'),
        tr('Third set’s where the excuses start.'),
      ],
      seed,
    )
  return (
    <section
      aria-label={tr('How it looks')}
      className="kit-preview"
      data-palette={style.palette}
      data-lit={night}
    >
      <div className="kit-banner">
        <StyleBadge label={sample.name} style={style} />
        <div>
          <b>{sample.name}</b>
          <img
            src={sitePrefix + (night ? '/wordmark-line-on-dark.svg' : '/wordmark-line-on-light.svg')}
            alt="Padel Riot"
          />
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={night ? tr('See it in light') : tr('See it in dark')}
          onClick={() => set(!night)}
        >
          {night ? <Sun /> : <Moon />}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={tr('Another greeting')}
          onClick={() => next((i) => i + 1)}
        >
          <Shuffle />
        </button>
      </div>
      <h2 className="night-title" key={seed}>
        {heading}
      </h2>
      <p>{line}</p>
      <div className="style-pitch">
        <NightCourt
          camera={wide ? 'corner' : 'side'}
          squad={style.palette === 'riot' ? 'blue' : squadTurf(style.palette, night)}
          night={night}
          moment="five"
          players={Array.from({ length: 4 }, (_, i) => roster[i])}
          scale={2}
          label={(p) =>
            p.id === roster[0]?.id
              ? style.calls[seed % style.calls.length] || p.alias || tr('Mine!')
              : (p.courtName ?? p.name)
          }
        />
      </div>
    </section>
  )
}
