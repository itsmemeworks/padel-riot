// This command runs with the self-hoster's own database access. There is
// deliberately no HTTP operation for issuing an organiser recovery link.
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const text = { type: 'string' }
const flag = { type: 'boolean' }
const help =
  'npm run reconnect:organiser -- --origin https://squad.example [--squad ID] [--output FILE] [--d1 DB --local|--remote]'
process.umask(0o077)
function runD1(options, sql) {
  const bin = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url))
  const args = [
    bin,
    'd1',
    'execute',
    options.d1,
    options.remote ? '--remote' : '--local',
    '--json',
    '--command',
    sql,
  ]
  if (options['persist-to']) args.push('--persist-to', options['persist-to'])
  if (options.config) args.push('--config', options.config)
  const response = JSON.parse(
    execFileSync(process.execPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
    }),
  )
  if (!Array.isArray(response) || response.length !== 1 || !response[0].success) throw Error()
  return response[0].results
}
function main() {
  const { values: options } = parseArgs({
    options: {
      origin: text,
      squad: text,
      output: text,
      d1: text,
      config: text,
      'persist-to': text,
      remote: flag,
      local: flag,
      help: flag,
    },
  })
  if (options.help) {
    console.log(help)
    return
  }
  const site = new URL(options.origin || process.env.RIOT_ORIGIN)
  if (
    site.username ||
    site.password ||
    site.href !== site.origin + '/' ||
    (site.protocol !== 'https:' &&
      !(site.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(site.hostname)))
  )
    throw Error()
  if (options.squad !== undefined && !uuid.test(options.squad)) throw Error()
  if (options.d1 !== undefined) {
    if (
      !/^[a-z0-9][a-z0-9_-]*$/i.test(options.d1) ||
      !!options.local === !!options.remote ||
      (options.remote && options['persist-to'])
    )
      throw Error()
  } else if (options.local || options.remote || options.config || options['persist-to']) throw Error()
  const dir = resolve(process.env.RIOT_DATA || 'data')
  const file = join(dir, 'riot.sqlite')
  if (!options.d1 && !existsSync(file)) throw Error()
  const db = options.d1 ? null : new DatabaseSync(file)
  try {
    const query = (sql) => (db ? db.prepare(sql).all() : runD1(options, sql))
    const rows = query(
      "SELECT id, rev, coalesce(json_extract(body,'$.club.owner'),json_extract(body,'$.group.owner')) AS owner FROM riot_groups WHERE json_extract(body,'$.deleted') IS NULL" +
        (options.squad ? " AND id='" + options.squad + "'" : '') +
        ' LIMIT 2',
    )
    if (rows.length !== 1) {
      console.error('Select one existing squad with --squad ID. The ID is in the squad URL.')
      throw Error()
    }
    const { id, owner, rev } = rows[0]
    if (!uuid.test(id) || !uuid.test(owner) || !Number.isSafeInteger(rev) || rev < 1) throw Error()
    const token = randomBytes(32).toString('base64url')
    // Only this verifier and the validated IDs reach SQL or Wrangler.
    const hash = createHash('sha256').update(token).digest('base64')
    const until = Date.now() + 24 * 60 * 60 * 1000
    const credential = JSON.stringify({ hash, player: owner, until })
    if (!options.output) mkdirSync(dir, { mode: 0o700, recursive: true })
    const path = resolve(options.output || join(dir, 'organiser-' + Date.now() + '.txt'))
    // Never replace a saved key or issue a link with no private destination.
    writeFileSync(path, site.origin + '/#recover/' + id + '/' + token + '\n', {
      mode: 0o600,
      flag: 'wx',
    })
    try {
      const saved = query(
        "UPDATE riot_groups SET rev=rev+1, body=json_set(body,'$.organiserReset',json('" +
          credential +
          "')) WHERE id='" +
          id +
          "' AND rev=" +
          rev +
          ' RETURNING rev',
      )
      if (saved.length !== 1 || saved[0].rev !== rev + 1) throw Error()
    } catch (e) {
      rmSync(path, { force: true })
      throw e
    }
    console.log(
      'One-use organiser link saved at ' +
        path +
        '. It expires in 24 hours. Keep it private and delete the file after recovery.',
    )
  } finally {
    db?.close()
  }
}
try {
  main()
} catch {
  console.error(
    'Could not save an organiser link. Check the origin, database access and a new private output path.',
  )
  console.error(help)
  process.exitCode = 1
}
