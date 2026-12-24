import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOUR, localTime } from '../shared/model.js'
import { make } from './host.js'

for (const cloud of [false, true]) {
  test(
    'settings survive a busy chat and reject an older settings draft · ' +
      (cloud ? 'Cloud' : 'self-hosted'),
    async () => {
      const h = make()
      try {
        h.rt.publicBeta = cloud
        const { admin, members } = await h.squad(2)
        const game = (
          await admin.act({
            type: 'book',
            booking: {
              ...localTime(h.rt.now!() + HOUR),
              minutes: 90,
              venue: 'Harbour',
              court: '1',
              link: '',
            },
          })
        ).game!
        const responses: number[] = []
        for (let i = 1; i <= 12; i++) {
          const draft = (await admin.get()).board!
          h.advance(3000)
          await members[1].act({ type: 'post', game, text: 'Rally ' + i })
          const action = {
            type: 'prefs' as const,
            name: draft.group.name,
            settings: { ...draft.group.settings, venue: 'Court ' + i },
          }
          const saved = await admin.write(action, draft.revision)
          responses.push(saved.settingsRevision!)
          assert.equal((await admin.get()).board!.group.settings.venue, action.settings.venue)
        }
        assert.equal(new Set(responses).size, 12)
        const first = (await admin.get()).board!,
          settings = first.group.settings
        const prefs = {
          type: 'prefs' as const,
          name: first.group.name,
          settings: { ...settings, venue: 'Pier' },
        }
        await admin.act(prefs)
        await members[1].act({ type: 'post', game, text: 'Bring the balls?' })
        assert.equal(
          (await admin.act({ ...prefs, settings }, 409, first.revision)).errorCode,
          'conflict',
        )
        const result = (await admin.get()).board!.group
        assert.equal(result.settings.venue, 'Pier')
        assert.equal(result.games[0].messages?.length, 13)
        await admin.act({ ...prefs, settings: { ...prefs.settings, chat: false } })
        const off = (await admin.get()).board!
        await admin.act({ type: 'enableChat' })
        assert.equal(
          (await admin.act({ ...prefs, settings: off.group.settings }, 409, off.revision)).errorCode,
          'conflict',
        )
      } finally {
        h.db.close()
      }
    },
  )
}
