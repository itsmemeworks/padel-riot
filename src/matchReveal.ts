import type { RecordOfDraw, Game } from '../shared/model'

const watched = (r: RecordOfDraw, id: string) => 'riot.draw.viewed/' + [r.group, id, r.id].join('/')
export function hasWatched(r: RecordOfDraw, id: string) {
  try {
    return localStorage.getItem(watched(r, id)) === '1'
  } catch {
    return false
  }
}
export function markWatched(r: RecordOfDraw, id: string) {
  try {
    localStorage.setItem(watched(r, id), '1')
  } catch {
    /* The replay still works. */
  }
}
export function sealedDraw(m: Game, id: string, now: number) {
  const last = m.records.at(-1)
  if (
    !last ||
    (m.paired
      ? !['shuffle', 'closer', 'mix'].includes(last.kind)
      : !last.queue.length || !['rotation', 'lottery'].includes(last.kind)) ||
    m.score ||
    m.starts <= now ||
    m.cancelled
  )
    return
  if (last.four.every((v, i) => m.slots[i] === v) && !hasWatched(last, id)) return last
}
