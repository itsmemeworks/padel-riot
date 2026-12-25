import type { RecordOfDraw, Game } from '../shared/model'

// A two-court draw produces two signed records but shows all eight players
// together. Remember that one reveal from either address. Keep looking for the
// original id too, so upgrades don't put a spoiler curtain back over a result.
export function viewingKey(r: Pick<RecordOfDraw, 'id' | 'game' | 'kind' | 'at' | 'companion'>) {
  if (!r.companion || !['rotation', 'lottery'].includes(r.kind)) return r.id
  const [a, b] = [r.game, r.companion.id].sort()
  return ['pair', a, b, r.at, r.kind].join('/')
}

const watched = (r: RecordOfDraw, id: string, key = viewingKey(r)) =>
  'riot.draw.viewed/' + [r.group, id, key].join('/')
export function hasWatched(r: RecordOfDraw, id: string) {
  try {
    return (
      localStorage.getItem(watched(r, id)) === '1' ||
      (r.companion !== undefined && localStorage.getItem(watched(r, id, r.id)) === '1')
    )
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
