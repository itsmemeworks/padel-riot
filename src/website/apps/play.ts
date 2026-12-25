// "Play the app", from anywhere on the page.
import { director } from '../director'

/** Where the phones are too small to tap, the app opens full screen instead. */
export const PREVIEW = '(max-width: 600px), (max-height: 619px)'

let open: ((from: HTMLElement | null) => void) | null = null
export function onPlay(f: typeof open) {
  open = f
  return () => {
    if (open === f) open = null
  }
}
export function playApp(from: HTMLElement | null = null) {
  if (open && matchMedia(PREVIEW).matches) open(from)
  else director.goto('apps')
}
