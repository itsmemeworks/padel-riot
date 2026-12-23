import { useState } from 'react'
import { Moon, Palette } from 'lucide-react'
import { personalPhrases } from '../shared/identity'
import { player } from '../shared/model'
import { useClub } from './context'
import { tr } from './language'
import { Select, Toggle } from './ui'

// Keep the choice local to the preview. A removed saying or a change of
// identity must also remove the line from both the PNG and the copied text.
export function useCardStyle(initial = true, startNight = false) {
  const { g, me } = useClub()
  const [personal, identify] = useState(initial)
  const [night, setNight] = useState(startNight)
  const [line, choose] = useState('')
  const author = player(g, me)
  const choices = [
    ...new Set([
      ...(author ? personalPhrases(author) : []),
      ...(g.style?.calls ?? []),
      'Vamos!',
      'Bandeja!',
    ]),
  ]
  function toggle(on: boolean) {
    if (!on) choose('')
    identify(on)
  }
  const caption = personal && choices.includes(line) ? line : ''
  return { personal, toggle, night, setNight, caption, choose, choices }
}

export function CardColours({
  night,
  setNight,
}: {
  night: boolean
  setNight: (night: boolean) => void
}) {
  return (
    <div role="group" aria-label={tr('Card style')} className="card-colours">
      <button
        disabled={typeof document === 'undefined'}
        type="button"
        aria-pressed={!night}
        onClick={() => setNight(false)}
      >
        <Palette size={16} />
        {tr('Club colours')}
      </button>
      <button
        disabled={typeof document === 'undefined'}
        type="button"
        aria-pressed={night}
        onClick={() => setNight(true)}
      >
        <Moon size={16} />
        {tr('Night')}
      </button>
    </div>
  )
}
export function CardStyle({ style }: { style: ReturnType<typeof useCardStyle> }) {
  const { personal, toggle, night, setNight, caption, choose, choices } = style
  return (
    <div className="card-style">
      <CardColours night={night} setNight={setNight} />
      <Toggle on={personal} onChange={toggle}>
        {tr('Names and avatars')}
      </Toggle>
      {personal && (
        <label className="card-caption">
          {tr('Caption')}
          <Select
            label={tr('Caption')}
            value={caption}
            options={[['', tr('No caption')], ...choices.map((s): [string, string] => [s, s])]}
            onChange={choose}
          />
        </label>
      )}
    </div>
  )
}
