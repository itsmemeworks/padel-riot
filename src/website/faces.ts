// Profile pictures for the eight sample players. Three use the fictional
// portraits. The rest uploaded what your mates would.
import { sitePrefix } from '../edition'
import type { Name } from './league'

const art = (body: string) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 40 40">${body}</svg>`,
  )
const initial = (letter: string, colour: string) =>
  art(
    `<rect width="40" height="40" fill="${colour}"/><text x="20" y="27" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="19" fill="#F5F6FF">${letter}</text>`,
  )
const DOG =
  '<rect width="40" height="40" fill="#FFB86B"/>' +
  '<path d="M8 44c0-9 5-13 12-13s12 4 12 13z" fill="#8A4B2A"/>' +
  '<ellipse cx="20" cy="20" rx="10.5" ry="11.5" fill="#A8623A"/>' +
  '<path d="M11 10c-5-2-8 3-7 10 1 5 4 6 6 3 1-3 0-9 1-13zM29 10c5-2 8 3 7 10-1 5-4 6-6 3-1-3 0-9-1-13z" fill="#5E2F1A"/>' +
  '<path d="M20 8c3 5 2 9 5 13 2 4-1 9-5 9s-7-5-5-9c3-4 2-8 5-13z" fill="#FFF3E2"/>' +
  '<circle cx="15.3" cy="18" r="1.7" fill="#23120A"/>' +
  '<circle cx="24.7" cy="18" r="1.7" fill="#23120A"/>' +
  '<ellipse cx="20" cy="22.6" rx="2.9" ry="2.1" fill="#23120A"/>' +
  '<path d="M17.8 26.5h4.4v3.2a2.2 2.2 0 0 1-4.4 0z" fill="#FF6F7D"/>'
const SEA =
  '<rect width="40" height="40" fill="#FF8E6E"/>' +
  '<circle cx="24" cy="19" r="7" fill="#FFE27A"/>' +
  '<path d="M0 22h40v18H0z" fill="#1F7C8C"/>' +
  '<path d="M17 26h14M19 30h10M22 34h5" stroke="#FFE27A" stroke-width="1.6" stroke-linecap="round"/>' +
  '<path d="M9 40c1-10 0-16-1-22" stroke="#2B1B3A" stroke-width="2.2" fill="none"/>' +
  '<path d="M8 18C4 14 1 15-1 18M8 18c-1-5-4-7-8-6M8 18c1-5 4-7 8-5M8 18c4-3 8-2 10 2" stroke="#2B1B3A" stroke-width="2.4" fill="none" stroke-linecap="round"/>'

/** Either a drawing, or a tile (column, row) in the 3 × 3 portrait grid. */
export type Picture = { src: string; tile?: [column: number, row: number] }
const portrait = (column: number, row: number): Picture => ({
  src: sitePrefix + '/club.webp',
  tile: [column, row],
})
export const PICTURES: Record<Name, Picture> = {
  maya: portrait(0, 0),
  finn: portrait(1, 0),
  ruby: portrait(0, 1),
  jay: { src: art(DOG) },
  liv: { src: sitePrefix + '/ball.webp' },
  nico: { src: initial('N', '#0F9C8A') },
  zoe: { src: initial('Z', '#7440EE') },
  max: { src: art(SEA) },
}
