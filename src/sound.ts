let audio: AudioContext | undefined
export function enableSound() {
  try {
    if ('audioSession' in navigator)
      (navigator as unknown as { audioSession: { type: string } }).audioSession.type = 'playback'
    audio ??= new AudioContext()
    if (audio.state !== 'running') void audio.resume().catch(() => {})
  } catch {}
}
export function ping(final = false) {
  if (!audio || audio.state !== 'running') return
  const ctx = audio
  for (const [i, hz] of (final ? [330, 494, 659, 988] : [260, 520]).entries()) {
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      when = ctx.currentTime + i * (final ? 0.075 : 0.02)
    o.type = i === 0 ? 'triangle' : 'sine'
    o.frequency.value = hz
    gain.gain.setValueAtTime(0.00001, when)
    gain.gain.exponentialRampToValueAtTime(0.065, when + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.00001, when + (final ? 0.55 : 0.21))
    o.connect(gain).connect(ctx.destination)
    o.start(when)
    o.stop(when + 0.7)
  }
}
// All cues are synthesised locally. The page stays silent until a user opts in.
export function beat(kind: 'count' | 'tick' | 'land' | 'rise' | 'payoff', n = 0) {
  if (!audio || audio.state !== 'running') return
  const a = audio,
    when = a.currentTime
  function blip(
    hz: number,
    to: number,
    vol: number,
    ms: number,
    delay = 0,
    type: OscillatorType = 'sine',
  ) {
    const from = when + delay / 1000,
      end = from + ms / 1000
    const osc = a.createOscillator(),
      g = a.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(hz, from)
    osc.frequency.exponentialRampToValueAtTime(to, from + ms * 0.00076)
    g.gain.setValueAtTime(0.0001, from)
    g.gain.exponentialRampToValueAtTime(vol, from + 0.009)
    g.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(g).connect(a.destination)
    osc.start(from)
    osc.stop(end + 0.03)
  }
  if (kind === 'tick') {
    blip(920 + 40 * n, 535, 0.033, 68, 0, 'triangle')
    return
  }
  if (kind === 'rise') {
    for (let i = 0; i < 7; i++)
      blip(220 * 2 ** (i / 5), 280 * 2 ** (i / 5), 0.029, 238, 85 * i, 'triangle')
    return
  }
  blip(kind === 'count' ? 176 : 210, 48, 0.16, 295)
  if (kind === 'count') blip(330 + 82 * n, 331 + 82 * n, 0.08, 290, 45)
  if (kind === 'land') {
    blip(450, 260, 0.05, 165, 20, 'triangle')
    blip(622, 622, 0.048, 260, 70)
  }
  if (kind === 'payoff') {
    ;[261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
      blip(freq, freq, 0.084, 970, 61 * i, i % 2 ? 'sine' : 'triangle'),
    )
    blip(130.81, 130.81, 0.095, 1440, 55, 'triangle')
  }
}
