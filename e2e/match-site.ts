import type { Page, Request } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { pageLanguage } from '../shared/pages'
import { website } from '../shared/source'

// WebKit reports a canvas preview as an image request. Only accept a
// same-origin in-memory image, never an HTTP request for a scorecard.
export function localCardImage(req: Request, base: string) {
  if (req.resourceType() !== 'image' || req.method() !== 'GET') return false
  const url = new URL(req.url())
  return url.protocol === 'blob:' && url.origin === new URL(base).origin
}

// Only the published, first-party static files. A request for an API, a
// secret, or any third-party asset must still fail these browser tests.
export async function staticSite(page: Page) {
  const unexpected: string[] = []
  const folder = new URL('../build/website/', import.meta.url)
  await page.route('**/*', (r) => {
    const req = r.request()
    const url = new URL(req.url())
    if (localCardImage(req, website)) return r.continue()
    // The rehearsal uses the same fingerprinted coin and court images as the app.
    const document = pageLanguage(url.pathname.slice(1)) !== undefined
    if (
      url.origin + '/' !== website ||
      req.method() !== 'GET' ||
      (!document &&
        !/^\/(?:assets\/[\w.-]+\.js|assets\/site-[A-Za-z0-9_-]{8}\.(?:webp|png)|fonts\/[\w.-]+\.woff2|(?:club|ball)\.webp|favicon\.ico|(?:favicon|logo|racket-on-(?:light|dark)|wordmark-line-on-(?:light|dark)|wordmark-stacked-on-dark)\.svg|(?:icon-192|touch)\.png|share-[a-z]{2}\.jpg)$/.test(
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

// The page has to work without 3D, and a test of the words, the demos and the
// layout runs faster and more evenly when it doesn't wait for a court.
export async function flat(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      return args[0].startsWith('webgl') ? null : original.apply(this, args)
    } as typeof original
  })
}
