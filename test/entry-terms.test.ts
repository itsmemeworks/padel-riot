import assert from 'node:assert/strict'
import test from 'node:test'
import { offerFor } from '../src/offer'

test('only an enabled first month or a legacy free launch can make a trial promise', () => {
  for (const billing of ['beta', 'sandbox', 'production', undefined]) {
    const host = { edition: 'cloud', billing }
    assert.equal(offerFor(host).firstMonthFree, billing === 'beta')
    for (const firstMonthFree of [false, true]) {
      assert.equal(offerFor({ ...host, firstMonthFree }).firstMonthFree, firstMonthFree)
      assert.equal(offerFor({ ...host, edition: 'local', firstMonthFree }).firstMonthFree, false)
    }
  }
  assert.equal(offerFor({}).firstMonthFree, false)
})
