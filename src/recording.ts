import { sampleRate, clipLimit } from '../shared/identity.js'
import { tr } from './language'

// The source recording never leaves this device. Only the chosen mono
// excerpt is eligible for saving. Strip metadata and fade both cut points.
export async function recording(file: File) {
  if (file.size > 8_000_000) throw Error(tr('Use a recording under 8 MB and up to one minute long.'))
  const ctx = new OfflineAudioContext(1, 1, sampleRate)
  let buffer: AudioBuffer
  try {
    buffer = await ctx.decodeAudioData(await file.arrayBuffer())
  } catch {
    throw Error(tr('Couldn’t open that recording. Try MP3, M4A or WAV.'))
  }
  if (buffer.duration > 60 || buffer.duration < 0.05)
    throw Error(tr('Use a recording under 8 MB and up to one minute long.'))
  const out = new Float32Array(buffer.length)
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const ch = buffer.getChannelData(c)
    for (let i = 0; i < out.length; i++) out[i] += ch[i] / buffer.numberOfChannels
  }
  return out
}
export function cut(raw: Float32Array, start: number, length: number) {
  const from = Math.max(0, Math.round(start * sampleRate))
  const end = Math.min(raw.length, from + Math.round(Math.min(length, clipLimit) * sampleRate))
  const view = new DataView(new ArrayBuffer((end - from) * 2))
  let peak = 0
  for (let i = from; i < end; i++) peak = Math.max(peak, Math.abs(raw[i]))
  const amp = Math.min(4, 0.91 / Math.max(peak, 0.001))
  for (let i = from; i < end; i++) {
    const fade = Math.min(1, (i - from) / 110, (end - 1 - i) / 220)
    view.setInt16((i - from) * 2, Math.round(raw[i] * amp * fade * 32767), true)
  }
  const bytes = new Uint8Array(view.buffer)
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}
export function waveform(data: Float32Array, bars = 72) {
  return Array.from({ length: bars }, (_, i) => {
    let peak = 0
    const end = Math.floor(((i + 1) * data.length) / bars)
    for (let j = Math.floor((i * data.length) / bars); j < end; j++)
      peak = Math.max(peak, Math.abs(data[j]))
    return Math.min(100, Math.max(6, Math.sqrt(peak) * 100))
  })
}

// Work in sample frames so the audio on replay has exactly the length we counted.
// A move of the whole selection keeps its length. Grabbing one edge fixes the other.
export type Selection = { start: number; length: number }
const frames = (s: number) => Math.round(s * sampleRate)
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
function span(start: number, end: number) {
  return { start: start / sampleRate, length: (end - start) / sampleRate }
}
export function adjustClip(
  current: Selection,
  control: 'start' | 'length',
  time: number,
  duration: number,
) {
  const n = frames(duration),
    min = Math.min(n, frames(0.05))
  const size = clamp(frames(current.length), min, Math.min(n, frames(clipLimit)))
  const start = clamp(frames(control === 'start' ? time : current.start), 0, n - size)
  const width =
    control === 'start' ? size : clamp(frames(time), min, Math.min(n - start, frames(clipLimit)))
  return span(start, start + width)
}
export function changeEnd(current: Selection, edge: 'start' | 'end', time: number, duration: number) {
  const n = frames(duration),
    min = Math.min(n, frames(0.1)),
    limit = frames(clipLimit)
  const a = frames(current.start),
    b = frames(current.start + current.length)
  return edge === 'start'
    ? span(clamp(frames(time), Math.max(0, b - limit), b - Math.min(b, min)), b)
    : span(a, clamp(frames(time), Math.min(a + min, n), Math.min(a + limit, n)))
}
// A saved clip is already the final cut. Draw its waveform without converting or re-encoding it.
export function audition(pcm: string) {
  const decoded = atob(pcm)
  return Float32Array.from({ length: decoded.length / 2 }, (_, i) => {
    const u = decoded.charCodeAt(2 * i) + 256 * decoded.charCodeAt(2 * i + 1)
    return (u >= 32768 ? u - 65536 : u) / 32768
  })
}
