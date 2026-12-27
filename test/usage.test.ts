import test from 'node:test'
import assert from 'node:assert/strict'
import { make, data } from './host.js'
import { collector, reportSchema, sendCounts, type Report } from '../server/usage.js'

test('Self-hosted squads stay local until an organiser explicitly shares server counts', async () => {
  const h = make(':memory:', 16)
  const sent: { token: string; body: Report }[] = []
  h.rt.reportUsage = async (token, body) => {
    sent.push({ token, body: reportSchema.parse(body) })
  }
  try {
    const { admin, members, group, recovery } = await h.squad(5)
    const toggle = (enabled: boolean) => ({ op: 'reporting', enabled })
    assert.equal(sent.length, 0)
    assert.equal((await admin.get()).board?.usageSharing, false)
    assert.ok(!h.rt.store || !JSON.parse((await h.rt.store.read(group))!.body).reporting)
    await members[1].post(toggle(true), 400)
    const reply = await admin.post(toggle(true))
    assert.equal(reply.board?.usageSharing, true)
    assert.equal((await members[1].get()).board?.usageSharing, undefined)
    assert.equal(sent.length, 1)
    const { token, body } = sent[0]
    assert.equal(body.data!.players, 5)
    assert.equal(body.data!.places, 16)
    assert.equal(body.data!.matches, 0)
    assert.equal(body.data!.totals.create, undefined)
    assert.ok(!JSON.stringify(reply).includes(token))
    for (const word of [
      data.name,
      data.admin,
      group,
      recovery,
      token,
      'session',
      'The club',
      'privateKey',
      'A2',
    ])
      assert.ok(!JSON.stringify(body).includes(word), word)
    await members[1].post(toggle(false), 400)
    await admin.post({ op: 'issue', kind: 'link' })
    assert.equal(sent.length, 1)
    await admin.post(toggle(false))
    assert.equal(sent.at(-1)!.token, token)
    assert.equal(sent.at(-1)!.body.data, null)
    assert.equal((await admin.get()).board?.usageSharing, false)
    const saved = JSON.parse((await h.rt.store.read(group))!.body)
    assert.equal(saved.reporting, undefined)
    assert.equal(saved.usage, undefined)
    await admin.post({ op: 'issue', kind: 'link' })
    assert.equal(sent.length, 2)
    await admin.post(toggle(true))
    assert.notEqual(sent.at(-1)!.token, token)
    await admin.post({ op: 'delete', confirm: data.name })
    assert.equal(sent.at(-1)!.body.data, null)
  } finally {
    h.db.close()
  }
})
test('Self-host opt-in is optional at setup, a collector outage never prevents play', async () => {
  const h = make(),
    admin = h.client()
  let count = 0
  h.rt.reportUsage = async (_t, b) => {
    count++
    assert.equal(b.data?.players, 1)
    throw Error('offline')
  }
  try {
    const home = await admin.hit({ op: 'create', data, shareUsage: true }, '', 201)
    assert.equal(home.board?.usageSharing, true)
    assert.equal(count, 1)
    const first = await admin.post({ op: 'issue', kind: 'invite' })
    assert.ok(first.token)
    h.advance(3600001)
    await admin.post({ op: 'issue', kind: 'invite' })
    assert.equal(count, 2)
    delete h.rt.reportUsage
    assert.equal((await admin.get()).board?.usageSharing, undefined)
    await admin.post({ op: 'reporting', enabled: true }, 403)
  } finally {
    h.db.close()
  }
})
test('Reporting code never follows redirects and sends only the allowlisted envelope', async () => {
  const records: Request[] = []
  const send = sendCounts(async (url, opts) => {
    records.push(new Request(url, opts))
    return new Response(null, { status: 204 })
  })
  await send('dummy', { version: 1, revision: 7, data: null })
  const r = records[0]
  assert.equal(r.url, collector)
  assert.equal(r.credentials, 'omit')
  assert.equal(r.redirect, 'manual')
  const redirect = sendCounts(async () => Response.redirect('https://example.com/', 307))
  await assert.rejects(redirect('dummy', { version: 1, revision: 7, data: null }))
  assert.equal(r.referrerPolicy, 'no-referrer')
  assert.equal(r.headers.has('cookie'), false)
  await assert.rejects(
    send('dummy', { version: 1, revision: 7, data: null, name: 'Private name' } as Report),
  )
  assert.equal(records.length, 1)
})

test('A delayed upload follows the latest committed counts and cannot undo revocation', async () => {
  const h = make(),
    sent: Report[] = []
  const { admin } = await h.squad(4)
  const read = h.rt.store.usage
  const tasks: Promise<unknown>[] = []
  let release!: () => void
  let hold = new Promise<void>((resolve) => {
    release = resolve
  })
  h.rt.store.usage = async (...args) => {
    await hold
    return read(...args)
  }
  h.rt.reportUsage = async (_token, report) => {
    sent.push(report)
  }
  h.rt.defer = (job) => tasks.push(job)
  try {
    await admin.post({ op: 'reporting', enabled: true })
    await admin.post({ op: 'issue', kind: 'invite' })
    release()
    await Promise.all(tasks)
    assert.equal(sent.length, 1)
    assert.equal(sent[0].data?.totals.invite, 1)
    assert.equal(sent[0].revision, (await admin.get()).board?.revision)
    h.advance(3600001)
    hold = new Promise<void>((resolve) => {
      release = resolve
    })
    await admin.post({ op: 'issue', kind: 'invite' })
    await admin.post({ op: 'reporting', enabled: false })
    release()
    await Promise.all(tasks)
    assert.equal(sent.length, 2)
    assert.equal(sent[1].data, null)
  } finally {
    h.db.close()
  }
})
