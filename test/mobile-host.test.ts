import { version } from '../shared/release.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { make, data } from './host.js'
import { digest, type Runtime } from '../server/api.js'
import { localAPI } from '../server/mobile.js'

const host = 'https://padel.example'
async function call(rt: Runtime, path: string, key = '', value?: object, platform = 'iOS') {
  const res = await localAPI(
    new Request(host + '/api/' + path, {
      method: value ? 'POST' : 'GET',
      headers: { 'X-Riot-Native': platform, 'X-Riot-Devices': key, 'Content-Type': 'application/json' },
      body: value ? JSON.stringify(value) : undefined,
    }),
    rt,
  )
  assert(!res.headers.has('set-cookie'))
  assert.match(res.headers.get('cache-control') || '', /no-store/)
  return { status: res.status, value: (await res.json()) as any }
}
for (const singleInstall of [true, false]) {
  test(
    'A native client respects ' +
      (singleInstall ? 'one-club setup codes' : 'private setup links') +
      ' and works alongside the web app',
    async () => {
      const { rt, db, client } = make()
      try {
        const code = 'test-token-for-the-operator-only-00000000001'
        Object.assign(rt, { operator: false, singleInstall })
        assert.equal((await call(rt, 'config')).value.registration, 'missing')
        rt.setupHash = await digest(code)
        const config = await call(rt, 'config')
        assert.deepEqual(config.value, {
          edition: 'self-hosted',
          api: 1,
          version,
          registration: 'setup',
          billing: 'none',
          purchaseEnabled: false,
        })
        assert.equal((await call(rt, 'membership')).status, 404)
        assert.equal((await call(rt, 'mobile', '', { op: 'create', data })).status >= 400, true)
        assert(
          (await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup: 'wrong' } })).status >=
            400,
        )
        const a = await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup: code } })
        assert.equal(a.status, 201)
        const { device, group } = a.value
        assert.equal((await call(rt, 'config')).value.registration, singleInstall ? 'claimed' : 'setup')
        assert(
          (await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup: code } })).status >= 400,
        )
        const p = 'mobile?group=' + group + '&stats=1'
        assert((await call(rt, p)).status >= 400)
        const board = (await call(rt, p, device)).value.club
        assert.equal(board.name, data.name)
        const stamp = a.value.token.reminder
        assert.ok(stamp)
        assert.equal(board.recoveryReminder, stamp)
        assert.equal(board.historyOpen, data.settings.history)
        assert.ok(!JSON.stringify(board).includes(a.value.token.value))
        assert.equal(board.nativeAlerts, false)
        assert.equal(board.stats.rivals.length, 0)
        const preview = await call(rt, 'mobile', device, {
          op: 'preview',
          group,
          text: '*MATCH IN TEST CLUB*\n📅 2028-11-04 20:30 (90min)',
        })
        assert.equal(preview.value.preview.minutes, 90)
        const range = await call(rt, 'mobile', device, {
          op: 'preview',
          group,
          text: '£12/4 players · 7.30pm - 9pm',
        })
        assert.deepEqual(range.value.preview, { time: '19:30', minutes: 90 })
        assert.equal(range.value.checkBooking, true)
        const invite = (await call(rt, 'mobile', device, { op: 'issue', group, kind: 'invite' })).value
          .token.value
        const web = client()
        const pending = await web.post({ op: 'join', group, name: 'Jay', token: invite })
        const req = (await call(rt, p, device)).value.club.pending[0]
        assert.equal(req.code, pending.waiting?.code)
        assert.equal(
          (await call(rt, 'mobile', device, { op: 'decide', group, id: req.id, accept: true })).status,
          200,
        )
        assert.equal((await web.get(group)).board?.group.name, data.name)
        const member = web.mobileHeader(group)
        const android = await call(rt, p, member, undefined, 'Android')
        assert.equal(android.value.club.nickname, 'Jay')
        assert.equal(android.value.club.admin, false)
        assert.equal(android.value.club.recoveryReminder, undefined)
        assert.equal(android.value.club.historyOpen, undefined)
        assert.ok(
          (await call(rt, 'mobile', member, { op: 'savedRecovery', group, stamp }, 'Android')).status >=
            400,
        )
        assert.equal(
          (await call(rt, p, device, undefined, 'Android')).value.club.recoveryReminder,
          stamp,
        )
        assert.equal(
          (await call(rt, 'mobile', device, { op: 'savedRecovery', group, stamp })).status,
          200,
        )
        assert.equal((await call(rt, p, device)).value.club.recoveryReminder, undefined)
        const settings = { ...data.settings, history: true, venue: 'Court North' }
        const save = {
          op: 'action',
          group,
          revision: (await call(rt, p, device)).value.club.revision,
          action: { type: 'prefs', name: data.name, settings },
        }
        assert.equal((await call(rt, 'mobile', device, save, 'Android')).status, 200)
        const changed = (await call(rt, p, device)).value.club
        assert.equal(changed.historyOpen, true)
        assert.equal(changed.venue, 'Court North')
        assert.equal(
          (await call(rt, 'mobile', member, { op: 'eraseProfile', group, confirm: 'Jay' }, 'Android'))
            .value.signedOut,
          true,
        )
        assert((await call(rt, p, member)).status >= 400)
        assert.equal(
          (await call(rt, 'mobile', device, { op: 'delete', group, confirm: data.name })).value
            .signedOut,
          true,
        )
      } finally {
        db.close()
      }
    },
  )
}
test('Host discovery, demo and registration are separate from cookies', async () => {
  const { rt, db } = make()
  try {
    const sample = (await call(rt, 'demo')).value
    assert.equal(sample.club.id, 'sample')
    const r = await localAPI(
      new Request(host + '/api/mobile', { headers: { Cookie: 'riot-x=ignored' } }),
      rt,
    )
    assert.equal(r.status, 403)
    assert.equal((await call(rt, 'config', '', {})).status, 405)
  } finally {
    db.close()
  }
})
