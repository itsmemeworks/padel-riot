import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { languages } from '../src/language.js'
import { call, distinctPhrases } from '../shared/identity.js'
import { alertScript, headings } from '../scripts/alert-worker.js'
import { makeDemo } from '../shared/demo.js'
import { targets } from '../shared/stats.js'
import { message, notify } from '../shared/play.js'

const codes = Object.keys(languages).filter((k) => k !== 'en')
const read = (code: string): Record<string, string> =>
  JSON.parse(readFileSync('src/locales/' + code + '.json', 'utf8'))
test('the three suggested shouts fit the two-word limit in every language', () => {
  for (const code of ['en', ...codes]) {
    const rows = code === 'en' ? null : read(code)
    const choices = ['Vamos!', 'My point!', 'Off glass!'].map((s) => (rows ? rows[s] : s))
    assert.ok(distinctPhrases(choices), code)
    for (const text of choices) assert.ok(call.safeParse(text).success, code + ' ' + text)
  }
})

const slots = (word: string) => (word.match(/\{\d+\}/g) || []).sort()

test('all selectable languages have matching labels, placeholders and spacing', () => {
  assert.deepEqual(
    readdirSync('src/locales')
      .filter((f) => f.endsWith('.json'))
      .sort(),
    codes.map((c) => c + '.json').sort(),
  )
  const reference = Object.keys(read('es')).sort()
  for (const code of codes) {
    const words = read(code)
    assert.deepEqual(Object.keys(words).sort(), reference, code)
    for (const [key, value] of Object.entries(words)) {
      const context = code + ' · ' + key
      assert.equal(typeof value, 'string', context)
      assert.ok(value.trim(), context)
      assert.deepEqual(slots(value), slots(key), context)
      assert.equal(value.startsWith(' '), key.startsWith(' '), context)
      assert.equal(value.endsWith(' '), key.endsWith(' '), context)
      assert.equal(value.split('\n').length, key.split('\n').length, context)
    }
  }
})

test('UI copy, achievements, alerts and system templates have translations', () => {
  const labels = new Set(headings)
  const { group } = makeDemo()
  for (const t of targets(group, group.owner)) {
    labels.add(t.family)
    labels.add(t.title)
    labels.add(t.desc)
  }
  const files = readdirSync('src')
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => 'src/' + f)
  for (const file of [
    ...files,
    'shared/play.ts',
    'shared/runs.ts',
    'shared/highlights.ts',
    'shared/demo.ts',
    'server/api.ts',
  ]) {
    const root = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const fn = node.expression.text
        const args = node.arguments
        function collect(n: ts.Expression | undefined) {
          if (!n) return
          if (ts.isStringLiteral(n)) labels.add((fn === 'shortLabel' ? 'Short · ' : '') + n.text)
          if (ts.isConditionalExpression(n)) {
            collect(n.whenTrue)
            collect(n.whenFalse)
          }
        }
        if (['tr', 'phrase', 'message', 'shortLabel'].includes(fn)) collect(args[0])
        if (fn === 'add' && file === 'shared/highlights.ts') {
          collect(args[0])
          collect(args[2])
        }
        if (fn === 'text' && file === 'shared/runs.ts') collect(args[0])
        if (fn === 'notify' || fn === 'announce') {
          collect(args[1])
          collect(args[2])
        }
        if (fn === 'counted' && ts.isStringLiteral(args[1])) {
          collect(args[1])
          if (args[2]) collect(args[2])
          else labels.add(args[1].text + 's')
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(root)
  }
  const words = read('es')
  assert.deepEqual(
    [...labels].filter((k) => !Object.hasOwn(words, k)),
    [],
  )
})

test('one notice can be read on different devices and the push worker keeps player input literal', async () => {
  const { group } = makeDemo()
  notify(
    group,
    message('{0} is in', 'Set {0}'),
    message('{0} · {1}', { day: '2026-12-23' }, '15:30'),
    123,
  )
  const notice = group.notices[0]
  assert.equal(notice.title, 'Set {0} is in')
  assert.equal(notice.body, 'Wed 23 Dec · 15:30')
  const js = alertScript()
  for (const code of ['en', ...codes]) {
    const result: string[] = []
    let push: ((e: unknown) => void) | undefined
    const self = {
      location: { href: 'https://example.org/alerts.js?lang=' + code },
      registration: {
        showNotification: async (_: string, body: { body: string }) => {
          result.push(body.body)
        },
      },
      addEventListener: (type: string, cb: (e: unknown) => void) => {
        if (type === 'push') push = cb
      },
    }
    runInNewContext(js, { self, URL })
    assert.ok(push)
    const packet = { group: '0'.repeat(36), id: notice.id, body: notice.title, copy: notice.copy?.title }
    let pending: Promise<unknown> | undefined
    push({
      data: { json: () => packet },
      waitUntil: (task: Promise<unknown>) => {
        pending = task
      },
    })
    await pending
    const expected: string =
      code === 'en' ? notice.title : read(code)['{0} is in'].replace('{0}', 'Set {0}')
    assert.deepEqual(result, [expected])
  }
})

test('a closed app opens its own welcome from a localised one-off alert', async () => {
  const js = alertScript(),
    group = '12345678-1010-4010-8010-123456781010'
  for (const code of ['en', ...codes]) {
    const handlers: Record<string, (e: unknown) => void> = {}
    const opened: string[] = []
    const self = {
      location: new URL('https://example.org/alerts.js?lang=' + code),
      clients: { matchAll: async () => [], openWindow: async (url: string) => opened.push(url) },
      registration: {
        showNotification: async (_: string, n: { body: string; data: unknown }) => {
          assert.equal(n.body, code === 'en' ? 'You’re in!' : read(code)['You’re in!'])
          assert.ok(!JSON.stringify(n).includes('Secret court'))
          handlers.notificationclick({
            notification: { close: () => {}, data: n.data },
            waitUntil: (p: Promise<unknown>) => work.push(p),
          })
        },
      },
      addEventListener: (key: string, fn: (e: unknown) => void) => {
        handlers[key] = fn
      },
    }
    const work: Promise<unknown>[] = []
    runInNewContext(js, { self, URL })
    handlers.push({
      data: {
        json: () => ({ group, body: 'You’re in!', other: 'Secret court', welcome: true, id: 'n' }),
      },
      waitUntil: (p: Promise<unknown>) => work.push(p),
    })
    await Promise.all(work)
    assert.deepEqual(opened, ['https://example.org/#s/' + group + '/start'])
  }
})

test('a restarted worker uses the saved public shell language and accepts the next choice', async () => {
  for (const code of ['en', ...codes]) {
    const handlers: Record<string, (e: unknown) => void> = {}
    const notices: string[] = []
    const self = {
      location: new URL('https://example.org/alerts.js'),
      registration: {
        showNotification: async (_: string, n: { body: string }) => {
          notices.push(n.body)
        },
      },
      addEventListener: (name: string, callback: (e: unknown) => void) => {
        handlers[name] = callback
      },
    }
    const caches = { keys: async () => ['other-cache', 'riot-shell-0123456789abcdef-' + code] }
    runInNewContext(alertScript(), { self, caches, URL })
    const tasks: Promise<unknown>[] = []
    const waitUntil = (work: Promise<unknown>) => tasks.push(work)
    const deliver = async () => {
      handlers.push({
        data: { json: () => ({ group: '0'.repeat(36), body: 'Booking updated' }) },
        waitUntil,
      })
      await Promise.all(tasks)
    }
    await deliver()
    const next = code === 'es' ? 'en' : 'es'
    handlers.message({ data: { action: 'riot-language', lang: next }, waitUntil })
    handlers.message({ data: { action: 'riot-language', lang: 'unknown' }, waitUntil })
    await deliver()
    const title = (lang: string) => (lang === 'en' ? 'Booking updated' : read(lang)['Booking updated'])
    assert.deepEqual(notices, [title(code), title(next)])
  }
})
