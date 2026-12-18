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
