import { languageQuery } from './language'
import { sampleHistory } from '../shared/demo.js'
import { leaderboard, duos } from '../shared/stats.js'

// Carry only the selected language and, on the way to a new squad, the name just typed for it.
// Private links and setup codes stay in their original tab.
export function hostedLink(site: string, page: 'app' | 'create' | 'hosting', squad = '') {
  const lang = languageQuery()
  const name = squad && (lang ? '&' : '?') + 'squad=' + encodeURIComponent(squad)
  return site + lang + name + (page === 'app' ? '' : '#' + page)
}
export const demoTime = 1797508800000
export const club = sampleHistory(demoTime)
export const table = leaderboard(club.players, club.games)
export const recent = club.games[0]
export const duets = duos(club.players, club.games)
