import {
  CanvasTexture,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  type MeshPhysicalMaterialParameters,
} from 'three'

export type Pen = CanvasRenderingContext2D
export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const slowDown = (t: number) => 1 - (1 - t) ** 3
export const slowInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
export const steady = (t: number) => t
export const speedUp = (t: number) => t * t
/** How far to move towards a target this frame, whatever the frame rate. */
export const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate)
/** The same "random" numbers on every visit, so the court always looks the same. */
export function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
export function drawing(width: number, height: number, draw?: (pen: Pen) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw?.(canvas.getContext('2d')!)
  return canvas
}
export function texture(canvas: HTMLCanvasElement, sharpness = 8) {
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = sharpness
  return map
}
/** Anton for anything painted on the court. */
export const painted = (size: number) => `${size}px Anton, Impact, sans-serif`
/**
 * The display font may arrive after the court. Draw now, and once more when
 * it lands.
 */
export function withFont(text: string, draw: () => void) {
  draw()
  const font = '40px Anton'
  if (!document.fonts || document.fonts.check(font, text)) return
  document.fonts.load(font, text).then(draw, () => {
    /* The fallback lettering stays. */
  })
}

/**
 * Every lit surface. Three.js reflects the sky in even the dullest material,
 * which turns dark blue grey, so shine is turned down.
 */
export const surface = (options: MeshPhysicalMaterialParameters) =>
  new MeshPhysicalMaterial({ specularIntensity: 0.4, ...options })
