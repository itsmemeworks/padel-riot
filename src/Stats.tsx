import { RecordBook, PredictionLeague, MonthsPage } from './LeagueLedger'
import { useClub } from './context'
import { PlayerPage } from './PlayerPage'
import { StatsDesk } from './StatsDesk'
import { LeagueRace } from './LeagueRace'
import { Teams, Rivals } from './Meetings'
import { PairStory, BestPairs, Carriers } from './PartnerStory'

export function Stats({ tab, id }: { tab?: string; id?: string }) {
  const { path } = useClub()
  if (!tab || tab === 'players')
    return (
      <StatsDesk>
        <LeagueRace />
      </StatsDesk>
    )
  const calls = ['guess', 'picks', 'predictions'].includes(tab)
  const season = ['teams', 'months'].includes(tab)
  const Screen =
    tab === 'records'
      ? RecordBook
      : tab === 'months'
        ? MonthsPage
        : calls
          ? PredictionLeague
          : tab === 'rivals'
            ? Rivals
            : tab === 'pairs'
              ? BestPairs
              : tab === 'pair'
                ? PairStory
                : tab === 'teams'
                  ? Teams
                  : tab === 'carry'
                    ? Carriers
                    : undefined
  if (Screen)
    return (
      <StatsDesk period={season ? 'all' : undefined} official={season || calls}>
        <Screen key={path} />
      </StatsDesk>
    )
  if (id && tab === 'player')
    return (
      <StatsDesk official>
        <PlayerPage id={id} />
      </StatsDesk>
    )
  return (
    <StatsDesk>
      <LeagueRace />
    </StatsDesk>
  )
}
