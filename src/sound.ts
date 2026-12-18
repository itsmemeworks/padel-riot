import { sampleRate } from '../shared/identity.js'
let audio: AudioContext | undefined
export function enableSound() {
  try {
    if ('audioSession' in navigator)
      (navigator as unknown as { audioSession: { type: string } }).audioSession.type = 'playback'
  } catch {}
  try {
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
// Core draw cues are synthesised locally. The page stays silent until a user opts in.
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

let playing: (() => void) | undefined
export function stopClip() {
  playing?.()
  playing = undefined
}
function wav(raw: Uint8Array) {
  const header = new DataView(new ArrayBuffer(44))
  const word = (n: number, s: string) =>
    [...s].forEach((c, i) => header.setUint8(n + i, c.charCodeAt(0)))
  const u32 = (n: number, v: number) => header.setUint32(n, v, true)
  word(0, 'RIFF')
  u32(4, 36 + raw.length)
  word(8, 'WAVEfmt ')
  u32(16, 16)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  u32(24, sampleRate)
  u32(28, sampleRate * 2)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  word(36, 'data')
  u32(40, raw.length)
  return new Blob([header.buffer, new Uint8Array(raw)], { type: 'audio/wav' })
}
// Use the media path on iOS, where the ringer switch can mute a Web
// Audio-only session. Fallback to the unlocked context when autoplay is blocked.
let player: HTMLAudioElement | undefined
export function playClip(data: string, failed?: () => void) {
  if (!data || document.hidden) return
  stopClip()
  enableSound()
  const raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  function bufferPlay() {
    try {
      if (!audio || audio.state === 'closed') return failed?.()
      const view = new DataView(raw.buffer)
      const clip = audio.createBuffer(1, raw.length / 2, sampleRate)
      const target = clip.getChannelData(0)
      for (let i = 0; i < target.length; i++) target[i] = view.getInt16(i * 2, true) / 32768
      const source = audio.createBufferSource(),
        g = audio.createGain()
      source.buffer = clip
      g.gain.value = 0.8
      source.connect(g).connect(audio.destination)
      const stop = () => source.stop()
      playing = stop
      source.onended = () => {
        if (playing === stop) playing = undefined
        source.disconnect()
        g.disconnect()
      }
      source.start()
      const ctx = audio
      if (ctx.state !== 'running')
        setTimeout(() => {
          if (playing === stop && ctx.state !== 'running') {
            stopClip()
            failed?.()
          }
        }, 600)
    } catch {
      failed?.()
    }
  }
  const apple =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
  if (!apple && audio) return bufferPlay()
  const sound = (player ??= new Audio())
  const url = URL.createObjectURL(wav(raw))
  const release = () => {
    if (playing !== release) return
    playing = undefined
    sound.onended = null
    sound.pause()
    sound.removeAttribute('src')
    URL.revokeObjectURL(url)
  }
  playing = release
  sound.src = url
  sound.onended = release
  void sound.play().catch(() => {
    if (playing === release) {
      release()
      bufferPlay()
    }
  })
}
