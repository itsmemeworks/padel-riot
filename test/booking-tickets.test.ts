import assert from 'node:assert/strict'
import test from 'node:test'
import { bookingReceipt, shareBooking } from '../shared/import.js'
const today = '2026-12-24'

function proof(text: string) {
  const r = bookingReceipt(text, today)
  assert.deepEqual(r.preview, shareBooking(text, today))
  let last = 0
  const words = r.highlights.map(({ field, start, end }) => {
    assert.ok(start >= last && start < end && end <= text.length)
    last = end
    return [field, text.slice(start, end)]
  })
  return { ...r, words }
}
test('match/new · the same words light up on the ticket and the pasted message', () => {
  const text =
    'Your booking is confirmed. Padel, Tuesday 12 January at 19:00 for 90 min. Riverside Padel, Court 3. Players: Maya, Finn, +2'
  const x = proof(text)
  assert.deepEqual(x.preview, {
    day: '2027-01-12',
    time: '19:00',
    minutes: 90,
    venue: 'Riverside Padel',
    court: 'Court 3',
  })
  assert.deepEqual(x.words, [
    ['day', 'Tuesday 12 January'],
    ['time', '19:00'],
    ['time', '90 min'],
    ['venue', 'Riverside Padel'],
    ['court', 'Court 3'],
    ['players', 'Players: Maya, Finn, +2'],
  ])
  assert.equal(x.otherDay, undefined)
  assert.equal(x.checkBooking, true)
  assert.deepEqual(proof(text.replace('Tuesday', 'Wednesday')).otherDay, '2027-01-13')
})
test('match/new · UTF-16 offsets survive forwarding, accents, CRLF, prices and seats with the same digits', () => {
  const text =
    '[19:00, 23/12/2026] Ari: *PARTIDO EN PADEL DEL RÍO*\r\n📅 \u200emiércoles 13 de enero de 2027, 19.00 (90min)\r\n📍 Centro\r\n✅ Luz (3.1)\r\n✅ Max (2.7)\r\nPista 4\r\nhttps://app.playtomic.com/t/example'
  const x = proof(text)
  assert.deepEqual(x.preview, {
    day: '2027-01-13',
    time: '19:00',
    minutes: 90,
    venue: 'Padel Del Río',
    court: 'Pista 4',
    link: 'https://app.playtomic.com/t/example',
  })
  assert.equal(x.otherDay, undefined)
  assert.deepEqual(x.words, [
    ['venue', 'PADEL DEL RÍO'],
    ['day', 'miércoles 13 de enero de 2027'],
    ['time', '19.00'],
    ['time', '90min'],
    ['players', '✅ Luz (3.1)'],
    ['players', '✅ Max (2.7)'],
    ['court', 'Pista 4'],
  ])
})
test('match/new · price, rating, link and roster text cannot act as a booking', () => {
  const link = 'https://app.playtomic.com/t/example?date=2027-02-01&time=10:45'
  const x = proof('£19.30 · 4/4 players\n✅ Court 8 (3.15)\n' + link)
  assert.deepEqual(x.preview, { link })
  assert.deepEqual(x.words, [['players', '✅ Court 8 (3.15)']])
  assert.deepEqual(proof('Players: Jo 08:30, Court 4, 09/01/27').preview, {})
  assert.deepEqual(proof(link).words, [])
})
test('match/new · match the clock range exactly rather than the message time, price or ISO day', () => {
  const x = proof('25/12/26, 7:30 - Jo: £7.30 · 📅 2027-01-14T19:30–21:00')
  assert.deepEqual(x.preview, { day: '2027-01-14', time: '19:30', minutes: 90 })
  assert.deepEqual(x.words, [
    ['day', '2027-01-14'],
    ['time', '19:30–21:00'],
  ])
  assert.deepEqual(proof('torstai 14. tammikuuta 2027, 7.30pm - 9pm').words, [
    ['day', 'torstai 14. tammikuuta 2027'],
    ['time', '7.30pm - 9pm'],
  ])
  assert.deepEqual(proof('Friday 1 January 8.30 – 10 pm').words, [
    ['day', 'Friday 1 January'],
    ['time', '8.30 – 10 pm'],
  ])
})
test('match/new · offer the written weekday next to the date, even at a year boundary', () => {
  assert.equal(proof('Donnerstag 1. Januar 2027').otherDay, '2026-12-31')
  assert.equal(proof('vrijdag 1 januari 2027').otherDay, undefined)
  assert.equal(proof('1 janvier 2027\n✅ Mardi (2.0)').otherDay, undefined)
  assert.deepEqual(proof('📅 7/1 7 to 8 pm').words, [
    ['day', '7/1'],
    ['time', '7 to 8 pm'],
  ])
})

test('match/new · the next real date works in every supported language', () => {
  for (const label of [
    'Tuesday 12 January',
    'martes 12 de enero',
    'martedì 12 gennaio',
    'mardi 12 janvier',
    'terça-feira 12 de janeiro',
    'dinsdag 12 januari',
    'Dienstag 12. Januar',
    'tisdag 12 januari',
    'tirsdag 12. januar',
    'tiistai 12. tammikuuta',
  ]) {
    const x = proof('📆 ' + label + ' · 19:30')
    assert.deepEqual(x.preview, { day: '2027-01-12', time: '19:30' }, label)
    assert.deepEqual(x.words, [
      ['day', label],
      ['time', '19:30'],
    ])
    assert.equal(x.otherDay, undefined)
  }
  assert.equal(shareBooking('29 February 14:30', today).day, '2028-02-29')
  assert.equal(shareBooking('31 April 14:30', today).day, undefined)
})

test('match/new · a confirmed booking names the club independently of the usual venue', () => {
  const text =
    'Your booking at Riverside Padel is confirmed. Date: Thursday 7 January 2027, 19:00 to 20:30. Court 3.'
  const r = proof(text)
  assert.deepEqual(r.preview, {
    day: '2027-01-07',
    time: '19:00',
    minutes: 90,
    venue: 'Riverside Padel',
    court: 'Court 3',
  })
  assert.equal(r.checkBooking, false)
  assert.deepEqual(r.words[0], ['venue', 'Riverside Padel'])
  const forwarded = proof(
    '[16:20, 22/12/2026] Jo: Your booking at São João – Pádel Centre has been confirmed.\r\n📍 North Town\r\n📅 7 January 2027 7–8pm',
  )
  assert.equal(forwarded.preview.venue, 'São João – Pádel Centre')
  assert.deepEqual(forwarded.words[0], ['venue', 'São João – Pádel Centre'])
  for (const unknown of [
    'Your booking is confirmed. Date: Thursday 7 January 2027, 19:00 to 20:30. Court 3.',
    'Your booking at 7pm is confirmed. 7 January 2027. Court 3.',
    'Your booking at 19:00 is confirmed. 7 January 2027. Court 3.',
    'Your booking at Court 3 is confirmed. 7 January 2027, 19:00.',
    '7 January 2027 19:00 to 20:30. Players: Your booking at Random Club is confirmed.',
  ]) {
    const receipt = proof(unknown)
    assert.equal(receipt.preview.venue, undefined)
    assert.equal(receipt.checkBooking, true)
    assert.ok(!receipt.words.some(([field]) => field === 'venue'))
  }
})
