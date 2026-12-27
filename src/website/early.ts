// The static offer can be used before the main script or the dictionary arrives.
// Register before the form is parsed. Retire these handlers when React takes over.
import { proposal } from './proposal'

let pending: { field: HTMLInputElement; name: string; link: Promise<string> } | undefined
function prepare(form: HTMLFormElement) {
  const field = form.querySelector('input')
  const start = form.querySelector('a')
  if (!field || !start) return
  const name = field.value.trim()
  if (pending?.field === field && pending.name === name) return pending
  const base = start.href.split('#')[0] + '#create'
  start.href = base
  const link = name
    ? proposal(name).then(
        (fragment) => base + fragment,
        () => base,
      )
    : Promise.resolve(base)
  pending = { field, name, link }
  void link.then((href) => {
    if (pending?.link === link && start.isConnected) start.href = href
  })
  return pending
}

const listen = new AbortController()
const options = { signal: listen.signal }
function handle(event: Event) {
  if (!(event.target instanceof Element)) return
  const form = event.target.closest<HTMLFormElement>('form.rw-name')
  if (!form) return
  if (event.type === 'click' && !event.target.closest('a')) return
  const draft = prepare(form)
  if (!draft) return
  if (event.type === 'input') {
    // A reload can cancel this document before pagehide gets a chance to run.
    history.replaceState(
      { ...history.state, riotLabel: draft.field.value, riotLabelTime: Date.now() },
      '',
    )
    return
  }
  if (
    event instanceof MouseEvent &&
    (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button)
  )
    return
  event.preventDefault()
  const label = draft.field.value
  history.replaceState({ ...history.state, riotLabel: label, riotLabelTime: Date.now() }, '')
  void draft.link.then((href) => location.assign(href))
}
// A pointer can still be down on the static button when the interactive
// page is ready. Let the original target receive its click before replacing it.
document.addEventListener(
  'pointerdown',
  (event) => {
    const start =
      event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('.rw-name a') : null
    if (!start || start.hasAttribute('data-pressed')) return
    start.setAttribute('data-pressed', '')
    const finish = () => {
      window.removeEventListener('pointerup', finish, true)
      window.removeEventListener('pointercancel', finish, true)
      window.removeEventListener('blur', finish)
      setTimeout(() => {
        start.removeAttribute('data-pressed')
        start.dispatchEvent(new Event('riot:released'))
      }, 0)
    }
    window.addEventListener('pointerup', finish, true)
    window.addEventListener('pointercancel', finish, true)
    window.addEventListener('blur', finish)
  },
  options,
)
// Match the interactive button. On mobile, losing focus can move the
// button away from the finger before the click is dispatched.
document.addEventListener(
  'mousedown',
  (event) => {
    if (event.target instanceof Element && event.target.closest('.rw-name a')) event.preventDefault()
  },
  options,
)
window.addEventListener(
  'pagehide',
  () => {
    if (pending?.field.isConnected)
      history.replaceState(
        { ...history.state, riotLabel: pending.field.value, riotLabelTime: Date.now() },
        '',
      )
  },
  options,
)
for (const type of ['click', 'input', 'submit']) document.addEventListener(type, handle, options)
document.addEventListener(
  'riot:interactive',
  () => {
    listen.abort()
    pending = undefined
  },
  { once: true },
)
