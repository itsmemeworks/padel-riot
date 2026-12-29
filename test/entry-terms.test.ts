import assert from 'node:assert/strict'
import test from 'node:test'
import { offerFor } from '../src/offer'

test('only an enabled first month or a legacy free launch can make a trial promise', () => {
  for (const billing of ['beta', 'sandbox', 'production', undefined]) {
    const host = { api: 1, edition: 'cloud', billing }
    assert.equal(offerFor(host).firstMonthFree, billing === 'beta')
    for (const firstMonthFree of [false, true]) {
      assert.equal(offerFor({ ...host, firstMonthFree }).firstMonthFree, firstMonthFree)
      assert.equal(offerFor({ ...host, edition: 'local', firstMonthFree }).firstMonthFree, false)
    }
  }
  for (const api of [undefined, 0, 2]) {
    const incompatible = { api, edition: 'cloud', billing: 'beta' }
    assert.equal(offerFor(incompatible).firstMonthFree, false)
    assert.equal(offerFor({ ...incompatible, firstMonthFree: true }).firstMonthFree, false)
  }
  assert.equal(offerFor({}).firstMonthFree, false)
})
