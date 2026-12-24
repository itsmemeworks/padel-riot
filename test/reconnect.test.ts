import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { parseScore } from '../shared/csv.js'
import { HOUR } from '../shared/model.js'
import { digest } from '../server/api.js'
import { make } from './host.js'

test('an organiser can reconnect a member once, preserving their history and revoking old devices and links', async () => {
  const h = make()
  try {
    const { admin, members, group } = await h.squad(4)
    const mate = members[1],
      other = members[2]
    const initial = (await mate.get()).board!
    const player = initial.me
    const bank = await mate.post({ op: 'issue', kind: 'backup' })
    const phone = h.client()
    await phone.post({
      op: 'device',
      group,
      token: (await mate.post({ op: 'issue', kind: 'link' })).token!.value,
    })
    const oldLink = (await mate.post({ op: 'issue', kind: 'link' })).token!.value
    await admin.act({
      type: 'history',
      rows: [
        {
          booking: {
            day: '2026-11-04',
            time: '10:00',
            minutes: 90,
            venue: 'The club',
            court: '1',
            link: '',
          },
          slots: initial.group.players.map((p) => p.id),
          score: parseScore('6-0 6-2'),
        },
      ],
    })
    const request = { op: 'reconnect', player }
    await other.post(request, 400)
    await admin.post({ ...request, player: initial.group.owner }, 400)
    const issued = await admin.post(request)
    const token = issued.reconnect!.value
    assert.equal(issued.reconnect!.until, initial.now + 24 * HOUR)
    assert.equal(issued.board!.reconnectUntil?.[player], issued.reconnect!.until)
    assert(!JSON.stringify(await mate.get()).includes(token))
    assert.equal((await other.get()).board?.reconnectUntil, undefined)
    assert(!(await h.rt.store.read(group))!.body.includes(token))
    await phone.get(group)
    const redeem = { op: 'recover', group, token }
    await other.post(redeem, 403)
    await h.client().post({ op: 'device', group, token }, 403)
    const first = h.client(),
      second = h.client()
    const once = await Promise.allSettled([first.post(redeem), second.post(redeem)])
    assert.equal(once.filter((r) => r.status === 'fulfilled').length, 1)
    const fresh = once.find((r) => r.status === 'fulfilled')!.value
    assert.equal(fresh.board!.me, player)
    assert.equal(fresh.board!.devices.length, 1)
    assert.equal(fresh.board!.group.games[0].slots.includes(player), true)
    assert.deepEqual(fresh.board!.group.games[0].score, parseScore('6-0 6-2'))
    assert.equal(fresh.token?.kind, 'recovery')
    assert.equal((await admin.get()).board?.reconnectUntil?.[player], undefined)
    assert(
      (await other.get()).board!.group.notices.some(
        (n) => n.title === 'Member reconnected' && n.body.includes('A1'),
      ),
    )
    await mate.get(group, 403)
    await phone.get(group, 403)
    await h.client().post({ op: 'recover', group, token: bank.token!.value }, 403)
    await h.client().post({ op: 'device', group, token: oldLink }, 403)
    await h.client().post(redeem, 403)
  } finally {
    h.db.close()
  }
})

test('replacement, cancellation, inactivity, retirement and a handover invalidate a reconnect link', async () => {
  for (const scenario of ['replace', 'cancel', 'expire', 'leave', 'handover', 'backup']) {
    const h = make()
    try {
      const { admin, members, group } = await h.squad(2)
      const mate = members[1],
        player = (await mate.get()).board!.me
      const request = { op: 'reconnect', player }
      const token = (await admin.post(request)).reconnect!.value
      if (scenario === 'replace') await admin.post(request)
      if (scenario === 'cancel') await admin.post({ ...request, cancel: true })
      if (scenario === 'expire') h.advance(24 * HOUR)
      if (scenario === 'leave') await admin.act({ type: 'retire', player })
      if (scenario === 'handover') {
        await admin.post({ op: 'transfer', player })
        await mate.post({ op: 'accept' })
      }
      if (scenario === 'backup') await mate.post({ op: 'issue', kind: 'backup' })
      await h.client().post({ op: 'recover', group, token }, 403)
      if (scenario !== 'leave') await mate.get()
    } finally {
      h.db.close()
    }
  }
})

test('the self-host command writes a private owner link, never a token on stdout or in the database', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'riot-reconnect-'))
  const h = make(join(dir, 'riot.sqlite'))
  // The CLI runs in a separate process and reads the wall clock.
  h.advance(Date.now() - h.rt.now!())
  try {
    const { admin, members, group } = await h.squad(2)
    const original = (await admin.get()).board!.me
    const execute = (...extra: string[]) =>
      spawnSync(process.execPath, ['scripts/reconnect.mjs', ...extra], {
        encoding: 'utf8',
        env: { ...process.env, RIOT_DATA: dir, RIOT_ORIGIN: 'https://squad.example' },
      })
    const file = join(dir, 'owner.txt')
    assert.notEqual(execute('--origin', 'http://untrusted.example', '--output', file).status, 0)
    const created = execute('--output', file)
    assert.equal(created.status, 0, created.stderr)
    const link = readFileSync(file, 'utf8').trim()
    assert(link.startsWith('https://squad.example/#recover/' + group + '/'))
    if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o077, 0)
    const token = link.split('/').at(-1)!
    assert.equal(token.length, 43)
    assert(!created.stdout.includes(token) && !created.stderr.includes(token))
    assert(!(await h.rt.store.read(group))!.body.includes(token))
    assert.notEqual(execute('--output', file).status, 0)
    await admin.get()
    const fresh = await h.client().post({ op: 'recover', group, token })
    assert.equal(fresh.board!.me, original)
    assert.equal(fresh.token!.kind, 'recovery')
    await h.client().post({ op: 'recover', group, token }, 403)
    await admin.get(group, 403)
    await members[1].get()
    const second = join(dir, 'second.txt')
    const issuedAt = Date.now()
    assert.equal(execute('--output', second).status, 0)
    const { organiserReset } = JSON.parse((await h.rt.store.read(group))!.body)
    assert(
      organiserReset.until >= issuedAt + 24 * HOUR && organiserReset.until <= Date.now() + 24 * HOUR,
    )
    h.advance(organiserReset.until - h.rt.now!())
    await h
      .client()
      .post({ op: 'recover', group, token: readFileSync(second, 'utf8').trim().split('/').at(-1) }, 403)
  } finally {
    h.db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a recovery preview reveals just the right name and squad, without redeeming a valid key', async (t) => {
  const h = make()
  t.after(() => h.db.close())
  const { group, admin, members, recovery, token: invite } = await h.squad(3)
  const board = (await members[1].get()).board!
  const player = board.me,
    squad = board.group.name
  const mate = members[1]
  const other = h.client()
  const preview = async (value: string, code = 200) => {
    const proof = await digest('padel-riot/recovery-preview/v1/' + (await digest(value)))
    const result = await other.hit({ op: 'previewRecovery', group, proof }, '', code)
    if (code !== 200) assert(!result.recoveryPreview && !JSON.stringify(result).includes(squad))
    return result
  }
  const issued = (await mate.post({ op: 'issue', kind: 'backup' })).token!.value
  const before = await h.rt.store.read(group)
  assert.deepEqual(await preview(recovery), { recoveryPreview: { player: 'Liv', squad } })
  assert.deepEqual(await preview(issued), { recoveryPreview: { player: 'A1', squad } })
  assert.deepEqual(await h.rt.store.read(group), before)
  await preview(invite, 403)
  await h.client().hit({ op: 'recover', group, token: issued })
  await preview(issued, 403)
  const reconnect = (await admin.post({ op: 'reconnect', player })).reconnect!.value
  assert.deepEqual(await preview(reconnect), { recoveryPreview: { player: 'A1', squad } })
  h.advance(25 * HOUR)
  await preview(reconnect, 403)
})
