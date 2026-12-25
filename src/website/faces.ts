// Profile pictures for the eight sample players. All of them are the made-up
// portraits the app's design uses.
import { sitePrefix } from '../edition'
import type { Name } from './league'

/** Where a player sits in the 3 × 3 portrait grid. */
export type Picture = { src: string; tile: [column: number, row: number] }
const portrait = (column: number, row: number): Picture => ({
  src: sitePrefix + '/club.webp',
  tile: [column, row],
})
export const PICTURES: Record<Name, Picture> = {
  maya: portrait(0, 0),
  finn: portrait(1, 0),
  jay: portrait(2, 0),
  ruby: portrait(0, 1),
  liv: portrait(1, 1),
  nico: portrait(2, 1),
  zoe: portrait(0, 2),
  max: portrait(1, 2),
}
