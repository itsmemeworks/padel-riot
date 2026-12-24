// The court comes in after the words, once the browser has nothing better to do.
import { director } from './director'
import { raise, stage } from './world/current'

let loading: Promise<void> | undefined

async function build() {
  try {
    const { createStage } = await import('./world/create')
    const court = createStage()
    if (!court?.live) return
    director.swap(() => raise(court))
  } catch {
    // No WebGL, or a connection that gave up. The flat page has everything.
  }
}
/** Load the court when the page is idle. Returns a way to change your mind. */
export function bringCourt() {
  if (stage().live || loading) return
  const start = () => {
    loading ??= build()
  }
  if ('requestIdleCallback' in window) {
    const id = requestIdleCallback(start, { timeout: 1200 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(start, 250)
  return () => clearTimeout(id)
}
