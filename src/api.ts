import { cloud } from './edition'
import { version } from '../shared/release.js'
import { language, languageQuery, tr } from './language'
import type { Reply } from '../shared/protocol.js'
export class Problem extends Error {
  constructor(
    public msg: string,
    public code = '',
    public courtSuggestions?: string[],
  ) {
    super(msg)
  }
}
export async function request(body?: object, query = '', signal?: AbortSignal, before?: number) {
  let r: Response
  const ctl = new AbortController(),
    cancel = () => ctl.abort()
  signal?.addEventListener('abort', cancel)
  const timer = setTimeout(cancel, 23000)
  try {
    r = await fetch('/api/riot' + query, {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      headers: body
        ? {
            'Content-Type': 'application/json',
            'X-Riot': '1',
            'Accept-Language': language(),
            ...(before === undefined ? {} : { 'If-Match': '"' + before + '"' }),
          }
        : undefined,
      cache: 'no-store',
      signal: ctl.signal,
      credentials: 'same-origin',
    })
    if (
      r.status >= 500 &&
      r.status < 600 &&
      !r.headers.get('Content-Type')?.includes('application/json')
    )
      throw new Problem(tr('The server isn’t answering.'), 'server')
    if (
      r.status === 206 ||
      r.headers.get('Content-Range') ||
      !r.headers.get('Content-Type')?.includes('application/json')
    )
      throw new Problem(
        tr('The app couldn’t reach your squad. Reopen the private site and try again.'),
        'network',
      )
    // This includes unchanged live reads. The header only prompts a check
    // of this host's bundle, never a forced reload or an upstream lookup.
    const release = r.headers.get('X-Riot-Version')
    if (release && release !== version && typeof window !== 'undefined')
      window.dispatchEvent(new Event('riot:release'))
    const reply = (await r.json()) as Reply
    if (r.status >= 500 && r.status < 600 && !reply.errorCode)
      throw new Problem(reply.error || tr('The server isn’t answering.'), 'server')
    if (reply.error) throw new Problem(reply.error, reply.errorCode, reply.courtSuggestions)
    if (!r.ok) throw new Problem(tr('The server couldn’t save that change.'))
    const pending = reply.waiting
    if (
      pending !== undefined &&
      (!pending ||
        !pending.name ||
        typeof pending.name !== 'string' ||
        !pending.code ||
        typeof pending.code !== 'string' ||
        !Number.isFinite(pending.until) ||
        reply.board ||
        reply.unchanged)
    )
      throw new Problem(tr('The server isn’t answering.'), 'server')
    return reply
  } catch (e) {
    if (e instanceof Problem) throw e
    throw new Problem(tr('Connection interrupted. Check the latest details before retrying.'), 'network')
  } finally {
    signal?.removeEventListener('abort', cancel)
    clearTimeout(timer)
  }
}
export const deepUrl = (group: string, kind: string, key: string) =>
  location.origin +
  (cloud ? '/open' : '/') +
  (kind === 'invite' ? languageQuery() : '') +
  '#' +
  (kind === 'invite' ? 'join' : kind === 'link' ? 'device' : 'recover') +
  '/' +
  group +
  '/' +
  key
