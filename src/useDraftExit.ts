import { useLayoutEffect, useRef } from 'react'
import { useClub } from './context'
import { duringDraft, goto } from './navigation'

// A booking message can contain names and private links. Keep the draft in
// memory and interrupt internal journeys before the router drops the form.
export function useDraftExit(dirty: boolean, copy: { title: string; leave: string; stay: string }) {
  const { base, path, decide } = useClub()
  const allow = useRef(false)
  const confirming = useRef(false)
  const details = useRef(copy)
  useLayoutEffect(() => {
    details.current = copy
  })
  useLayoutEffect(() => {
    if (!dirty) return
    const current = base + '/' + path
    const original = history.state
    function change(next: string) {
      if (
        allow.current ||
        next === current ||
        next.startsWith(base + '/player/') ||
        !(next === base || next.startsWith(base + '/'))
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
