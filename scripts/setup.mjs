import { randomBytes, generateKeyPairSync, createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'
import { resolve, join } from 'node:path'
const worker = process.argv.includes('--worker')
const command = worker ? 'setup:worker' : 'setup'
const dir = resolve(process.env.RIOT_DATA || 'data')
const url = new URL(process.env.RIOT_ORIGIN || 'http://127.0.0.1:' + (process.env.PORT || 5198))
if (
  (url.protocol !== 'https:' &&
    (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) ||
  url.pathname !== '/' ||
  url.username ||
  url.password ||
  url.hash ||
  url.search
)
  throw Error('Set RIOT_ORIGIN to your HTTPS origin without a path.')
mkdirSync(dir, { recursive: true, mode: 0o700 })
const path = join(dir, worker ? 'worker-secrets.json' : 'host.json')
if (existsSync(path) && !process.argv.includes('--new-link'))
  throw Error(
    'Already set up. Use npm run ' + command + ' -- --new-link for a fresh, single-use organiser link.',
  )
const key = randomBytes(32).toString('base64url')
const config = { setupHash: createHash('sha256').update(key).digest('base64') }
const stored = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
const old = worker ? { keys: stored.RIOT_VAPID ? JSON.parse(stored.RIOT_VAPID) : undefined } : stored
if (old.keys && !process.env.RIOT_ORIGIN && !process.env.RIOT_PUSH_CONTACT) {
  throw Error('Restore the host environment before replacing a setup link with push configured.')
}
if (url.protocol === 'https:' || process.env.RIOT_PUSH_CONTACT) {
  const subject = process.env.RIOT_PUSH_CONTACT || url.origin
  if (!/^(mailto:|https:\/\/)/.test(subject))
    throw Error('Use a mailto: or HTTPS URL for RIOT_PUSH_CONTACT.')
  if (old.keys) config.keys = { ...old.keys, subject }
  else {
    const jwk = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({
      format: 'jwk',
    })
    const publicKey = Buffer.concat([
      Buffer.from([4]),
      Buffer.from(jwk.x, 'base64url'),
      Buffer.from(jwk.y, 'base64url'),
    ]).toString('base64url')
    config.keys = { publicKey, privateKey: jwk.d, subject }
  }
}
if (old.keys && !config.keys)
  throw Error('Keep the original HTTPS origin or push contact to preserve alert subscriptions.')
const target = worker
  ? {
      RIOT_SETUP_HASH: config.setupHash,
      RIOT_VAPID: config.keys ? JSON.stringify(config.keys) : undefined,
    }
  : config
const tmp = path + '.tmp-' + randomBytes(4).toString('hex')
writeFileSync(tmp, JSON.stringify(target), { mode: 0o600, flag: 'wx' })
renameSync(tmp, path)
if (worker)
  console.log(
    'Private Worker secrets written to ' +
      path +
      '. Load them on your own Worker before opening the link.',
  )
console.log(
  'Keep this private. Open once to create a new squad on this host.\n' + url.origin + '/#setup/' + key,
)
