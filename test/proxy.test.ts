import assert from 'node:assert/strict'
import test from 'node:test'
import { visitorAddress } from '../server/proxy.js'
import { invitationProof } from '../shared/protocol.js'
import { make } from './host.js'

const proxy = '192.0.2.25'
const person = '198.51.100.9'
const other = '198.51.100.10'

test('two friends can load an invitation behind the same configured proxy', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { group, token } = await h.squad(4)
  const body = { op: 'previewInvite', group, proof: await invitationProof(token) }
  const address = visitorAddress(proxy),
    guest = h.client()
  h.rt.ip = address(proxy, person)
  for (let n = 0; n < 30; n++) await guest.hit(body)
  h.rt.ip = address(proxy, other + ', ' + person)
  await guest.hit(body, '', 429)
  h.rt.ip = address(proxy, other)
  await guest.hit(body)
})

test('only explicitly trusted hops can identify the previous hop', () => {
  assert.equal(visitorAddress()(proxy, person), proxy)
  const address = visitorAddress('192.0.2.25, 2001:db8::22')
  assert.equal(address(proxy, person), person)
  assert.equal(address(person, other), person)
  assert.equal(address(undefined, other), undefined)
  assert.equal(address(proxy, other + ', ' + person + ', 2001:db8::22'), person)
  assert.equal(address('::ffff:192.0.2.25', person), person)
  assert.equal(address('2001:0db8:0::22', '::ffff:198.51.100.10'), other)
  assert.equal(address(proxy, '2001:0DB8:0::1'), '2001:db8::1')
  assert.equal(address(proxy, null), proxy)
  for (const v of [
    'garbage',
    'missing, ',
    '198.51.100.10:88',
    '::1%lo0',
    person + ', broken, 2001:db8::22',
    person + ', , 2001:db8::22',
  ])
    assert.equal(address(proxy, v), proxy, v)
})
test('invalid proxy settings fail before the server starts', () => {
  for (const bad of ['*', 'true', 'proxy.example', '192.0.2.1,,::1', '0.0.0.0/0', '::/0', '::1%eth0'])
    assert.throws(() => visitorAddress(bad), /RIOT_TRUSTED_PROXIES/)
})
