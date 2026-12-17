import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sourceForBuild } from '../shared/source.js'
test('the optional source link is stable, public-facing and never includes access credentials', () => {
  assert.equal(sourceForBuild(), '')
  const link = 'https://source.example/project/archive/12ab.zip'
  assert.equal(sourceForBuild(link), link)
  for (const text of [
    'file:///data',
    'http://host/project',
    '/tmp/project',
    'https://user:password@example.org',
    link + '?signature=private',
    link + '#invite',
  ]) {
    assert.throws(() => sourceForBuild(text), /VITE_RIOT_SOURCE_URL/)
  }
})
