import { randomBytes, generateKeyPairSync, createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'
import { resolve, join } from 'node:path'
const dir = resolve(process.env.RIOT_DATA || 'data')
const url = new URL(process.env.RIOT_ORIGIN || 'http://127.0.0.1:' + (process.env.PORT || 5198))
if (
  (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.protocol !== 'https:') ||
  url.pathname !== '/' ||
  url.username ||
  url.password ||
  url.hash ||
  url.search
)
  throw Error('Set RIOT_ORIGIN to your HTTPS origin without a path.')
mkdirSync(dir, { recursive: true, mode: 0o700 })
const path = join(dir, 'host.json')
if (existsSync(path) && !process.argv.includes('--new-link'))
  throw Error('Already set up. Use npm run setup -- --new-link for a fresh, single-use organiser link.')
const key = randomBytes(32).toString('base64url')
const config = { setupHash: createHash('sha256').update(key).digest('base64') }
const old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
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
const tmp = path + '.tmp-' + randomBytes(4).toString('hex')
writeFileSync(tmp, JSON.stringify(config), { mode: 0o600, flag: 'wx' })
renameSync(tmp, path)
console.log(
  'Keep this private. Open once to create a new squad on this host.\n' + url.origin + '/#setup/' + key,
)
