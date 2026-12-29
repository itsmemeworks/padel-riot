import { lazy, useEffect, useState } from 'react'
import { useLanguage } from './language'
import { Invitation } from './Joining'
import { cloud, standalone } from './edition'
import { goto } from './navigation'

const Demo = lazy(async () => ({ default: (await import('./Demo')).Demo }))
const InstallGuide = lazy(async () => ({ default: (await import('./InstallGuide')).InstallGuide }))
const FairPlay = lazy(() => import('./FairPlay'))
const LobbyPage = lazy(() => import('./Lobby'))

export default function App({ route }: { route: string }) {
  const [kind] = route.split('/')
  const lang = useLanguage()
  // The invitation owns the two name fields. Keep that instance alive for
  // the recovery detour only, without writing either name into history.
  const [fromInvite, remember] = useState('')
  useEffect(() => {
    if (kind === 'join') remember(route)
    else if (route !== 'returning') remember('')
  }, [kind, route])
  useEffect(() => {
    if (standalone || !('serviceWorker' in navigator)) return
    let active = true
    const prepare = async () => {
      const worker = (await navigator.serviceWorker.ready).active
      if (active) worker?.postMessage({ action: 'riot-language', lang, offline: kind === 's' })
    }
    const register = async () => {
      try {
        // A changing script URL can retire the worker in the middle of a reload.
        await navigator.serviceWorker.register('/alerts.js')
        await prepare()
      } catch {
        /* A previous worker may still serve the schedule offline. */
      }
    }
    const warm = () => {
      void prepare().catch(() => {})
    }
    void register()
    navigator.serviceWorker.addEventListener('controllerchange', warm)
    window.addEventListener('online', register)
    return () => {
      active = false
      window.removeEventListener('online', register)
      navigator.serviceWorker.removeEventListener('controllerchange', warm)
    }
  }, [lang, kind])
  useEffect(() => {
    window.dispatchEvent(new Event('riot:opened'))
  }, [])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const receive = (e: MessageEvent) => {
      if (e.data?.action === 'riot-open' && /^#s\/[a-f0-9-]{36}\//.test(e.data?.hash)) goto(e.data.hash)
    }
    navigator.serviceWorker.addEventListener('message', receive)
    return () => navigator.serviceWorker.removeEventListener('message', receive)
  }, [])
  if (kind === 'about') return <FairPlay />
  const invite = kind === 'join' ? route : route === 'returning' ? fromInvite : ''
  if (invite) return <Invitation key={invite} route={invite} recovering={route === 'returning'} />
  if (!cloud && kind === 'install') return <InstallGuide practice={route === 'install/practice'} />
  if (kind === 'demo') return <Demo path={route.slice(5)} />
  return <LobbyPage key={kind} route={route} />
}
