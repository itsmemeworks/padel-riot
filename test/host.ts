import assert from 'node:assert/strict'
import { sqliteStore } from '../server/local.js'
import { handle, type Runtime } from '../server/api.js'
import type { Reply } from '../shared/protocol.js'
import type { Action } from '../shared/schema.js'
const origin = 'https://squad.example'
export const data = {
  name: 'The Test Club',
  admin: 'Liv',
  settings: { capacity: 8, chat: true, history: false, photos: false, venue: 'The club' },
}
export const make = (file = ':memory:', capacity = 8) => {
  const { store, db } = sqliteStore(file)
  let at = Date.parse('2026-11-05T10:00:00Z')
  const rt: Runtime = { secure: true, operator: true, store, now: () => at }
  function client() {
    const cookies = new Map<string, string>()
    let gid = ''
    async function hit(body?: object, query = '', expected = 200, headers: Record<string, string> = {}) {
      const req = new Request(origin + '/api/riot' + query, {
        method: body ? 'POST' : 'GET',
        headers: {
          origin,
          'Content-Type': 'application/json',
          'X-Riot': '1',
          cookie: Array.from(cookies, ([k, v]) => k + '=' + v).join('; '),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      const r = await handle(req, rt)
      const json = (await r.json()) as Reply
      assert.equal(r.status, expected, json.error || 'unexpected status')
      assert.match(r.headers.get('cache-control')!, /no-store/)
      const cookie = r.headers.get('set-cookie')
      if (cookie) {
        assert.match(cookie, /^__Host-riot-.*HttpOnly; SameSite=Lax;.*Secure/)
        const [k, v] = cookie.split(';')[0].split('=')
        if (v) cookies.set(k, v)
        else cookies.delete(k)
      }
      if (json.board) gid = json.board.group.id
      return json
    }
    const write = (action: Action, revision: number, status = 200) =>
      hit({ op: 'action', group: gid, action, revision }, '?sync=2', status)
    const post = (body: object, status = 200) => hit({ group: gid, ...body }, '', status)
    const get = async (group = gid, status = 200) => hit(undefined, '?group=' + group, status)
    const act = async (action: Action, status = 200, revision?: number) =>
      post({ op: 'action', action, revision: revision || (await get()).board!.revision }, status)
    const create = async (setup?: string, status = 201) =>
      hit(
        { op: 'create', data: { ...data, settings: { ...data.settings, capacity }, setup } },
        '',
        status,
      )
    const mobileHeader = (group: string) => group + '.' + cookies.get('__Host-riot-' + group)
    return { get, hit, post, act, create, write, mobileHeader }
  }
  async function squad(n = 5, named = false) {
    const admin = client()
    const created = named
      ? await admin.hit(
          {
            op: 'create',
            data: { ...data, courtName: data.admin, settings: { ...data.settings, capacity } },
          },
          '',
          201,
        )
      : await admin.create()
    const token = (await admin.post({ op: 'issue', kind: 'invite' })).token!.value
    const group = created.board!.group.id
    const members = [admin]
    for (let i = 1; i < n; i++) {
      const member = client()
      members.push(member)
      const join = await member.post({
        op: 'join',
        name: 'A' + i,
        ...(named ? { courtName: 'A' + String.fromCharCode(96 + i) } : {}),
        group,
        token,
      })
      assert.deepEqual(Object.keys(join), ['waiting'])
      const pending = (await admin.get()).board!.pending.at(-1)!
      assert.equal(pending.code, join.waiting!.code)
      await admin.post({ op: 'decide', id: pending.id, accept: true })
      assert.ok((await member.get(group)).board)
    }
    return { members, admin, group, token, recovery: created.token!.value }
  }
  return {
    client,
    rt,
    db,
    squad,
    advance: (t: number) => {
      at += t
    },
  }
}
