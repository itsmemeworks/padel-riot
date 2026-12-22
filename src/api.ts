import { cloud } from './edition'
import { language, languageQuery, tr } from './language'
import type { Reply } from '../shared/protocol.js'
export class Problem extends Error {
  constructor(
    public msg: string,
    public code = '',
  ) {
    super(msg)
  }
}
export async function request(body?: object, query = '', signal?: AbortSignal) {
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
        ? { 'Content-Type': 'application/json', 'X-Riot': '1', 'Accept-Language': language() }
        : undefined,
      cache: 'no-store',
      signal: ctl.signal,
      credentials: 'same-origin',
    })
    if (!r.headers.get('Content-Type')?.includes('application/json'))
      throw new Problem(tr('The app couldn’t reach your squad. Reopen the private site and try again.'))
    const reply = (await r.json()) as Reply
    if (reply.error) throw new Problem(reply.error, reply.errorCode)
    if (!r.ok) throw new Problem(tr('The server couldn’t save that change.'))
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
