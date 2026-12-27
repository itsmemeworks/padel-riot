import { type Cup } from './display'
import { tr } from './language'
import { type SeasonDesk } from '../shared/cup-desk'
import { type Honour } from '../shared/cup-race'
import { seasonCard } from './season-card'
import { useClub } from './context'
import { SharePoster } from './SharePoster'
import { seasonPicture } from './season-picture'

export function CupShare({
  c,
  desk,
  award,
  close,
}: {
  c: Cup
  desk: SeasonDesk
  award?: Honour
  close?: () => void
}) {
  const { g } = useClub()
  return (
    <SharePoster
      title={award ? tr('Send this one') : tr('Share the table')}
      close={close}
      fixedStyle={!!award}
      square={tr('Square, top five')}
      tall={tr('Tall, everyone')}
      privacy={
        award
          ? tr('No link and no squad name. Just the award.')
          : tr('No link, no squad name, no fixtures. Just the table.')
      }
      prepare={(names, tall) => seasonCard(g, c, desk, names, tall, award)}
      paint={seasonPicture}
    />
  )
}
