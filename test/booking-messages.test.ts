import assert from 'node:assert/strict'
import test from 'node:test'
import { shareBooking } from '../shared/import.js'

const today = '2026-12-21'
test('use the first clock in a dotted time range, including a shared suffix', () => {
  for (const time of [
    '7.30pm - 9pm',
    '7.30 – 9 pm',
    '7.30p.m. – 9.00p.m.',
    '7.30 PM to 9:00 PM',
    '7.30–9.00pm',
    '7:30pm–9.00pm',
  ]) {
    assert.deepEqual(shareBooking(time, today), { time: '19:30', minutes: 90 }, time)
  }
  assert.deepEqual(shareBooking('11.30pm - 1am', today), { time: '23:30', minutes: 90 })
  assert.deepEqual(shareBooking('📅 23.12.2026, 9.15am–10.45am', today), {
    day: '2026-12-23',
    time: '09:15',
    minutes: 90,
  })
})

test('a price split is not a booking date, including on a labelled line', () => {
  for (const amount of [
    '£12/4 players',
    '€12/4',
    '$12/4 players',
    '£ 12/4 players',
    '£12.50/4 players',
    '12/4 €',
  ]) {
    assert.deepEqual(shareBooking(amount, today), {}, amount)
    assert.equal(shareBooking('📅 ' + amount + ' · 26/12 · 7pm', today).day, '2026-12-26', amount)
  }
  assert.deepEqual(shareBooking('📅 12/4 £20 7pm-8pm', today), {
    day: '2027-04-12',
    time: '19:00',
    minutes: 60,
  })
  assert.equal(
    shareBooking('4/4 players\n€12/4\n📅 23 Dec, 15:30 (90min)\n✅ Max (2.7)', today).day,
    '2026-12-23',
  )
})
