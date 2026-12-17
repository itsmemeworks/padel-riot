// A self-hosted operator may offer the full source for this exact build.
// No auto-filled upstream link, access tokens, local paths or signed URLs.
export function sourceForBuild(input?: string) {
  if (!input?.trim()) return ''
  let url: URL | undefined
  try {
    url = new URL(input.trim())
  } catch {}
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error(
      'Set VITE_RIOT_SOURCE_URL to a stable HTTPS URL without credentials, query or fragment.',
    )
  }
  return url.href
}
