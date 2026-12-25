import { sitePrefix } from '../edition'

/** The page's security rules allow no other request that says the site is there. */
const reachable = () =>
  new Promise<boolean>((done) => {
    const probe = new Image()
    probe.onload = () => done(true)
    probe.onerror = () => done(false)
    setTimeout(done, 5000, false)
    probe.src = sitePrefix + '/logo.svg?' + Date.now()
  })

/**
 * A release replaces the language files, so a page left open since the last one
 * asks for a file that has gone. Load the new page in that language instead.
 * False when there's no connection, or when a reload would lose a setup code.
 */
export async function renew(code: string): Promise<boolean> {
  if (location.hash.startsWith('#install') || !(await reachable())) return false
  const url = new URL(location.href)
  url.searchParams.set('lang', code)
  history.replaceState(history.state, '', url)
  location.reload()
  return true
}
