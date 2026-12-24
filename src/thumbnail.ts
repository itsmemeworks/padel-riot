import { tr } from './language'
// Re-encoding drops EXIF coordinates and keeps uploaded profiles small.
export async function thumbnail(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10000000)
    throw Error(tr('Use a JPEG, PNG or WebP under 10 MB.'))
  let img: ImageBitmap
  try {
    img = await createImageBitmap(file)
  } catch {
    throw Error(tr('We couldn’t open that image. Choose another photo or save it again as a JPEG.'))
  }
  if (img.width * img.height > 50e6) {
    img.close()
    throw Error(tr('Choose a smaller image.'))
  }
  const side = Math.min(img.width, img.height),
    c = document.createElement('canvas')
  c.width = 180
  c.height = 180
  c.getContext('2d')!.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    c.width,
    c.height,
  )
  img.close()
  for (const q of [0.84, 0.66, 0.44]) {
    const s = c.toDataURL('image/jpeg', q)
    if (s.length < 41000) return s
  }
  throw Error(tr('Choose a smaller image.'))
}
