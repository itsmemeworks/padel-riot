import { useEffect, useRef, useState } from 'react'
import { counts, type Group } from '../shared/model.js'
import type { Action } from '../shared/schema.js'
import type { Cue } from '../shared/identity.js'
import type { ClubProps } from './context'
import { enableSound, playClip, stopClip } from './sound'
import { stash } from './ui'

export function actionCue(action: Action): Cue | undefined {
  switch (action.type) {
    case 'answer':
      return action.yes ? 'in' : 'out'
    case 'book':
      return 'booking'
    case 'approve':
      return 'approve'
    case 'score':
    case 'suggest': {
      const { winner } = counts(action.score)
      const [a, b] = action.score.sets[0] ?? [0, 0]
      return (winner === 0 && a < b) || (winner === 1 && b < a) ? 'win' : 'score'
    }
    case 'react':
      return action.emoji ? 'reaction' : undefined
    case 'post':
      return 'chat'
  }
}
export function useVoices(
  g: Group,
  me: string,
  sound: boolean,
  editing: boolean,
  loadAudio: ClubProps['loadAudio'],
) {
  const key = 'voices:' + g.id + ':' + me
  const [setting, set] = useState({ key, on: stash(key) === '1' })
  const opted = setting.key === key ? setting.on : stash(key) === '1'
  const count = g.style?.clips.length ?? 0
  const enabled = sound && opted && count > 0
  const load = enabled || editing
  const stamp = key + ':' + g.styleAt
  const [bank, store] = useState<{ stamp: string; audio?: string[] }>()
  const [attempt, retry] = useState(0)
  const previous = useRef<number>(-1)
  const recordings = !count ? [] : (g.audio ?? (bank?.stamp === stamp ? bank.audio : undefined))
  const failed = !recordings && bank?.stamp === stamp
  useEffect(() => {
    if (!count || !load || g.audio) {
      store(undefined)
      return
    }
    const controller = new AbortController()
    store(undefined)
    async function fetchAudio() {
      try {
        const audio = await loadAudio?.(g.styleAt!, controller.signal)
        if (!controller.signal.aborted)
          store({ stamp, audio: audio?.length === count ? audio : undefined })
      } catch {
        if (!controller.signal.aborted) store({ stamp })
      }
    }
    void fetchAudio()
    return () => controller.abort()
  }, [stamp, load, count, attempt])
  useEffect(() => {
    function visibility() {
      if (document.hidden) stopClip()
    }
    if (sound) document.addEventListener('pointerdown', enableSound, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    return () => {
      stopClip()
      document.removeEventListener('pointerdown', enableSound)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [stamp, sound, enabled, editing])
  function play(cue: Cue, drawId?: string, call?: string) {
    if (!enabled || !recordings || !g.style || document.hidden) return false
    let choices = g.style.clips
      .map((clip, i) => ({ clip, i }))
      .filter((x) => x.clip.events.includes(cue))
    if (!choices.length && cue === 'win')
      choices = g.style.clips
        .map((clip, i) => ({ clip, i }))
        .filter((x) => x.clip.events.includes('score'))
    if (!choices.length) return false
    const matched = call && choices.find((x) => x.clip.label.toLowerCase() === call.toLowerCase())
    const pool = matched
      ? [matched]
      : drawId || choices.length === 1
        ? choices
        : choices.filter((x) => x.i !== previous.current)
    // A replay of the same draw in the same kit has the same spoken reveal.
    const index = drawId
      ? [...(cue + drawId)].reduce(
          (acc, c) => Math.imul(acc ^ c.charCodeAt(0), 16777619),
          2166136261,
        ) >>> 0
      : Math.floor(Math.random() * pool.length)
    const i = pool[index % pool.length].i
    previous.current = i
    playClip(recordings[i])
    return true
  }
  return {
    enabled,
    recordings,
    failed,
    play,
    reload: () => retry((x) => x + 1),
    choose: (on: boolean) => {
      if (on) enableSound()
      stash(key, on ? '1' : '0')
      set({ key, on })
    },
  }
}
export type Voices = ReturnType<typeof useVoices>
