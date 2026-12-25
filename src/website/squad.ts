// What the visitor calls their squad. It lives in this tab, so every Start free
// on the page can take it along to Cloud. Nothing is stored.
import { useSyncExternalStore } from 'react'
import { cloudSite } from '../../shared/source'
import { hostedLink } from '../siteSamples'

let squad = ''
const readers = new Set<() => void>()
const subscribe = (f: () => void) => {
  readers.add(f)
  return () => {
    readers.delete(f)
  }
}
export function nameSquad(next: string) {
  squad = next
  for (const f of readers) f()
}
export const useSquad = () =>
  useSyncExternalStore(
    subscribe,
    () => squad,
    () => '',
  )
/** Where Start free goes: Cloud's first screen, with the name already filled in. */
export const useStartLink = () => hostedLink(cloudSite, 'create', useSquad().trim())
