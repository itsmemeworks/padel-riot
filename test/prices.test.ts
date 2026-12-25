import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { languages } from '../src/language.js'
import { cloudPlan, currencyOf, passPrices } from '../shared/hosting.js'

const read = (file: string): Record<string, string> => JSON.parse(readFileSync(file, 'utf8'))
const plain = (words: string) => words.replace(/\s/g, ' ')

test('every language shows the price of a pass in its own money', () => {
  assert.equal(Number(passPrices.GBP.price) * 100, cloudPlan.pence)
  for (const code of Object.keys(languages).filter((k) => k !== 'en')) {
    const { shown } = passPrices[currencyOf(code)]
    // The Dutch put the sign first.
    const price = code === 'nl' ? '€ 1,79' : shown
    const words = Object.entries({
      ...read(`src/locales/${code}.json`),
      ...read(`src/website/locales/${code}.json`),
    })
    const priced = words.filter(([key]) => key.includes(passPrices.GBP.shown))
    assert.ok(priced.length >= 8, code)
    for (const [key, text] of priced) assert.ok(plain(text).includes(price), `${code}: ${key}`)
    assert.deepEqual(
      words.filter(([, text]) => text.includes('£')),
      [],
      code,
    )
  }
})
