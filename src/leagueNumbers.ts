import { locale } from './language'

export const rate = (wins: number, total: number) => (total ? (100 * wins) / total : 0)
export const pc = (v: number) =>
  v.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const dec = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 1 })
