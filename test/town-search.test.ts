import { test } from 'node:test'
import assert from 'node:assert/strict'
import { courtClock, findTowns, zoneBook } from '../src/town-search.js'
import { courtTowns } from '../shared/court-towns.js'
test('town searches work with local spelling, plain letters and country names', () => {
  const zones = [
    'Europe/Stockholm',
    'Europe/Helsinki',
    'Europe/Lisbon',
    'Europe/Madrid',
    'Australia/Sydney',
  ]
  const search = (lang: string, q: string) =>
    findTowns(zoneBook(lang, 'Europe/Stockholm', 'Europe/Helsinki', 'UK', zones), q)
  assert.deepEqual(
    search('fi', '')
      .slice(0, 2)
      .map((t) => t.town),
    ['Tukholma', 'Helsinki'],
  )
  assert.equal(search('de', 'Spanien')[0].id, 'Europe/Madrid')
  assert.equal(search('sv', 'Finland')[0].town, 'Helsingfors')
  assert.equal(search('fi', 'Ruotsi')[0].id, 'Europe/Stockholm')
  assert.equal(search('fr', 'malaga')[0].id, 'Europe/Madrid')
  assert.equal(search('es', 'Malaga')[0].town, 'Málaga')
  assert.equal(search('it', 'Barcellona')[0].id, 'Europe/Madrid')
  assert.equal(search('da', 'Kobenhavn')[0].id, 'Europe/Copenhagen')
  assert.equal(search('en', 'Newcastle')[0].id, 'Europe/London')
  assert.equal(search('nl', 'Den Haag')[0].id, 'Europe/Amsterdam')
  assert.equal(search('pt', 'Amesterdao')[0].id, 'Europe/Amsterdam')
  assert.equal(search('en', 'Padelville').length, 0)
  for (const row of courtTowns.split('\n')) {
    const [id, code, ...towns] = row.split('\t')
    assert.match(code, /^[A-Z]{2}$/)
    for (const item of towns) assert.ok([1, 10].includes(item.split('|').length), id)
  }
})
test('the time difference accounts for the date line, summer time and fractional zones', () => {
  const winter = Date.UTC(2025, 11, 24, 22, 30),
    summer = Date.UTC(2026, 5, 24, 22, 30)
  assert.deepEqual(courtClock(winter, 'Asia/Kathmandu', 'Europe/London'), {
    clock: '04:15',
    minutes: 345,
    difference: '+5:45',
  })
  assert.equal(courtClock(summer, 'Asia/Kathmandu', 'Europe/London').minutes, 285)
  assert.equal(courtClock(winter, 'America/New_York', 'Asia/Tokyo').difference, '−14:00')
})
