import { Moon, Sun, Sunrise } from 'lucide-react'
import type { Part } from '../shared/windows'
import { tr } from './language'

export const symbol = { am: Sunrise, pm: Sun, eve: Moon }
export const hours = { am: '< 12:00', pm: '12–17', eve: '17:00 +' }
export const periodLabel = (v: Part) =>
  v === 'am' ? tr('Morning') : v === 'pm' ? tr('Afternoon') : tr('Evening')
