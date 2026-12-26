import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { kitRule, blankStyle, samples, sampleRate, squadKit } from '../shared/identity'
import { courtLayout } from '../src/court-layout'
import { audition, cut, changeEnd, adjustClip } from '../src/recording'
import { squadTurf, firstLongLine } from '../src/style-lab'

test('83 • a squad palette changes its own court, never the app, the Cup or its primary actions', () => {
  const sheet = readFileSync('src/squad-style.css', 'utf8')
  assert.doesNotMatch(sheet, /\[data-palette[^\]]*\][^{]*(?:\.cup-banner|\.tab-bar|\.btn\.primary)\b/)
  assert.doesNotMatch(sheet, /\.app\[data-palette[^\]]*\]\s*{[^}]*--(bg|edge|pop|surface):/)
  assert.equal(courtLayout('side', 'squad', 'five', true, 340, 5).key, 'side-pink-night')
  for (const night of [true, false]) {
    for (const palette of ['riot', 'electric', 'mint', 'clay', 'violet'] as const) {
      const expected =
        palette === 'riot'
          ? night
            ? 'pink'
            : 'blue'
          : palette === 'electric'
            ? 'blue'
            : palette === 'clay' && !night
              ? 'brick'
              : palette
      const turf = squadTurf(palette, night)
      assert.equal(
        courtLayout('side', 'squad', 'five', night, 340, 5, 2, 'blue', turf).key,
        'side-' + expected + (night ? '-night' : '-day'),
      )
    }
  }
})
test('the line number points at the line the organiser sees', () => {
  assert.equal(firstLongLine(['', ' short ', '  ' + 'A'.repeat(50) + ' ', 'B'.repeat(51)], 50), 4)
  assert.equal(firstLongLine(['f'.repeat(110)], 110), 0)
})
test('both handles, steps and the audition use the same safe interval', () => {
  const raw = new Float32Array(sampleRate * 5).fill(0.1)
  const a = { start: 1, length: 2 }
  assert.deepEqual(changeEnd(a, 'start', 0.8, 5), { start: 0.8, length: 2.2 })
  assert.deepEqual(changeEnd(a, 'end', 12, 5), { start: 1, length: 3 })
  assert.deepEqual(changeEnd(a, 'start', 4, 5), { start: 2.9, length: 0.1 })
  assert.deepEqual(changeEnd(a, 'end', 0.3, 5), { start: 1, length: 0.1 })
  assert.deepEqual(adjustClip(a, 'start', 9, 5), { start: 3, length: 2 })
  for (const count of [800, 1499, 1600, 5801, 47990, 48000, raw.length]) {
    const duration = count / sampleRate
    for (const amount of [-10, 0, 0.2, 2.28, 60]) {
      const trim = adjustClip(adjustClip(a, 'start', amount, duration), 'length', amount, duration)
      assert.ok(trim.start >= 0 && trim.start + trim.length <= duration + 1e-6 && trim.length <= 3)
      const pcm = cut(raw.subarray(0, count), trim.start, trim.length)
      const clip = audition(pcm)
      assert.equal(clip.length, samples(pcm))
      assert.equal(clip[0], 0)
      assert.equal(clip.at(-1), 0)
      assert.ok(
        kitRule.safeParse(
          squadKit('Volley', { ...blankStyle(), clips: [{ label: 'Go', events: ['draw'] }] }, [pcm]),
        ).success,
      )
    }
  }
})
