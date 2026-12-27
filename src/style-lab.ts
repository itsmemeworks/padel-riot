import type { Style } from '../shared/identity'
import type { Turf } from './court-layout'

// Draws, results, warnings and Cup nights keep their own colours.
// Only the portrait on Squad uses the club's choice in both lights.
export function squadTurf(palette: Style['palette'] = 'riot', night: boolean): Turf {
  switch (palette) {
    case 'riot':
      return night ? 'pink' : 'blue'
    case 'electric':
      return 'blue'
    case 'clay':
      return night ? 'clay' : 'brick'
    default:
      return palette
  }
}
export function firstLongLine(lines: string[], limit: number) {
  return lines.findIndex((line) => line.trim().length > limit) + 1
}
