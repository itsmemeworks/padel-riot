import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import ts from 'typescript'
import { languages } from '../src/language.js'

const codes = Object.keys(languages).filter((k) => k !== 'en')
const read = (file: string): Record<string, string> => JSON.parse(readFileSync(file, 'utf8'))
const own = (code: string) => read('src/website/locales/' + code + '.json')
const slots = (word: string) => (word.match(/\{\d+\}/g) || []).sort()

// Every literal passed to tr() or phrase(), plus the sample chat lines, which
// are kept as keys in arrays named SOMETHING_LINES and in the shared evening.
function labels() {
  const found = new Set<string>()
  const files = readdirSync('src/website', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => 'src/website/' + f.replaceAll('\\', '/'))
  for (const file of files) {
    const root = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
    function collect(n: ts.Expression | undefined) {
      if (!n) return
      if (ts.isParenthesizedExpression(n)) collect(n.expression)
      if (ts.isStringLiteralLike(n)) found.add(n.text)
      if (ts.isConditionalExpression(n)) {
        collect(n.whenTrue)
        collect(n.whenFalse)
      }
    }
    function sentences(n: ts.Node) {
      // Names and keys in the same table are single lower-case words.
      if (ts.isStringLiteralLike(n) && !/^[a-z-]+$/.test(n.text)) found.add(n.text)
      ts.forEachChild(n, sentences)
    }
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        if (['tr', 'phrase'].includes(node.expression.text)) collect(node.arguments[0])
        if (node.expression.text === 'line') collect(node.arguments[1])
      }
      if (
        ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.name.text.endsWith('_LINES') &&
        node.initializer
      )
        sentences(node.initializer)
      ts.forEachChild(node, visit)
    }
    visit(root)
  }
  return found
}

test('everything the website says is translated into every language', () => {
  const wanted = labels()
  assert.ok(wanted.size > 200)
  for (const code of codes) {
    const words = { ...read('src/locales/' + code + '.json'), ...own(code) }
    assert.deepEqual(
      [...wanted].filter((k) => !Object.hasOwn(words, k)),
      [],
      code,
    )
  }
})

test('website dictionaries match each other and hold nothing unused or already in the app', () => {
  assert.deepEqual(readdirSync('src/website/locales').sort(), codes.map((c) => c + '.json').sort())
  const wanted = labels()
  const app = read('src/locales/es.json')
  const reference = Object.keys(own('es')).sort()
  assert.deepEqual(
    reference.filter((k) => !wanted.has(k) || Object.hasOwn(app, k)),
    [],
  )
  for (const code of codes) {
    const words = own(code)
    assert.deepEqual(Object.keys(words).sort(), reference, code)
    for (const [key, value] of Object.entries(words)) {
      assert.ok(value.trim(), code + ' · ' + key)
      assert.deepEqual(slots(value), slots(key), code + ' · ' + key)
    }
  }
})
