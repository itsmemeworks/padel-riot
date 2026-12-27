import { useLayoutEffect, useRef } from 'react'
import { useClub } from './context'
import { duringDraft, goto } from './navigation'

// Keep private drafts in memory. Nested editors can identify sibling pages
// that retain their state, such as the town picker on the settings form.
type DraftQuestion = {
  title: string
  leave: string
  stay: string
  retains?: (path: string) => boolean
}
export function useDraftExit(dirty: boolean, copy: DraftQuestion) {
  const { base, path, decide } = useClub()
  const allow = useRef(false)
  const confirming = useRef(false)
  const details = useRef(copy)
  useLayoutEffect(() => {
    allow.current = false
  }, [base, path])
  useLayoutEffect(() => {
    details.current = copy
  })
  useLayoutEffect(() => {
    if (!dirty) return
    const current = base + '/' + path
    const original = history.state
    function change(next: string) {
      if (allow.current || next === current) return false
      const within = next.startsWith(base + '/')
      const retains = details.current.retains
      if (
        retains
          ? within && retains(next.slice(base.length + 1))
          : next.startsWith(base + '/player/') || !(next === base || within)
      )
        return false
      // Browser Back has already moved the URL. Restore the editing entry
      // without changing the destination underneath it, so Back works again.
      const traversed = location.hash !== '#' + current
      if (traversed) {
        try {
          history.pushState(original, '', '#' + current)
        } catch {
          return false
        }
      }
      if (confirming.current) return true
      confirming.current = true
      const { title, leave, stay } = details.current
      void decide(leave, title, true, stay).then((discard) => {
        confirming.current = false
        if (!discard || location.hash !== '#' + current) return
        allow.current = true
        if (traversed) history.back()
        else goto(next)
      })
      return true
    }
    const unload = (e: BeforeUnloadEvent) => {
      if (!allow.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', unload)
    const unregister = duringDraft(change)
    return () => {
      window.removeEventListener('beforeunload', unload)
      unregister()
    }
  }, [dirty, decide, base, path])
  return (continueTo: () => void) => {
    allow.current = true
    continueTo()
  }
}
