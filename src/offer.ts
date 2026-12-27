import { useEffect, useState } from 'react'
import { cloud } from './edition'

declare const __RIOT_FREE_BETA__: boolean

type Offer = { mode: string; firstMonthFree: boolean }
type Terms = { api?: number; edition?: string; billing?: string; firstMonthFree?: boolean }

// A cached client can meet an older paid service. A build without a wallet
// cannot take payments, but this alone says nothing about the first month.
const unknown = {
  mode: typeof __RIOT_FREE_BETA__ !== 'undefined' && __RIOT_FREE_BETA__ ? 'beta' : '',
  firstMonthFree: false,
}

export function offerFor(config: Terms): Offer {
  if (config.api !== 1 || config.edition !== 'cloud') return unknown
  return {
    mode: typeof config.billing === 'string' ? config.billing : '',
    firstMonthFree:
      config.firstMonthFree === true ||
      (config.firstMonthFree === undefined && config.billing === 'beta'),
  }
}

// Share the non-personal terms between entry screens for this document only.
// A failed lookup leaves the price visible and the next screen can retry.
let known: Offer | undefined
let loading: Promise<Offer> | undefined
async function fetchTerms() {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch('/api/config', {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: controller.signal,
    })
    if (!response.ok) return unknown
    const data: Terms = await response.json()
    const offer = offerFor(data)
    if (offer !== unknown) known = offer
    return offer
  } catch {
    return unknown
  } finally {
    window.clearTimeout(timeout)
    loading = undefined
  }
}

export function useOffer(active = true) {
  const [offer, set] = useState(known ?? unknown)
  useEffect(() => {
    if (!cloud || !active) return
    if (known) {
      set(known)
      return
    }
    let current = true
    loading ??= fetchTerms()
    void loading.then((terms) => {
      if (current) set(terms)
    })
    return () => {
      current = false
    }
  }, [active])
  return offer
}
