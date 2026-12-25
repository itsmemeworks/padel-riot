// Profile pictures as textures. Loaded as ordinary images, so the page's
// security policy doesn't need to allow any network requests from scripts.
import type { Texture } from 'three'
import type { Picture } from '../faces'
import { drawing, texture } from './tools'

const SIZE = 256
const images = new Map<string, Promise<HTMLImageElement>>()
function load(src: string) {
  let image = images.get(src)
  if (!image) {
    image = new Promise((done, failed) => {
      const element = new Image()
      element.onload = () => done(element)
      element.onerror = failed
      element.src = src
    })
    images.set(src, image)
    // A failed download may be tried again by the next court.
    image.catch(() => images.delete(src))
  }
  return image
}
/** Calls back once the picture is ready. If it never is, the plain coin stays. */
export function loadPicture({ src, tile }: Picture, ready: (map: Texture) => void) {
  load(src).then(
    (image) => {
      const w = image.naturalWidth / 3
      const h = image.naturalHeight / 3
      const face = drawing(SIZE, SIZE, (pen) => {
        // The coin shows this circle only.
        pen.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2)
        pen.clip()
        pen.imageSmoothingQuality = 'high'
        pen.drawImage(image, tile[0] * w, tile[1] * h, w, h, 0, 0, SIZE, SIZE)
      })
      ready(texture(face, 4))
    },
    () => {},
  )
}
