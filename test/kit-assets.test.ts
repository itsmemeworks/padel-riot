import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { shippedArt } from '../scripts/kit-art'

test('Installer and offline shell can include exactly the built-in court art, never arbitrary uploads', () => {
  const ball = readFileSync('design/assets/ball.webp')
  const photo = readFileSync('design/assets/court/plan-brick-night.webp')
  assert.ok(shippedArt('ball-Wydg012_.webp', ball))
  assert.ok(shippedArt('plan-brick-night-XyZ89__3.webp', photo))
  assert.ok(shippedArt('grain-UJD0885d.png', readFileSync('design/assets/grain.png')))
  for (const name of [
    'plan-brick-night-XyZ89__3.webp',
    'avatar-Wydg012_.webp',
    'ball-Wydg012_.png',
    '../ball-Wydg012_.webp',
    'ball.webp',
    'ball-Wydg012_.webp.map',
    'plan-brick-night-XyZ89__3.webp.js',
  ])
    assert.ok(!shippedArt(name, ball), name)
  assert.equal(shippedArt('ball-Wydg012_.webp', photo), false)
})
