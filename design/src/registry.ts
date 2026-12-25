import type { ReactNode } from 'react'
export type Status = 'existing' | 'changed' | 'new' | 'proposed'
/** One screen, sheet or dialog. It renders itself for every platform and size through the kit. */
export type Screen = {
  id: string
  title: string
  section: string
  status?: Status
  kind?: 'page' | 'sheet' | 'dialog' | 'full' | 'system'
  /** Named states. The first is the default. `params` is passed to render. */
  states?: { id: string; name: string; params?: any }[]
  /** Leave out platforms where the screen does not exist, e.g. ['ios','android']. */
  only?: ('ios' | 'android' | 'web')[]
  render: (params: any) => ReactNode
  /** What changed and why, in one or two plain sentences each. */
  why: string
  /** How to build it. Notes for the native apps live with the native apps. */
  build: { all?: string; web?: string }
  /** Motion used on this screen, by name from the motion list. */
  motion?: string[]
}
export type Journey = {
  id: string
  title: string
  who: string
  goal: string
  steps: { screen: string; state?: string; does: string }[]
  edges?: { when: string; screen: string; state?: string; then: string }[]
}
export type Section = { screens: Screen[]; journeys?: Journey[] }
