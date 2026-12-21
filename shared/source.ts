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

export const upstream = 'https://github.com/itsmemeworks/padel-riot'
export const website = 'https://padelriot.app/'
export const cloudSite = 'https://cloud.padelriot.app/'
export const betaSite = 'https://beta.padelriot.app/'

// Use the public template unless the host chooses another project or explicitly disables it.
export function deployForBuild(input: string = upstream) {
  if (!input?.trim()) return ''
  if (
    !/^https:\/\/(?:github\.com|gitlab\.com)\/[\w.-]+\/[\w.-]+$/.test(input) ||
    new URL(input).href !== input
  ) {
    throw Error('Set VITE_RIOT_DEPLOY_REPO to the public HTTPS GitHub or GitLab project URL.')
  }
  return 'https://deploy.workers.cloudflare.com/?url=' + input
}
