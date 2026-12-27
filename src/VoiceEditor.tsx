import { quantity } from './quantities'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Check, FileUp, Minus, Pause, Pencil, Play, Plus, Trash2, Volume2 } from 'lucide-react'
import {
  clean,
  clipLimit,
  cues,
  maxClips,
  maxSeconds,
  sampleRate,
  samples,
  type Cue,
  type Clip,
  type SquadKit,
} from '../shared/identity.js'
import { useClub } from './context'
import { language, locale, tr } from './language'
import { adjustClip, audition, changeEnd, cut, recording, waveform, type Selection } from './recording'
import { enableSound, playClip, stopClip } from './sound'
import { SettingsFoot, SettingTitle } from './SettingList'
import { Meter, Toggle } from './ui'

const labels = (): Record<Cue, string> => ({
  booking: tr('Booking'),
  in: tr('I’m in'),
  out: tr('Can’t play'),
  draw: tr('Countdown'),
  teams: tr('Team reveal'),
  reserve: tr('Sit-out reveal'),
  score: tr('Score sent'),
  approve: tr('Score approved'),
  chat: tr('Match chat'),
  reaction: tr('Match reactions'),
  win: tr('Comeback win'),
})
const seconds = (s: number) => s.toLocaleString(locale(), { maximumFractionDigits: 2 }) + ' s'

const decimal = (s: number) =>
  s.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 2 })
function CueButtons({ clip, edit }: { clip: Clip; edit: (clip: Clip) => void }) {
  const names = labels()
  return (
    <>
      <label>
        {/* Here “Call it” names a clip. The website uses it to predict a winner. */}
        {language() === 'en' ? 'Call it' : tr('Name it')}
        <input
          maxLength={26}
          value={clip.label}
          onChange={(e) => edit({ ...clip, label: e.target.value })}
        />
        <small>{tr('Up to 26 characters')}</small>
      </label>
      <section className="settings-block">
        <h2>{tr('When does it play?')}</h2>
        <div className="settings-box">
          {cues.map((cue) => {
            const selected = clip.events.includes(cue)
            return (
              <button
                key={cue}
                className="setting-line"
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  edit({
                    ...clip,
                    events: selected ? clip.events.filter((c) => c !== cue) : [...clip.events, cue],
                  })
                }
              >
                <span className="setting-name">
                  <b>{names[cue]}</b>
                </span>
                <span className="cue-dot" aria-hidden="true">
                  {selected && <Check size={18} />}
                </span>
              </button>
            )
          })}
        </div>
        <small>{tr('Some phones only play the ones for draws and scores.')}</small>
      </section>
    </>
  )
}

// Nothing is persisted or uploaded until the organiser adds this selection and saves the whole pack.
export type VoiceDraft =
  | { source: Float32Array; label: string }
  | { index: number }
  | { error: string }
  | 'loading'
type Input = { kit: SquadKit; update: (value: SquadKit) => void }
function useListen(selection?: string) {
  const { toast } = useClub()
  const [last, show] = useState('')
  const timer = useRef<number | undefined>(undefined)
  function stop() {
    stopClip()
    window.clearTimeout(timer.current)
    show('')
  }
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      stopClip()
    },
    [selection],
  )
  return (pcm: string, id: string, label: string) => {
    const playing = last === id
    return (
      <button
        type="button"
        className="icon-btn clip-play"
        aria-label={playing ? tr('Stop') : tr('Play {0}', label)}
        onClick={() => {
          stop()
          if (playing) return
          enableSound()
          show(id)
          timer.current = window.setTimeout(stop, (1000 * samples(pcm)) / sampleRate)
          playClip(pcm, () => {
            stop()
            toast(tr('Check the media volume and try again.'), true)
          })
        }}
      >
        {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      </button>
    )
  }
}
function Wave({
  raw,
  time,
  move,
  editing,
}: {
  raw: Float32Array
  time: Selection
  move: (v: Selection) => void
  editing: boolean
}) {
  const bars = useMemo(() => waveform(raw, 64), [raw])
  const duration = raw.length / sampleRate
  const { start, length } = time,
    end = start + length
  const drag = useRef<{ id: number; edge: 'start' | 'end'; original: Selection }>(null)
  function pointer(e: PointerEvent<HTMLDivElement>) {
    if (editing || !e.isPrimary || e.button > 0) return
    const box = e.currentTarget.getBoundingClientRect()
    const at = (duration * (e.clientX - box.left)) / box.width
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { id: e.pointerId, edge: at < (start + end) / 2 ? 'start' : 'end', original: time }
    }
    const grip = drag.current
    if (!grip || grip.id !== e.pointerId) return
    move(changeEnd(grip.original, grip.edge, Math.round(at * 100) / 100, duration))
  }
  return (
    <div
      className={'clip-wave' + (editing ? ' heard' : '')}
      onPointerDown={pointer}
      onPointerMove={pointer}
      onLostPointerCapture={() => {
        drag.current = null
      }}
    >
      {bars.map((h, i) => (
        <i
          aria-hidden="true"
          key={i}
          style={{ height: h + '%' }}
          data-cut={
            i >= Math.floor((start / duration) * bars.length) && i < (end / duration) * bars.length
          }
        />
      ))}
      {!editing && (
        <>
          <div
            className="clip-window"
            style={{ left: (100 * start) / duration + '%', width: (100 * length) / duration + '%' }}
          />
          {(['start', 'end'] as const).map((edge) => {
            const v = edge === 'start' ? start : end
            const max =
              edge === 'start'
                ? Math.max(0, end - Math.min(0.1, end))
                : Math.min(duration, start + clipLimit)
            const min = edge === 'start' ? Math.max(0, end - clipLimit) : Math.min(start + 0.1, duration)
            return (
              <span
                key={edge}
                className={'clip-handle ' + edge}
                role="slider"
                aria-label={edge === 'start' ? tr('Starts at') : tr('Ends at')}
                style={{ left: (100 * v) / duration + '%' }}
                tabIndex={0}
                aria-valuetext={quantity('{0} seconds', decimal(v))}
                aria-valuemin={Math.min(min, v)}
                aria-valuenow={v}
                aria-valuemax={Math.max(max, v)}
                onKeyDown={(e) => {
                  const inc = e.shiftKey ? 0.01 : 0.1
                  const to = (
                    {
                      ArrowLeft: v - inc,
                      ArrowDown: v - inc,
                      ArrowRight: v + inc,
                      ArrowUp: v + inc,
                      PageUp: v + 1,
                      PageDown: v - 1,
                      Home: min,
                      End: max,
                    } as Record<string, number>
                  )[e.key]
                  if (to == null) return
                  e.preventDefault()
                  move(changeEnd(time, edge, to, duration))
                }}
              />
            )
          })}
        </>
      )}
    </div>
  )
}
function Cutter({
  kit,
  update,
  data,
  close,
  dirty,
}: Input & {
  dirty: (value: boolean) => void
  data: { source: Float32Array; label: string } | { index: number }
  close: () => void
}) {
  const { audio, style } = kit
  const index = 'index' in data ? data.index : -1
  const raw = useMemo(
    () => ('source' in data ? data.source : audition(audio[data.index])),
    [audio, data],
  )
  const duration = raw.length / sampleRate
  const used = audio.reduce((n, v, i) => (i === index ? n : n + samples(v)), 0)
  const room = maxSeconds * sampleRate - used
  const [time, set] = useState({ start: 0, length: Math.min(clipLimit, duration) })
  const [clip, edit] = useState<Clip>(() =>
    'label' in data ? { label: data.label, events: [] } : style.clips[index],
  )
  useEffect(() => {
    dirty(index < 0 || JSON.stringify(clip) !== JSON.stringify(style.clips[index]))
    return () => dirty(false)
  }, [index, clip, style.clips, dirty])
  const pcm = useMemo(
    () => (index < 0 ? cut(raw, time.start, time.length) : audio[index]),
    [raw, time, audio, index],
  )
  const listen = useListen(pcm)
  const left = (room - samples(pcm)) / sampleRate
  const good =
    left >= 0 &&
    samples(pcm) >= sampleRate / 20 &&
    clip.events.length > 0 &&
    clean(26).safeParse(clip.label).success
  function step(control: 'start' | 'length', title: string) {
    const value = time[control]
    function nudge(amount: number) {
      const next = adjustClip(time, control, value + amount, duration)
      return (
        <button
          className="icon-btn"
          type="button"
          onClick={() => set(next)}
          disabled={next[control] === value}
          aria-label={amount > 0 ? tr('{0}, a bit more', title) : tr('{0}, a bit less', title)}
        >
          {amount > 0 ? <Plus /> : <Minus />}
        </button>
      )
    }
    return (
      <div className="voice-step">
        <b>{title}</b>
        <span>
          {nudge(-0.1)}
          <output>{seconds(value)}</output>
          {nudge(0.1)}
        </span>
      </div>
    )
  }
  function finish(remove = false) {
    const clips = style.clips.slice(),
      bank = audio.slice()
    if (remove) {
      clips.splice(index, 1)
      bank.splice(index, 1)
    } else if (good) {
      const key = index < 0 ? clips.length : index
      clips[key] = { ...clip, label: clip.label.trim() }
      bank[key] = pcm
    } else return
    update({ ...kit, style: { ...style, clips }, audio: bank })
    close()
  }
  return (
    <>
      <SettingTitle label={index < 0 ? tr('Find the good bit') : style.clips[index].label}>
        {index < 0 && tr('Up to three seconds. Drag the ends.')}
      </SettingTitle>
      <div className="settings-box clip-trim">
        <Wave raw={raw} time={time} move={set} editing={index >= 0} />
        <div className="clip-audio">
          {listen(pcm, pcm, tr('the clip'))}
          <div>
            <b>{quantity('{0} seconds', decimal(time.length))}</b>
            <small>
              {left < 0
                ? quantity('Only {0} seconds left', decimal(room / sampleRate))
                : quantity('{0} seconds left for more', decimal(left))}
            </small>
          </div>
        </div>
        {index < 0 && (
          <>
            {step('start', tr('Starts at'))}
            {step('length', tr('Lasts'))}
          </>
        )}
      </div>
      {left < 0 && (
        <div role="alert" className="setting-alert">
          {tr('Make it shorter, or remove another clip first.')}
        </div>
      )}
      <CueButtons clip={clip} edit={edit} />
      <SettingsFoot>
        <button type="button" className="btn primary" disabled={!good} onClick={() => finish()}>
          {index < 0 ? tr('Add this clip') : tr('Keep the changes')}
        </button>
        {index >= 0 ? (
          <button type="button" className="btn soft remove-clip" onClick={() => finish(true)}>
            <Trash2 />
            {tr('Remove the clip')}
          </button>
        ) : (
          <button type="button" className="btn soft" onClick={close}>
            {tr('Cancel')}
          </button>
        )}
      </SettingsFoot>
    </>
  )
}

export function VoiceEditor({
  kit,
  update,
  active,
  open,
  choose,
  dirty,
}: Input & {
  dirty: (value: boolean) => void
  active?: VoiceDraft
  open: (d?: VoiceDraft) => void
  choose: () => void
}) {
  const { audio, style } = kit
  const used = audio.reduce((n, x) => n + samples(x), 0) / sampleRate
  const names = labels(),
    listen = useListen()
  if (active === 'loading') return <p role="status">{tr('Loading sounds…')}</p>
  if (active && 'error' in active)
    return (
      <>
        <SettingTitle label={tr('That one won’t play.')}>{active.error}</SettingTitle>
        <SettingsFoot>
          <button type="button" className="btn primary" onClick={choose}>
            <FileUp />
            {tr('Choose another')}
          </button>
          <button type="button" className="btn soft" onClick={() => open()}>
            {tr('Back to sounds')}
          </button>
        </SettingsFoot>
      </>
    )
  if (active)
    return <Cutter kit={kit} update={update} data={active} close={() => open()} dirty={dirty} />
  return (
    <div className="setting-series voice-editor">
      {!audio.length && (
        <p>{tr('Pick the bit your mates always quote. Only the cuts you save go to the squad.')}</p>
      )}
      <label>
        {tr('What you call them')}
        <input
          value={style.soundName}
          maxLength={28}
          placeholder={tr('Squad sounds')}
          onChange={(e) => update({ ...kit, style: { ...style, soundName: e.target.value } })}
        />
        <small>{tr('Everyone turns them on for themselves, in Sound.')}</small>
      </label>
      {!!audio.length && (
        <>
          <div>
            <div className="voice-used">
              <b>{audio.length === 1 ? tr('1 clip') : tr('{0} clips', audio.length)}</b>
              <small>{tr('{0} of 24 seconds', decimal(used))}</small>
            </div>
            <Meter value={used / maxSeconds} />
          </div>
          <div className="settings-box">
            {style.clips.map((clip, i) => (
              <div key={i} className="setting-line clip-entry">
                {listen(audio[i], String(i), clip.label)}
                <span className="setting-name">
                  <b>{clip.label}</b>
                  <small>{tr('Plays at: {0}', clip.events.map((c) => names[c]).join(', '))}</small>
                </span>
                <small>{seconds(samples(audio[i]) / sampleRate)}</small>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={tr('Edit “{0}”', clip.label)}
                  onClick={() => open({ index: i })}
                >
                  <Pencil size={18} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      <button type="button" className="btn soft" disabled={audio.length >= maxClips} onClick={choose}>
        <FileUp />
        {audio.length ? tr('Add a recording') : tr('Choose a recording')}
      </button>
      <small>{tr('Three seconds a clip, 24 in total. The original never leaves this device.')}</small>
      {audio.length === maxClips && <p role="status">{tr('Remove a clip before adding another.')}</p>}
    </div>
  )
}
export async function readDraft(file: File): Promise<VoiceDraft> {
  try {
    return { source: await recording(file), label: file.name.replace(/\.[^.]*$/, '').slice(0, 26) }
  } catch (err) {
    return { error: (err as Error).message }
  }
}

export function VoiceSettings() {
  const { voices, g, toast } = useClub()
  if (!g.style?.clips.length) return null
  const { clips } = g.style
  return (
    <>
      <Toggle on={voices.enabled} onChange={voices.choose}>
        {tr('Use them on this device')}
        <small>{tr('Play the squad’s recordings on this device.')}</small>
      </Toggle>
      {voices.enabled &&
        (voices.failed ? (
          <button type="button" className="btn soft" onClick={voices.reload}>
            {tr('Retry loading sounds')}
          </button>
        ) : !voices.recordings ? (
          <small role="status">{tr('Loading sounds…')}</small>
        ) : (
          <div className="sound-board">
            {clips.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  enableSound()
                  playClip(voices.recordings![i], () =>
                    toast(tr('Check the media volume and try again.'), true),
                  )
                }}
              >
                <Volume2 size={16} aria-hidden="true" />
                <span className="setting-name">
                  <b>{c.label}</b>
                  <small>{c.events.map((e) => labels()[e]).join(', ')}</small>
                </span>
                <span className="setting-value">
                  {seconds(samples(voices.recordings![i]) / sampleRate)}
                </span>
              </button>
            ))}
          </div>
        ))}
    </>
  )
}
