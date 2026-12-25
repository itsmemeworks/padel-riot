// What to type on your own server. docs/self-hosting.md explains every line.
import { upstream } from '../../../shared/source'

export const PORT = 5198
const EXAMPLE = 'padel.example.org'

/** A plain host name from whatever was typed or pasted, or null if it isn't one. */
export function hostFrom(typed: string): string | null {
  const text = typed.trim().replace(/^https?:\/\//i, '')
  try {
    const { hostname, port } = new URL('https://' + text)
    return !port && /^(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z][a-z\d-]*[a-z\d]$/.test(hostname)
      ? hostname
      : null
  } catch {
    return null
  }
}
export const commands = {
  get: ['git clone ' + upstream + '.git', 'cd padel-riot', 'npm ci', 'npm run build'],
  address: (host: string | null) => [
    'export RIOT_ORIGIN=https://' + (host ?? EXAMPLE),
    'export RIOT_DATA="$HOME/.local/share/padel-riot"',
    'export RIOT_TRUSTED_PROXIES=127.0.0.1',
  ],
  start: ['umask 077', 'npm run setup', 'npm start'],
  proxy: (host: string | null) => [(host ?? EXAMPLE) + ' {', '  reverse_proxy 127.0.0.1:' + PORT, '}'],
}
