import { newer, version, protocol, type Release, type Update } from '../shared/release.js'

// A deliberate organiser tap queries the public repository once. No browser
// requests, credentials, cookies, squad identifiers or personalised referrer.
export async function releaseCheck(send: typeof fetch = fetch): Promise<Update> {
  const abort = new AbortController()
  const timeout = setTimeout(() => abort.abort(), 5500)
  try {
    const response = await send(
      'https://api.github.com/repos/itsmemeworks/padel-riot/releases?per_page=30',
      {
        method: 'GET',
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Padel-Riot-release-check' },
        // Workers supports manual mode. Reject every redirect via response.ok.
        redirect: 'manual',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: abort.signal,
      },
    )
    if (!response.ok || !response.body || Number(response.headers.get('Content-Length')) > 2_000_000)
      throw Error()
    const reader = response.body.getReader()
    const utf = new TextDecoder()
    let length = 0,
      text = ''
    try {
      for (;;) {
        const part = await reader.read()
        if (part.done) break
        length += part.value.byteLength
        if (length > 2_000_000) throw Error()
        text += utf.decode(part.value, { stream: true })
      }
    } finally {
      await reader.cancel().catch(() => {})
    }
    const rows = JSON.parse(text + utf.decode())
    if (!Array.isArray(rows)) throw Error()
    let latest: Release | undefined
    const installed = { version, api: protocol }
    for (const row of rows.slice(0, 30)) {
      if (
        row?.draft !== false ||
        !row.published_at ||
        typeof row.tag_name !== 'string' ||
        !row.tag_name.startsWith('v')
      )
        continue
      if (!version.includes('-beta.') && row.prerelease) continue
      const api = Number(
        typeof row.body === 'string' && row.body.match(/<!--\s*riot-api=([1-9]\d{0,2})\s*-->/)?.[1],
      )
      if (!api) continue
      const tag = row.tag_name.slice(1)
      if (!/^\d/.test(tag)) continue
      if (newer(tag, latest?.version ?? '0.0.0-beta.0')) latest = { version: tag, api }
    }
    return { installed, latest, newer: !!latest && newer(latest.version, version) }
  } finally {
    clearTimeout(timeout)
  }
}
