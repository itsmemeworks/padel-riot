// Profile pictures as textures. Loaded as ordinary images, so the page's
// security policy doesn't need to allow any network requests from scripts.
import type { Texture } from 'three'
import type { Picture } from '../faces'
import { LIME } from '../kit'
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
      const w = image.naturalWidth / (tile ? 3 : 1)
      const h = image.naturalHeight / (tile ? 3 : 1)
      const [column, row] = tile ?? [0, 0]
      const face = drawing(SIZE, SIZE, (pen) => {
        // The coin shows this circle only.
        pen.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2)
        pen.clip()
        pen.imageSmoothingQuality = 'high'
        const draw = (trim = 0) =>
          pen.drawImage(
            image,
            column * w + trim * w,
            row * h + trim * h,
            w - trim * w * 2,
            h - trim * h * 2,
            0,
            0,
            SIZE,
            SIZE,
          )
        draw()
        // The ball has clear space around it. Let it fill the coin.
        if (pen.getImageData(SIZE / 2, 2, 1, 1).data[3] > 200) return
        pen.fillStyle = LIME
        pen.fillRect(0, 0, SIZE, SIZE)
        draw(0.045)
      })
      ready(texture(face, 4))
    },
    () => {},
  )
}
