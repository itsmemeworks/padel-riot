import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

test('the logo is cut from plain shapes, because Safari blurs masks on sharp screens', () => {
  const folder = new URL('../public/', import.meta.url)
  const art = readdirSync(folder).filter((name) => name.endsWith('.svg'))
  assert.ok(art.length >= 6)
  for (const name of art)
    assert.doesNotMatch(readFileSync(new URL(name, folder), 'utf8'), /<(mask|filter|image)\b/, name)
})
