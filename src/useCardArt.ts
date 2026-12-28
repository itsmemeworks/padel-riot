import { useEffect, useMemo, useState } from 'react'
import { type Game, type Group, player, scoreLine } from '../shared/model.js'
import { resultMoment } from '../shared/moments.js'
import { face, caption, resultImage } from './cards'
import { locale, tr } from './language'

// Render before the tap. Mobile browsers require the share sheet to open
// during the original user gesture. Never keep a URL for a stale preview.
export function useArt(key: string, render: () => Promise<File>) {
  // Returning to the same style starts a new render. The previous URL has
  // already been revoked, even though the two pictures have identical keys.
  const revision = useMemo(() => Symbol(), [key])
  const [ready, set] = useState<{
    revision: symbol
    file?: File
    url?: string
    failed?: boolean
  }>()
  useEffect(() => {
    let active = true,
      href = ''
    if (key)
      void render()
        .then((file) => {
          if (!active) return
          href = URL.createObjectURL(file)
          set({ revision, file, url: href })
        })
        .catch(() => {
          if (active) set({ revision, failed: true })
        })
    return () => {
      active = false
      if (href) URL.revokeObjectURL(href)
    }
  }, [revision])
  return ready?.revision === revision ? ready : undefined
}
export function cardFaces(g: Group, m: Game, personal: boolean) {
  return m.slots.map((id, i) =>
    personal ? face(player(g, id)) : { name: (i < 2 ? 'A' : 'B') + ((i % 2) + 1) },
  )
}
export function useResultArt(
  g: Group,
  m: Game,
  personal: boolean,
  ready: boolean,
  night = false,
  line = '',
) {
  const faces = cardFaces(g, m, personal)
  const key =
    ready && m.score
      ? JSON.stringify([locale(), m.id, m.score, faces, personal, g.style?.palette, night, line])
      : ''
  const art = useArt(key, () => resultImage(faces, m.score!, g.style?.palette, night, line))
  if (!m.score) return { art, text: '' }
  const team = (i: number) =>
    faces
      .slice(i, i + 2)
      .map((p) => p.name)
      .join(' & ')
  const text = [
    tr('{0} vs {1}', team(0), team(2)),
    scoreLine(m.score!),
    caption(resultMoment(m.score!)),
    line,
  ]
    .filter(Boolean)
    .join('\n')
  return { art, text }
}
