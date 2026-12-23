import { designVariables, paint } from '../src/design'
import { deepStrictEqual, equal } from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (file: string) => readFileSync(file, 'utf8')
const styles = ['src', 'installer'].flatMap((folder) =>
  readdirSync(folder)
    .filter((file) => file.endsWith('.css'))
    .map((file) => folder + '/' + file),
)

test('captions have a 12px floor, including the compact phone layouts', () => {
  const small: string[] = []
  for (const file of styles) {
    for (const [, value, unit] of read(file).matchAll(
      /font-size:\s*([\d.]+)(px|rem)\s*(?:!important)?;/g,
    )) {
      if (Number(value) * (unit === 'rem' ? 16 : 1) < 12) small.push(file + ' ' + value + unit)
    }
  }
  deepStrictEqual(small, [])
})

test('styles and drawing code share a palette, including the installer and share cards', () => {
  const files = [
    ...styles,
    'index.html',
    'public/riot.webmanifest',
    'installer/welcome.html',
    ...readdirSync('src')
      .filter((file) => /\.tsx?$/.test(file) && file !== 'design.ts')
      .map((file) => 'src/' + file),
  ]
  const literals = /#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgb|hsl)a?\(/i
  deepStrictEqual(
    files.filter((file) => literals.test(read(file))),
    [],
  )
  const sheet = styles.map(read).join('\n')
  for (const family of ['color', 'type', 'space', 'radius', 'shadow']) {
    equal(sheet.includes('var(--' + family + '-'), true, family + ' scale is in use')
  }
})

test('the installer and the app resolve the same shared colour without unused values', () => {
  equal(
    designVariables('a { color: var(--color-ball); background:var(--color-ball) }'),
    ':root{--color-ball:' + paint.ball + ';}',
  )
  equal(designVariables('a { color: var(--custom-button) }'), '')
})

test('alpha is exact and every new reference resolves to a theme or design token', () => {
  equal(
    designVariables('a { color: var(--color-white-a128) }'),
    ':root{--color-white-a128:' + paint.white + '80;}',
  )
  const sheet = styles.map(read).join('\n') + read('installer/welcome.html')
  const used = new Set(
    [
      ...sheet.matchAll(
        /var\((--(?:type|radius|space|shadow|color|kit|match|play|frame|results|control|cup|poll|prize|chart|rival|scorecard|season|setup|site|squad|stories|draw|guide)-[\w-]+)/g,
      ),
    ].map((m) => m[1]),
  )
  const available = designVariables(sheet)
  for (const key of used) equal(available.includes(key + ':') || sheet.includes(key + ':'), true, key)
})
