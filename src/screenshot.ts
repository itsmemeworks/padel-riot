import { paint } from './design'
import { tr } from './language'
import { screenSchedule } from '../shared/import.js'

// Decode and normalise on the device. Do not put images in application
// state or logs, including in the error path.
export async function readScreen(file: File, today: string, signal: AbortSignal) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 10000000)
    throw Error(tr('Use a JPEG, PNG or WebP under 10 MB.'))
  const error = tr('Couldn’t read a date and time. Paste the full share or enter the details below.')
  const img = await createImageBitmap(file)
  const c = document.createElement('canvas')
  try {
    if (img.width * img.height > 36e6) throw Error(error)
    const scale = Math.min(1, 1560 / img.width, 3200 / img.height)
    c.width = Math.floor(img.width * scale)
    c.height = Math.floor(img.height * scale)
    const ctx = c.getContext('2d')!
    ctx.fillStyle = paint.white
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(img, 0, 0, c.width, c.height)
  } finally {
    img.close()
  }
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'))
  c.width = c.height = 1
  if (!blob || signal.aborted) throw Error(error)
  const pixels = await blob.arrayBuffer()
  if (signal.aborted) throw Error(error)
  const worker = new Worker('/reader/read.js')
  let timer = 0
  try {
    const text = await new Promise<string>((ok, fail) => {
      const stop = () => fail(new Error(error))
      signal.addEventListener('abort', stop, { once: true })
      worker.onmessage = ({ data }) => (typeof data === 'string' ? ok(data) : stop())
      worker.onerror = stop
      timer = window.setTimeout(stop, 32000)
      worker.postMessage(pixels, [pixels])
    })
    const date = screenSchedule(text, today)
    if (!date) throw Error(error)
    return date
  } finally {
    clearTimeout(timer)
    worker.terminate()
  }
}
