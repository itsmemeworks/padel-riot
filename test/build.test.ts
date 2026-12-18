import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sourceForBuild, deployForBuild } from '../shared/source.js'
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
test('deploy links are opt-in and accept only bare HTTPS project URLs', () => {
  assert.equal(deployForBuild(), '')
  for (const host of ['github.com', 'gitlab.com']) {
    const url = 'https://' + host + '/squad/league'
    assert.equal(deployForBuild(url), 'https://deploy.workers.cloudflare.com/?url=' + url)
    for (const bad of [
      url + '?key=test',
      url + '#setup',
      url + '/more',
      url.replace('https:', 'http:'),
      url.replace(host, 'private@' + host),
      url.replace('league', '..'),
      url.replace(host, host + '.example.org'),
    ]) {
      assert.throws(() => deployForBuild(bad))
    }
  }
})
