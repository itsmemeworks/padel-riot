import assert from 'node:assert/strict'
import { type Archive, decode } from '../server/archive.js'
import type { Store } from '../server/store.js'
import { make } from './host.js'
// Synthetic history with real draw signatures, full replies and a chat per
// fixture. Used by the upgrade regressions and the multi-year restore drill.
import { type Group, booking, localTime, uid, HOUR, shift } from '../shared/model.js'
import { audit, proofData } from '../shared/rotation.js'

export async function season(g: Group, key: JsonWebKey, now: number, count: number, offset = 0) {
  const signing = await crypto.subtle.importKey(
    'jwk',
    key,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
  const ids = g.order
  const day = localTime(now).day
  for (let k = offset; k < offset + count; k++) {
    const m = booking(
      uid(),
      {
        day: shift(day, -1 - Math.floor((k * 7) / 4)),
        time: '19:00',
        minutes: 90,
        link: '',
        venue: 'Riverside Padel',
        court: 'Court 3',
      },
      g.owner,
    )
    const a = k % ids.length
    const present = ids.slice(a).concat(ids.slice(0, a))
    m.answers = Object.fromEntries(ids.map((p) => [p, true]))
    m.slots = present.slice(0, 4)
    m.waiting = present.slice(4)
    m.rested = [...m.waiting]
    for (const kind of ['rotation', 'shuffle'] as const) {
      if (kind === 'shuffle') {
        m.paired = true
        if (k % 2) [m.slots[1], m.slots[2]] = [m.slots[2], m.slots[1]]
      }
      const d = audit(g, m, kind, m.slots[0], m.starts - (kind === 'rotation' ? 2 : 1) * HOUR)
      d.signature = Buffer.from(
        await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signing, proofData(d)),
      ).toString('base64')
    }
    for (const [i, p] of ids.entries())
      m.predictions[p] = i % 3 ? { sets: [2, 0], winner: 0 } : { sets: [0, 2], winner: 1 }
    m.reactions = { [ids[1]]: '🎾' }
    m.score = {
      sets:
        k % 3
          ? [
              [6, 4],
              [6, 3],
            ]
          : [
              [3, 6],
              [4, 6],
            ],
      timed: false,
      tiebreak: false,
    }
    m.review = {
      at: m.starts + 2 * HOUR,
      by: m.slots[0],
      approved: m.slots,
      acceptedAt: m.starts + 3 * HOUR,
    }
    m.messages = Array.from({ length: 60 }, (_, i) => ({
      id: uid(),
      at: m.starts - 600000 + i * 5000,
      by: ids[i % ids.length],
      text: ('Match ' + k + ' message ' + i + ' · Thursday Club').padEnd(60, '!'),
    }))
    m.seen = Object.fromEntries(ids.map((id) => [id, m.messages!.at(-1)!.id]))
    g.games.push(m)
  }
}
export function fillPhotos(g: Group) {
  g.settings.photos = true
  for (const p of g.players) p.photo = 'data:image/jpeg;base64,/9j/'.padEnd(16000, 'a')
}

type Legacy = { group: Group; privateKey: JsonWebKey; archive?: Archive }

export async function oldClub(count = 79, noticeCount = 89, store?: Store) {
  const host = make(':memory:', 16)
  const { rt } = host
  if (store) rt.store = store
  // Clubs on one local D1 instance represent separate groups of devices.
  rt.ip = '192.0.2.' + noticeCount
  const squad = await host.squad(16)
  const { group, admin } = squad
  const token = (await admin.post({ op: 'issue', kind: 'link' })).token!.value
  const tablet = host.client()
  const signed = (await tablet.post({ op: 'device', group, token })).board!
  const other = signed.devices.find((d) => d.current)!.id
  const row = (await rt.store.read(group))!
  const old = decode<Legacy>(row.body)
  delete old.archive
  const g = old.group
  // The old document genuinely predates court names.
  for (const p of g.players) {
    delete p.courtName
    delete p.confirmCourtName
  }
  const now = rt.now!()
  await season(g, old.privateKey, now, count)
  fillPhotos(g)
  const first = g.games[0]
  const three = first.slots.slice(1)
  first.review = { at: now - 60000, by: three[0], approved: three }
  g.notices = Array.from({ length: noticeCount }, (_, i) => ({
    id: uid(),
    title: 'Test club',
    at: now - i,
    body: 'Fixture',
    read: [],
  }))
  g.cups = [{ id: uid(), roster: g.order, at: first.starts - HOUR, title: 'The Trophy', format: 'mini' }]
  first.cup = g.cups[0].id
  if (count === 79) {
    // The previous document was valid but a final approval could exceed
    // the ceiling. Exercise both a full and a nearly full notification list.
    const remaining = 1810000 - 8 - Buffer.byteLength(JSON.stringify(old))
    const per = Math.floor(remaining / g.players.length)
    for (const [i, p] of g.players.entries()) {
      const size = 16000 + per + Number(i < remaining - per * g.players.length)
      assert.ok(size > 40 && size <= 41000)
      p.photo = 'data:image/jpeg;base64,/9j/'.padEnd(size, 'a')
    }
    assert.equal(Buffer.byteLength(JSON.stringify(old)), 1809992)
  }
  assert.ok(await rt.store.save(group, row.rev, JSON.stringify(old)))
  return { ...host, ...squad, tablet, other, g, first, revision: row.rev + 1 }
}
