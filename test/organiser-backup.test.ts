import test from 'node:test'
import assert from 'node:assert/strict'
import { make } from './host.js'

test('only the organiser can see and finish the reminder, and only for the current private link', async () => {
  const { squad, db } = make()
  try {
    const { admin, members, recovery } = await squad(2)
    const first = (await admin.get()).board!.recoveryReminder
    assert.ok(first)
    assert.notEqual(first, recovery)
    assert.equal((await members[1].get()).board!.recoveryReminder, undefined)
    await members[1].post({ op: 'savedRecovery', stamp: first }, 400)
    assert.equal((await admin.get()).board!.recoveryReminder, first)
    const later = (await admin.post({ op: 'issue', kind: 'recovery' })).token!
    assert.ok(later.reminder)
    assert.notEqual(first, later.reminder)
    await admin.post({ op: 'savedRecovery', stamp: first })
    assert.equal((await admin.get()).board!.recoveryReminder, later.reminder)
    await admin.post({ op: 'savedRecovery', stamp: later.reminder })
    assert.equal((await admin.get()).board!.recoveryReminder, undefined)
    assert.ok((await admin.post({ op: 'issue', kind: 'recovery' })).board!.recoveryReminder)
  } finally {
    db.close()
  }
})
