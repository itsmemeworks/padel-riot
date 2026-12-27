import { invitationProof } from '../shared/protocol.js'
import { playerRGB } from '../shared/avatars.js'
import { parseScore } from '../shared/csv.js'
import { version } from '../shared/release.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { make, data } from './host.js'
import { oldClub } from './season.js'
import { digest, type Runtime } from '../server/api.js'
import { localAPI } from '../server/mobile.js'

import { cupVoid } from '../shared/cup-desk.js'
import type { Game } from '../shared/model.js'

test('void explains a draw and a win on either side, only after a score counts', () => {
  const slots = ['m', 'n', 'p', 'q']
  const game = { slots, score: parseScore('6-1 2-6') } as Game
  assert.deepEqual(cupVoid(game, 1, true), { ended: true, loss: slots })
  game.score = parseScore('6-1 6-2')
  assert.deepEqual(cupVoid(game, 1, false).loss, ['m', 'n'])
  game.cancelled = true
  assert.deepEqual(cupVoid(game, 1, false).loss, [])
})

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
for (const platform of ['iOS', 'Android']) {
  test(platform + ' can show one initial colour from the invite through approval', async (t) => {
    const { rt, db, client, squad } = make(':memory:', 16)
    t.after(() => db.close())
    const { admin, members, group, token } = await squad(6)
    await admin.act({ type: 'retire', player: (await members[2].get()).board!.me })
    const owner = admin.mobileHeader(group)
    const read = async (key: string) =>
      (await call(rt, 'mobile?group=' + group + '&lens=1', key, undefined, platform)).value
    const preview = { op: 'previewInvite', group, proof: await invitationProof(token) }
    const invite = (await call(rt, 'mobile', '', preview, platform)).value.invitation
    const join = await call(rt, 'mobile', '', { op: 'join', group, name: 'Luz', token }, platform)
    assert.equal(join.status, 200)
    const { device } = join.value
    assert.ok(device)
    // As on the phone, the first screen comes from a fresh, scoped GET.
    const { waiting } = await read(device)
    const other = client()
    await other.post({ op: 'join', group, name: 'Kim', token })
    const [first, later] = (await read(owner)).club.pending
    assert.equal(first.code, waiting.code)
    for (const face of [invite, waiting, (await read(device)).waiting, first]) {
      assert.equal(face.colour, 2)
      assert.equal(face.avatarRGB, playerRGB(2))
    }
    assert.equal(later.avatarRGB, undefined)
    assert.equal((await client().post(preview)).invitation?.avatarRGB, undefined)
    assert.equal((await admin.get()).board!.pending[0].avatarRGB, undefined)
    assert.equal(
      (await call(rt, 'mobile', owner, { op: 'decide', group, id: first.id, accept: true }, platform))
        .status,
      200,
    )
    const club = (await read(device)).club
    assert.equal(club.standings.find((p: { name: string }) => p.name === 'Luz').avatarRGB, playerRGB(2))
    assert.equal((await read(owner)).club.pending[0].avatarRGB, playerRGB(6))
  })
}

test('Private multi-squad hosts still accept older raw setup keys at the create step', async () => {
  const { rt, db } = make()
  try {
    const setup = 'legacy-test-value'.repeat(3)
    Object.assign(rt, { operator: false, singleInstall: false, setupHash: await digest(setup) })
    const preview = await call(rt, 'mobile', '', { op: 'verifySetup', setup, link: true })
    assert.ok(preview.status >= 400)
    assert.equal(preview.value.error, 'Use a private setup link on this host.')
    assert.ok(
      (await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup: 'expired'.repeat(5) } }))
        .status >= 400,
    )
    const created = await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup } })
    assert.equal(created.status, 201)
    assert.ok((await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup } })).status >= 400)
  } finally {
    db.close()
  }
})
for (const singleInstall of [true, false]) {
  test(
    'A native client respects ' +
      (singleInstall ? 'one-club setup codes' : 'private setup links') +
      ' and works alongside the web app',
    async () => {
      const { rt, db, client } = make()
      try {
        const code = 'test-token-for-the-operator-only-0000000001'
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
        const verify = { op: 'verifySetup', setup: code, link: true }
        // Unlocking the first form is a read. Neither device may spend the key
        // until the organiser actually saves a squad.
        for (const os of ['iOS', 'Android']) {
          const first = await call(rt, 'mobile', '', verify, os)
          assert.equal(first.status, 200)
          assert.deepEqual(first.value, { verified: true })
          const wrong = await call(rt, 'mobile', '', { ...verify, setup: 'x'.repeat(43) }, os)
          assert(wrong.status >= 400)
          assert.equal(wrong.value.device, undefined)
          assert.equal(wrong.value.verified, undefined)
        }
        assert.equal((await call(rt, 'config')).value.registration, 'setup')
        const a = await call(rt, 'mobile', '', { op: 'create', data: { ...data, setup: code } })
        assert.equal(a.status, 201)
        const { device, group } = a.value
        assert((await call(rt, 'mobile', '', verify)).status >= 400)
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
        assert.deepEqual(
          preview.value.highlights.map((mark: { field: string }) => mark.field),
          ['venue', 'day', 'time', 'time'],
        )
        const next = await call(rt, 'mobile', device, {
          op: 'preview',
          group,
          text: 'Friday 4 November 2028 at 20:30 (90min)\n✅ Clio (2.8)',
        })
        assert.equal(next.value.otherDay, '2028-11-03')
        assert.equal(next.value.checkBooking, true)
        assert.ok(!JSON.stringify(next.value).includes('Clio'))
        assert.equal(next.value.highlights.at(-1).field, 'players')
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
        const account = (await call(rt, p, device)).value.club
        const req = account.pending[0]
        assert.ok(account.inviteUntil > rt.now!())
        assert.ok(!JSON.stringify(account).includes(invite))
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
        assert.equal(android.value.club.inviteUntil, undefined)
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

test('only the organiser sees the expiry of a member link, never its secret, on mobile', async () => {
  const h = make()
  try {
    const { admin, members, group } = await h.squad(4)
    const player = (await members[1].get()).board!.me
    const request = { op: 'reconnect', group, player }
    const key = admin.mobileHeader(group)
    const { reconnect } = (await call(h.rt, 'mobile', key, request)).value
    assert.ok(reconnect.value)
    const path = 'mobile?group=' + group
    const read = async () => (await call(h.rt, path + '&lens=1', key)).value.club
    const club = await read()
    assert.deepEqual(club.reconnectUntil, { [player]: reconnect.until })
    assert(!JSON.stringify(club).includes(reconnect.value))
    assert.equal((await call(h.rt, path, key)).value.club.reconnectUntil, undefined)
    const member = members[1].mobileHeader(group)
    const response = await call(h.rt, path + '&lens=1', member, undefined, 'Android')
    assert.equal(response.value.club.reconnectUntil, undefined)
    await call(h.rt, 'mobile', key, { ...request, cancel: true })
    assert.deepEqual((await read()).reconnectUntil, {})
  } finally {
    h.db.close()
  }
})

test('mobile Cup controls follow the organiser and the fixture, decisions remain in the season', async () => {
  const h = make()
  try {
    const { admin, members, group } = await h.squad(4)
    await admin.act({ type: 'cup', title: 'Midwinter', format: 'mini' })
    const booking = {
      day: '2026-11-05',
      time: '11:00',
      minutes: 60,
      venue: 'The club',
      court: '1',
      link: '',
      timeZone: 'Europe/London',
    }
    const game = (await admin.act({ type: 'book', booking })).game!
    for (const p of members) await p.act({ type: 'answer', game, yes: true })
    await admin.act({ type: 'lock', game, mode: 'rotation', friendly: false })
    await admin.act({ type: 'pair', game })
    const read = async (member = admin, extra = '&lens=1&focus=' + game) =>
      (
        await call(
          h.rt,
          'mobile?group=' + group + '&stats=1' + extra,
          member.mobileHeader(group),
          undefined,
          'Android',
        )
      ).value.club
    assert.equal((await read()).matches[0].cupAction, 'move')
    assert.equal((await read(members[1])).matches[0].cupAction, undefined)
    assert.equal((await read(admin, '&lens=1')).matches[0].cupAction, undefined)
    assert.equal((await read(admin, '&focus=' + game)).matches[0].cupAction, undefined)
    h.advance(3600000)
    await members[1].act({ type: 'score', game, score: parseScore('6-2 6-3') })
    const first = (await read()).matches[0]
    const proposal = parseScore('2-6 3-6')
    await members[2].act({ type: 'suggest', game, round: first.round, score: proposal })
    const scored = (await read()).matches[0]
    assert.deepEqual(scored.cupProposal, proposal)
    assert.equal((await read(members[2])).matches[0].cupProposal, undefined)
    assert.equal(scored.cupAction, 'settle')
    assert.deepEqual(scored.cupVoid, { ended: false, loss: [] })
    await admin.act({ type: 'resolveCup', game, round: scored.round, score: parseScore('2-6 3-6') })
    const member = await read(members[2])
    const details = member.matches[0]
    assert.equal(details.cupAction, undefined)
    assert.equal(details.cupVoid, undefined)
    const current = (await read()).matches[0]
    assert.deepEqual(current.cupVoid, { ended: false, loss: current.slots.slice(2) })
    assert.equal(details.cupDecisions[0].challenge, '2–6  3–6')
    assert.equal((await read()).matches[0].cupProposal, undefined)
    assert.equal(details.cupDecisions[0].after, '2–6  3–6')
    assert.deepEqual(member.stats.cup.decisions, details.cupDecisions)
    await admin.act({ type: 'resolveCup', game, round: details.round, score: null })
    const history = (await read(members[2], '&lens=1')).stats.cup.decisions
    assert.equal(history.length, 2)
    assert.equal(history[1].before, '2–6  3–6')
    assert.equal(history[1].after, undefined)
  } finally {
    h.db.close()
  }
})

test('mobile reads filter a fresh archive once and keep subsequent viewers independent', async (t) => {
  const { rt, db, group, members, admin, g } = await oldClub(32, 7)
  t.after(() => db.close())
  const fixture = g.games.at(-1)!
  const id = (await members[2].get()).board!.me
  const viewer = members[1]
  await viewer.act({ type: 'block', player: id, blocked: true })
  const before = await rt.store.read(group)
  const clone = t.mock.method(globalThis, 'structuredClone')
  const read = async (by: typeof viewer, stats: boolean) => {
    const path = 'mobile?group=' + group + '&focus=' + fixture.id + '&lens=1' + (stats ? '&stats=1' : '')
    const r = await call(rt, path, by.mobileHeader(group), undefined, stats ? 'Android' : 'iOS')
    assert.equal(r.status, 200)
    const club = r.value.club
    assert.equal(club.historyCount, 31)
    assert.equal(!!club.season, stats)
    const messages = club.matches.find((m: Game) => m.id === fixture.id).messages
    return messages.map((m: { by: string }) => m.by)
  }
  const all = fixture.messages!.map((p) => p.by)
  assert.ok(all.includes(id))
  for (const stats of [false, true]) {
    assert.deepEqual(
      await read(viewer, stats),
      all.filter((p) => p !== id),
    )
    assert.deepEqual(await read(admin, stats), all)
  }
  assert.deepEqual(await rt.store.read(group), before)
  // Avoid a second deep copy of every score, prediction and reply on each fresh read.
  const copies = clone.mock.calls.filter(({ arguments: [item] }) => {
    if (!item || typeof item !== 'object' || !('games' in item)) return false
    return Array.isArray(item.games) && item.games.length >= g.games.length
  })
  assert.equal(copies.length, 0)
})
