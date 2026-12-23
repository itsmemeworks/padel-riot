import type { Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { website } from '../shared/source'

// Only the published, first-party static files. A request for an API, a
// secret, or any third-party asset must still fail these browser tests.
export async function staticSite(page: Page) {
  const unexpected: string[] = []
  const folder = new URL('../build/website/', import.meta.url)
  await page.route('**/*', (r) => {
    const req = r.request()
    const url = new URL(req.url())
    // WebKit routes local object URLs, including in-memory scorecard PNGs.
    if (
      url.protocol === 'blob:' &&
      url.origin + '/' === website &&
      req.resourceType() === 'image' &&
      req.method() === 'GET'
    )
      return r.continue()
    const document = url.pathname === '/' || url.pathname === '/es/'
    if (
      url.origin + '/' !== website ||
      req.method() !== 'GET' ||
      (!document &&
        !/^\/(?:assets\/[\w.-]+\.js|fonts\/[\w.-]+\.woff2|(?:club|ball)\.webp|(?:logo|racket-on-(?:light|dark)|wordmark-line-on-(?:light|dark)|wordmark-stacked-on-dark)\.svg|share-(?:en|es)\.jpg)$/.test(
          url.pathname,
        )) ||
      (!document && url.search)
    ) {
      unexpected.push(req.url())
      return r.abort()
    }
    const file = url.pathname.slice(1) + (document ? 'index.html' : '')
    return r.fulfill({ path: fileURLToPath(new URL(file, folder)) })
  })
  return unexpected
}
