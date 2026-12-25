// The pictures that show up when somebody shares a link, set with the site's
// own court and words. riot-covers.ts opens this page and photographs it.
import { foursome, SPOT } from '../../src/website/court'
import { frameCourts } from '../../src/website/framing'
import { CHALK, LIME, NIGHT, ORANGE } from '../../src/website/kit'
import { createStage } from '../../src/website/world/create'
import type { Sky, View } from '../../src/website/world/types'
import './poster.css'

/** Without words it's the invite. */
export type Words = { title: string; offer: string }
const words = JSON.parse(decodeURIComponent(location.hash.slice(1)) || 'null') as Words | null
const root = document.getElementById('root')!

const add = (tag: string, name: string, text = '', to: HTMLElement = root) => {
  const el = document.createElement(tag)
  el.className = name
  el.textContent = text
  to.append(el)
  return el
}
const court = createStage()
if (!court) throw Error('The pictures need WebGL 2')
const host = add('div', 'court')
court.mount(host)

function set(sky: Sky, turf: string, view: View, room: Parameters<typeof frameCourts>[2]) {
  court!.setSky(sky)
  court!.turf(turf)
  court!.drift(0)
  court!.view(frameCourts(view, 1200 / 630, room), true)
}
const logo = document.createElement('img')
logo.src = '/wordmark-line-on-light.svg'
logo.className = 'logo'
logo.alt = ''
root.append(logo)
root.className = words ? 'share' : 'invite'

if (words) {
  const copy = add('div', 'words')
  const title = add('h1', '', words.title, copy)
  add('b', 'offer', words.offer, copy)
  // As big as it goes under the logo, with no word cut short.
  await document.fonts.ready
  let size = 150
  do title.style.fontSize = --size + 'px'
  while (size > 60 && (copy.offsetTop < 132 || title.scrollWidth > title.clientWidth))
  // The court starts wherever the words stop.
  const line = document.createRange()
  line.selectNodeContents(title)
  const edge = Math.max(...Array.from(line.getClientRects(), (box) => box.right))
  const left = Math.min(0.46, (edge + 12) / 1200)
  set(
    'lime',
    '#2148F5',
    { az: 1.3, el: 0.74, w: 40, sy: 0.03 },
    { left, right: 0.985, top: 0.09, bottom: 0.985 },
  )
  court.stand(foursome(['maya', 'ruby'], ['zoe', 'liv'], 1.35), true, 1.35)
  court.paint(6, 4, LIME, CHALK)
} else {
  // No words, because one picture goes out in every language. Three are on
  // court and the last corner is yours. It never shows who's in the squad.
  set(
    'pink',
    '#2148F5',
    { az: 1.36, el: 0.66, w: 40 },
    { left: 0.03, right: 0.97, top: 0.16, bottom: 1.06 },
  )
  court.stand(
    {
      ruby: [...SPOT.b, 0, LIME, 1.5],
      zoe: [...SPOT.c, 0, ORANGE, 1.5],
      liv: [...SPOT.d, 0, ORANGE, 1.5],
    },
    false,
    1.5,
  )
  court.paint('?', null, LIME, NIGHT)
}
