import { useLayoutEffect, useMemo, useRef, useState } from 'react'

// Clipboard and share-sheet promises can settle after a new preview or a
// second click. Only the latest operation on this exact preview may speak.
export function useTransfer(key: string | object | undefined) {
  const preview = useMemo(() => Symbol(), [key])
  const latest = useRef(0)
  const [result, set] = useState<{
    preview: symbol
    words: string
    manual: boolean
    blocked: boolean
  }>()
  useLayoutEffect(() => {
    return () => {
      latest.current++
    }
  }, [preview])
  const note = result?.preview === preview ? result : undefined
  function begin() {
    const action = ++latest.current
    return (words: string, manual = false, blocked = false) => {
      if (action !== latest.current) return
      set({ preview, words, manual, blocked: blocked || !!note?.blocked })
    }
  }
  return { note, begin }
}
