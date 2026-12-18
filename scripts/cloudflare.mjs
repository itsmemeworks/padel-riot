// The desktop launcher uses the same pinned Wrangler CLI and migrations as the public template.
// Keep local state out of the source tree, browser storage, logs and static assets.
import { createHash, randomBytes } from 'node:crypto'
import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
  rmSync,
  mkdtempSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { resolve, join, relative } from 'node:path'
import { spawnSync, spawn } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const root = fileURLToPath(new URL('../', import.meta.url))
const cli = join(root, 'node_modules/wrangler/bin/wrangler.js')
const sha = (input) => createHash('sha256').update(input)
const scopes = ['account:read', 'user:read', 'workers_scripts:write', 'd1:write']
const placeholder = '00000000-0000-4000-8000-000000000000'
const idPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
function assert(value, message) {
  if (!value) throw Error(message)
}
function save(path, value) {
  const tmp = path + '.tmp-' + randomBytes(5).toString('hex')
  writeFileSync(tmp, JSON.stringify(value), { mode: 0o600, flag: 'wx' })
  renameSync(tmp, path)
}
export function configFor(folder, state) {
  assert(/^padel-riot-[a-f0-9]{12}$/.test(state.name), 'Check the installation name.')
  assert(idPattern.test(state.db) && state.db !== placeholder, 'Check the database ID.')
  const config = JSON.parse(
    readFileSync(join(root, 'wrangler.jsonc'), 'utf8')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/,\s*([}\]])/g, '$1'),
  )
  const local = (path) => relative(folder, resolve(root, path)).split('\\').join('/')
  delete config.$schema
  config.name = state.name
  config.main = local(config.main)
  config.assets.directory = local(config.assets.directory)
  config.d1_databases = [
    {
      binding: 'DB',
      database_name: state.name + '-db',
      database_id: state.db,
      migrations_dir: local('migrations'),
    },
  ]
  return config
}
export function deploymentURL(output, name) {
  const escaped = name.replace(/[^A-Za-z0-9-]/g, '')
  assert(escaped === name && name.length, 'Unexpected deployment name.')
  const re = new RegExp('^https://' + escaped + '\\.[a-z0-9-]+\\.workers\\.dev/?$', 'i')
  const target = output.find((t) => typeof t === 'string' && re.test(t))
  assert(
    target,
    'Cloudflare did not return the expected workers.dev address. Open the installer again to retry.',
  )
  return new URL(target).origin
}
export function isolatedEnv(folder, parent = process.env) {
  // Never fall back to an existing CLI login or a token from the caller.
  const env = Object.fromEntries(
    Object.entries(parent).filter(([k]) =>
      /^(PATH|SystemRoot|COMSPEC|WINDIR|TMPDIR|TMP|TEMP|LANG|TERM|DISPLAY|WAYLAND_DISPLAY|XDG_RUNTIME_DIR|DBUS_SESSION_BUS_ADDRESS|PATHEXT|SHELL|USER|LOGNAME|LOCALAPPDATA|APPDATA)$/i.test(
        k,
      ),
    ),
  )
  return {
    ...env,
    HOME: folder,
    USERPROFILE: folder,
    XDG_CONFIG_HOME: folder,
    CLOUDFLARE_AUTH_USE_KEYRING: 'false',
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_HIDE_BANNER: 'true',
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
    WRANGLER_LOG_PATH: join(folder, 'wrangler.log'),
    WRANGLER_OUTPUT_FILE_PATH: join(folder, 'events.ndjson'),
    NO_COLOR: '1',
  }
}
function open(url) {
  const [command, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
        : ['xdg-open', [url]]
  const child = spawn(command, args, { detached: true, stdio: 'ignore' })
  child.on('error', () => console.log('Open the address above in your browser.'))
  child.unref()
}
async function ask(text) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    return (await rl.question(text)).trim()
  } finally {
    rl.close()
  }
}
async function choose(accounts) {
  assert(accounts?.length, 'No Cloudflare account was found. Sign in to the account you want to use.')
  if (accounts.length === 1) return accounts[0].id
  console.log('Which account should host your squad?')
  accounts.forEach((a, i) => console.log(i + 1 + '. ' + a.name))
  const choice = Number(await ask('Type the account number, then press Return. '))
  assert(accounts[choice - 1], 'No account selected. Nothing was installed.')
  return accounts[choice - 1].id
}
export function wranglerCommands(folder, env) {
  return (args, step, interactive = false) => {
    const command = spawnSync(process.execPath, [cli, ...args], {
      cwd: folder,
      env,
      stdio: interactive ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      timeout: 10 * 60 * 1000,
    })
    if (command.status !== 0) {
      // Never print captured output, which may contain authentication information.
      const report = String(command.stderr || '') + String(command.stdout || '')
      if (/register.*workers\.dev subdomain/i.test(report))
        throw Error(
          'Choose your account’s free workers.dev address in Cloudflare → Workers & Pages, then reopen this installer. Your database is saved.',
        )
      const code = /\[code: (\d+)\]/i.exec(report)?.[1]
      throw Error(
        step +
          ' failed.' +
          (code ? ' Cloudflare error ' + code + '.' : '') +
          ' Check the internet connection and account permissions, then reopen this installer.',
      )
    }
    return (command.stdout || '').trim()
  }
}
export async function provision({ folder, state, write, wrangler, dry = false }) {
  const config = join(folder, 'wrangler.json')
  const secrets = join(folder, 'install.json')
  const dbName = state.name + '-db'
  if (!dry) {
    const list = () => JSON.parse(wrangler(['d1', 'list', '--json'], 'Reading your database list'))
    if (!state.db) {
      const match = list().find((db) => db.name === dbName)
      assert(!match || state.pendingDb, 'This database name is taken. No existing database was changed.')
      if (!match) {
        state.pendingDb = true
        write()
        wrangler(['d1', 'create', dbName, '--no-update-config'], 'Creating the squad database')
      }
      state.db = (match || list().find((db) => db.name === dbName))?.uuid
      assert(
        idPattern.test(state.db),
        'The new database isn’t visible yet. Reopen the installer to resume.',
      )
      delete state.pendingDb
      write()
    } else
      assert(
        list().some((db) => db.name === dbName && db.uuid === state.db),
        'The original database is missing. Check your Cloudflare account before trying again.',
      )
  }
  save(config, configFor(folder, state))
  if (!dry)
    wrangler(
      ['d1', 'migrations', 'apply', 'DB', '--remote', '--config', config],
      'Preparing the squad database',
    )
  if (state.code) save(secrets, { RIOT_INSTALL_HASH: sha(state.code).digest('base64') })
  const args = [
    'deploy',
    '--config',
    config,
    '--strict',
    ...(state.code ? ['--secrets-file', secrets] : []),
  ]
  if (dry) args.push('--dry-run', '--outdir', join(folder, 'bundle'))
  const out = wrangler(args, 'Deploying Padel Riot')
  if (dry) {
    assert(!out.includes(state.code), 'Setup credential leaked into build output.')
    return
  }
  const events = join(folder, 'events.ndjson')
  const entries = existsSync(events)
    ? readFileSync(events, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((row) => JSON.parse(row))
    : []
  const deployment = entries.findLast((e) => e.type === 'deploy' && e.worker_name === state.name)
  state.url = deploymentURL(deployment?.targets || out.split(/\s+/), state.name)
  write()
}

async function finish(state, write, shouldOpen) {
  const url = deploymentURL([state.url], state.name)
  let ready = false
  for (let i = 0; i < 12; i++) {
    try {
      const res = await fetch(url + '/api/riot', {
        redirect: 'error',
        signal: AbortSignal.timeout(4500),
      })
      const status = (await res.json()).lobby?.installation
      if (status === 'claimed') {
        delete state.code
        write()
        ready = true
        break
      }
      if (status === 'ready') {
        ready = true
        break
      }
    } catch {}
    await delay(1800)
  }
  console.log('\nYour clubhouse address is ' + url)
  assert(
    ready,
    'Cloudflare is still getting the app ready. Reopen this installer in a minute to check again.',
  )
  if (state.code) {
    assert(/^[\w-]{43}$/.test(state.code), 'Setup needs the original organiser link.')
    console.log(
      'Finish setup in your browser. Keep the first link private. Only share the invite from the last step.',
    )
  }
  if (shouldOpen) open(url + (state.code ? '/#setup/' + state.code : ''))
}
async function install() {
  const args = process.argv.slice(2)
  const dry = args.includes('--dry-run')
  const silent = args.includes('--no-open')
  const upgrade = args.includes('--update')
  const stateDir = join(
    homedir(),
    '.local',
    'share',
    'padel-riot',
    sha(resolve(root)).digest('hex').slice(0, 16),
  )
  const file = join(stateDir, 'installation.json')
  const state =
    !dry && existsSync(file)
      ? JSON.parse(readFileSync(file, 'utf8'))
      : {
          name: 'padel-riot-' + randomBytes(6).toString('hex'),
          code: randomBytes(32).toString('base64url'),
          db: dry ? '11111111-2222-4333-8444-555555555555' : undefined,
        }
  const write = () => {
    if (!dry) save(file, state)
  }
  if (state.url && !upgrade) return finish(state, write, !silent)
  if (upgrade) assert(state.url, 'Reopen the original installation folder before updating your squad.')
  console.log(
    '\nPADEL RIOT  /  ' +
      (dry ? 'Local install check' : upgrade ? 'Update your clubhouse' : 'Set up your clubhouse') +
      '\n',
  )
  if (!dry) {
    console.log(
      upgrade
        ? 'This updates the app and its database tables.'
        : 'This creates a new Worker and database in your Cloudflare account.',
    )
    console.log('The app address will be reachable by link. Only your approved players can see matches.')
    console.log(
      'Use the free plan for a small trial. Cloudflare usage limits and your existing plan apply.',
    )
    if (!args.includes('--yes') && !/^(?:y|yes)$/i.test(await ask('Continue with Cloudflare? [y/N] ')))
      return
    mkdirSync(stateDir, { recursive: true, mode: 0o700 })
  }
  const folder = mkdtempSync(join(tmpdir(), 'padel-riot-'))
  const env = isolatedEnv(folder)
  const wrangler = wranglerCommands(folder, env)
  let login = false
  try {
    if (!dry) {
      console.log('\n1/3  Sign in on Cloudflare and approve access to deploy.')
      // Explicitly limit Wrangler to the account details, scripts and D1 needed here.
      wrangler(['login', '--use-keyring=false', '--scopes', ...scopes], 'Sign-in', true)
      login = true
      const profile = JSON.parse(wrangler(['whoami', '--json'], 'Finding your Cloudflare account'))
      const account = state.account ?? (await choose(profile.accounts))
      assert(
        profile.accounts.some((a) => a.id === account),
        'Choose the same Cloudflare account you used last time.',
      )
      state.account = account
      env.CLOUDFLARE_ACCOUNT_ID = account
      write()
    }
    console.log(
      '2/3  ' +
        (dry
          ? 'Checking the Worker bundle and site assets locally.'
          : 'Preparing storage and publishing your app.'),
    )
    await provision({ folder, state, write, wrangler, dry })
  } finally {
    try {
      if (login) {
        const result = wrangler(['logout'], 'Signing out of Wrangler')
        assert(result.includes('Successfully logged out'), 'No sign-out confirmation.')
        console.log('Signed out of the temporary deployment session.')
      }
    } catch {
      console.error(
        'Cloudflare didn’t confirm sign-out. Revoke the temporary Wrangler authorisation in your Cloudflare profile.',
      )
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  }
  if (dry) {
    console.log('3/3  Local check passed. No Cloudflare account used.')
    return
  }
  console.log('3/3  Checking the live address.')
  await finish(state, write, !silent)
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  install().catch((e) => {
    console.error('\n' + e.message)
    process.exitCode = 1
  })
}
