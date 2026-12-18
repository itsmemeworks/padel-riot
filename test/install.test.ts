import assert from 'node:assert/strict'
import test from 'node:test'
import { digest, handle, secret } from '../server/api.js'
import { newInstallCode, usableCode } from '../shared/install.js'
import { data, make } from './host.js'

test('the generated setup code is copyable and rejects short/default values', () => {
  const codes = Array.from({ length: 300 }, newInstallCode)
  assert.equal(new Set(codes).size, codes.length)
  for (const code of codes) {
    assert.match(code, /^(?:[A-HJ-NP-Z2-9]{4}-){5}[A-HJ-NP-Z2-9]{4}$/)
    assert.ok(usableCode(code))
  }
  for (const s of [
    '',
    'fill-me-in',
    ' '.repeat(28),
    'x'.repeat(26),
    '1234567'.repeat(3),
    'an embedded space is wrong',
  ])
    assert.equal(usableCode(s), false)
})

test('first-run checks reveal no data, guesses fail, server enforces a one-use setup across secret rotation and deletion', async () => {
  const { client, rt, db } = make()
  rt.operator = false
  rt.singleInstall = true
  const guest = client(),
    owner = client()
  const code = newInstallCode()
  const verify = { op: 'verifySetup', setup: code }
  assert.deepEqual((await guest.hit()).lobby, { operator: false, groups: [], installation: 'missing' })
  await guest.hit(verify, '', 400)
  await guest.create(code, 400)
  rt.setupHash = await digest(code)
  assert.deepEqual((await guest.hit()).lobby, { operator: false, groups: [], installation: 'ready' })
  await guest.hit({ ...verify, setup: newInstallCode() }, '', 400)
  await guest.create(undefined, 400)
  await guest.create('wrong', 400)
  for (let i = 0; i < 2; i++) assert.deepEqual(await owner.hit(verify), { verified: true })
  const first = await owner.create(code)
  const publicKey = first.board?.vapid
  assert.match(publicKey!, /^B[A-Za-z0-9_-]{86}$/)
  assert.equal((await owner.get()).board?.vapid, publicKey)
  const row = db.prepare('SELECT * FROM riot_groups').get()!
  assert.ok(!JSON.stringify(row).includes(code))
  assert.ok(!JSON.stringify(row).includes(rt.setupHash))
  assert.ok(!JSON.stringify(first).includes('privateKey'))
  const id = first.board!.group.id
  assert.deepEqual((await guest.hit()).lobby, { operator: false, groups: [], installation: 'claimed' })
  await guest.get(id, 403)
  await guest.hit(verify, '', 400)
  await guest.create(code, 400)
  const another = secret()
  rt.setupHash = await digest(another)
  await guest.create(another, 400)
  await owner.post({ op: 'delete', confirm: data.name })
  await guest.create(another, 400)
  assert.equal((await guest.hit()).lobby?.installation, 'claimed')
  db.close()
})

test('simultaneous organisers cannot claim the same installation even with different valid credentials', async () => {
  const { rt, db } = make()
  const origin = 'https://club.example'
  async function claim() {
    const setup = secret()
    return await handle(
      new Request(origin + '/api/riot', {
        method: 'POST',
        headers: { Origin: origin, 'X-Riot': '1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'create', data: { ...data, setup } }),
      }),
      { ...rt, operator: false, singleInstall: true, setupHash: await digest(setup) },
    )
  }
  const results = await Promise.all([claim(), claim(), claim(), claim()])
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400, 400, 400])
  assert.equal(results.filter((r) => r.headers.has('set-cookie')).length, 1)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM riot_groups').get()!.n, 1)
  db.close()
})

test('verification uses the access rate limit and does not grant host privileges', async () => {
  const { client, rt, db } = make()
  const code = secret(),
    visitor = client()
  rt.setupHash = await digest(code)
  rt.operator = false
  await visitor.hit({ op: 'verifySetup', setup: code }, '', 400)
  rt.singleInstall = true
  const wrong = { op: 'verifySetup', setup: 'guess' }
  for (let i = 1; i < 30; i++) await visitor.hit(wrong, '', 400)
  await visitor.hit({ op: 'verifySetup', setup: code }, '', 429)
  assert.equal((await visitor.hit()).lobby?.operator, false)
  db.close()
})
