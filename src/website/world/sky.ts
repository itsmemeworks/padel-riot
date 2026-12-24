// The page's background: flat colour with turf grain and one worn painted
// line. New colours splash in from where the ball lands.
import {
  Color,
  CustomBlending,
  LinearSRGBColorSpace,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
} from 'three'
import type { Clock, Running } from './clock'
import { speedUp } from './tools'
import type { Sky } from './types'

export const SKIES: Record<Sky, string> = {
  lime: '#D8FF3E',
  chalk: '#F5F6FF',
  orange: '#FF7A45',
  lilac: '#CABAFF',
  night: '#0C1240',
  violet: '#6A3BE8',
  pink: '#FF9CCB',
  green: '#1FA870',
  red: '#FF5B3D',
}
// The shader writes straight to the screen, so it needs the colours as they are.
const colour = (sky: Sky) => new Color().setStyle(SKIES[sky], LinearSRGBColorSpace)

const vertexShader = `
varying vec2 v;
void main() {
  v = position.xy * .5 + .5;
  gl_Position = vec4(position.xy, 1., 1.);
}`
// a turns into b inside radius r around o. up is how far the page has scrolled.
const fragmentShader = `
varying vec2 v;
uniform vec3 a, b;
uniform float r, aspect, up, ratio, alpha;
uniform vec2 o;
float hash(vec2 p) {
  p = fract(p * vec2(.1031, .1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 37.);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y
  );
}
void main() {
  // The splash: a ragged edge, then a spray of dots ahead of it.
  vec2 p = vec2(v.x * aspect, v.y);
  float d = length(p - vec2(o.x * aspect, o.y))
    + (noise(p * 4. + 7.) - .5) * .22
    + (noise(p * 19.) - .5) * .07
    + (noise(p * 70.) - .5) * .03;
  float started = step(.0001, r);
  float k = step(d, r) * started;
  vec2 grid = floor(gl_FragCoord.xy / (2. * ratio));
  float spray = smoothstep(r + .34, r, d) * started * .42;
  k = max(k, step(1. - spray, hash(grid + 3.)));
  vec3 c = mix(a, b, k);
  // Grain, blades and a little sand, which scroll with the page.
  float light = dot(c, vec3(.3, .6, .1));
  vec2 q = vec2(grid.x, floor(grid.y - up / 2.));
  c *= 1. + (hash(q) - .5) * .075 + (hash(vec2(q.x, floor(q.y / 7.))) - .5) * .05;
  c = mix(c, vec3(1., .95, .82), step(light < .25 ? .9965 : .988, hash(q + 91.)) * .4);
  c = mix(c, vec3(.04, .06, .2), step(.992, hash(q + 17.)) * .2);
  // One painted line down the side, clear of the words.
  float line = step(abs(v.x - .968), .0035 / aspect * 1.6);
  line *= step(.36, noise(q * .2)) * step(.12, hash(q + 5.));
  c = mix(c, vec3(1.), line * (light > .8 ? .55 : .2));
  gl_FragColor = vec4(c, alpha);
}`

type Splash = { from: Sky; to: Sky; a: Color; b: Color; radius: number; origin: Vector2 }
const calm = (sky: Sky): Splash => ({
  from: sky,
  to: sky,
  a: colour(sky),
  b: colour(sky),
  radius: 0,
  origin: new Vector2(0.5, 0.5),
})

export function createSky(clock: Clock, centre: () => [number, number]) {
  const page = calm('lime')
  const phone = calm('lilac')
  const palette = Object.fromEntries(
    (Object.keys(SKIES) as Sky[]).map((sky) => [sky, colour(sky)]),
  ) as Record<Sky, Color>
  const uniforms = {
    alpha: { value: 1 },
    a: { value: page.a },
    b: { value: page.b },
    r: { value: 0 },
    o: { value: page.origin },
    aspect: { value: 1 },
    up: { value: 0 },
    ratio: { value: 1 },
  }
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
      uniforms,
      vertexShader,
      fragmentShader,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  mesh.layers.enable(1)

  const set = (s: Splash, from: Sky, to: Sky, radius: number, at?: [number, number]) => {
    s.from = from
    s.to = to
    s.a.copy(palette[from])
    s.b.copy(palette[to])
    s.radius = radius
    if (at) s.origin.set(at[0] / clock.width, 1 - at[1] / clock.height)
  }
  let pageMove: Running | null = null
  let phoneMove: Running | null = null
  let now: Sky = 'lime'
  return {
    mesh,
    /** The flat colour behind the words right now. */
    get flat() {
      return SKIES[now]
    },
    scroll(y: number) {
      uniforms.up.value = y
    },
    /** Scrubbed by scrolling. */
    mix(a: Sky, b: Sky, r: number, at?: [number, number]) {
      pageMove?.stop()
      set(page, a, b, r, at)
      now = r > 0 ? b : a
    },
    /** Played once. */
    change(to: Sky) {
      if (to === now) return
      pageMove?.stop()
      set(page, now, to, 0, centre())
      now = to
      const reach = 1.9 * Math.max(1, clock.width / clock.height)
      pageMove = clock.tween(
        650,
        (t) => (page.radius = t * reach),
        () => set(page, to, to, 0),
        speedUp,
      )
    },
    changePhone(to: Sky) {
      if (to === phone.to) return SKIES[to]
      phoneMove?.stop()
      set(phone, phone.to, to, 0, centre())
      phoneMove = clock.tween(
        560,
        (t) => (phone.radius = t * 1.5),
        () => set(phone, to, to, 0),
        speedUp,
      )
      return SKIES[to]
    },
    /** Choose which background the next draw gets. */
    use(which: 'page' | 'phone', alpha: number, ratio: number) {
      const s = which === 'page' ? page : phone
      uniforms.a.value = s.a
      uniforms.b.value = s.b
      uniforms.r.value = s.radius
      uniforms.o.value = s.origin
      uniforms.alpha.value = alpha
      uniforms.ratio.value = ratio
      uniforms.aspect.value = clock.width / clock.height
    },
  }
}
