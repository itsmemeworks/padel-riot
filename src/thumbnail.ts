import { tr } from './language'

export type Crop = { zoom: number; x: number; y: number }
export const centred: Crop = { zoom: 1, x: 0, y: 0 }
export function fit(img: Pick<ImageBitmap, 'width' | 'height'>, value: Crop) {
  const { width, height } = img
  const zoom = Math.min(4, Math.max(1, value.zoom))
  const side = Math.min(width, height) / zoom
  const clip = (length: number, px: number) =>
    Math.min((length - side) / 2, Math.max((side - length) / 2, px))
  return { zoom, x: clip(width, value.x), y: clip(height, value.y) }
}
export async function openPicture(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10000000)
    throw Error(tr('Use a JPEG, PNG or WebP under 10 MB.'))
  let img: ImageBitmap
  try {
    img = await createImageBitmap(file)
  } catch {
    throw Error(tr('We couldn’t open that image. Choose another photo or save it again as a JPEG.'))
  }
  if (img.width * img.height > 50e6 || !img.width || !img.height) {
    img.close()
    throw Error(tr('Choose a smaller image.'))
  }
  return img
}
export function paintCrop(c: HTMLCanvasElement, img: ImageBitmap, value: Crop) {
  const { width, height } = img
  const { zoom, x, y } = fit(img, value)
  const side = Math.min(width, height) / zoom
  const ctx = c.getContext('2d')
  if (!ctx) throw Error(tr('Choose a smaller image.'))
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(
    img,
    (width - side) / 2 + x,
    (height - side) / 2 + y,
    side,
    side,
    0,
    0,
    c.width,
    c.height,
  )
}
export function cropPhoto(img: ImageBitmap, value: Crop) {
  const c = document.createElement('canvas')
  c.width = 180
  c.height = 180
  paintCrop(c, img, value)
  for (const q of [0.84, 0.66, 0.44]) {
    const s = c.toDataURL('image/jpeg', q)
    if (s.length < 41000 && s.startsWith('data:image/jpeg;base64,')) return s
  }
  throw Error(tr('Choose a smaller image.'))
}
// Re-encoding drops the original metadata. Only the finished square leaves the device.
export async function thumbnail(file: File) {
  const img = await openPicture(file)
  try {
    return cropPhoto(img, centred)
  } finally {
    img.close()
  }
}
