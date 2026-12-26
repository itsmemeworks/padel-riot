import { useEffect, useMemo, useState } from 'react'
import { AudioLines, Check, ChevronDown, Music2, Play, Plus, Trash2, Volume2, X } from 'lucide-react'
import {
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
import { locale, tr } from './language'
import { cut, recording, waveform } from './recording'
import { enableSound, playClip, stopClip } from './sound'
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
function PlayClip({ data, label }: { data: string; label: string }) {
  const { toast } = useClub()
  return (
    <button
      type="button"
      className="icon-btn clip-play"
      aria-label={tr('Play {0}', label)}
      onClick={() => {
        playClip(data, () => toast(tr('Check the media volume and try again.'), true))
      }}
    >
      <Play size={16} fill="currentColor" />
    </button>
  )
}
function Events({ clip, edit }: { clip: Clip; edit: (clip: Clip) => void }) {
  const names = labels()
  return (
    <>
      <label>
        {tr('Clip name')}
        <input
          maxLength={26}
          value={clip.label}
          onChange={(e) => edit({ ...clip, label: e.target.value })}
        />
      </label>
      <div>
        <b>{tr('Play on')}</b>
        <div className="event-list" role="group" aria-label={tr('Play on')}>
          {cues.map((cue) => {
            const selected = clip.events.includes(cue)
            return (
              <button
                key={cue}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  edit({
                    ...clip,
                    events: selected ? clip.events.filter((c) => c !== cue) : [...clip.events, cue],
                  })
                }
              >
                {selected && <Check size={14} />}
                {names[cue]}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
function Cutter({
  raw,
  initial,
  save,
  close,
  remaining,
}: {
  raw: Float32Array
  initial: string
  save: (clip: Clip, audio: string) => void
  close: () => void
  remaining: number
}) {
  const duration = raw.length / sampleRate
  const limit = Math.min(clipLimit, duration, remaining)
  const [from, setFrom] = useState(0)
  const [length, setLength] = useState(limit)
  const [clip, edit] = useState<Clip>({ label: initial, events: ['teams'] })
  const bars = useMemo(() => waveform(raw), [raw])
  const data = useMemo(() => cut(raw, from, length), [raw, from, length])
  return (
    <div className="clip-trim stack">
      <div className="card-head">
        <b>{tr('Trim clip')}</b>
        <button className="icon-btn" type="button" aria-label={tr('Cancel')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="clip-view">
        <PlayClip label={clip.label || tr('Preview')} data={data} />
        <div className="wave" aria-hidden="true">
          {bars.map((v, i) => (
            <i
              key={i}
              data-in={
                i >= Math.floor((from / duration) * bars.length) &&
                i < ((from + length) / duration) * bars.length
              }
              style={{ height: v + '%' }}
            />
          ))}
        </div>
        <b>{seconds(length)}</b>
      </div>
      {duration > length + 0.001 && (
        <label>
          {tr('Start')} · {seconds(from)}
          <input
            type="range"
            min="0"
            max={Math.max(0, duration - length)}
            step="0.01"
            value={from}
            onChange={(e) => setFrom(+e.target.value)}
          />
        </label>
      )}
      <label>
        {tr('Duration')} · {seconds(length)}
        <input
          type="range"
          min={Math.min(0.1, limit)}
          max={limit}
          step="0.01"
          value={length}
          onChange={(e) => {
            const n = Math.min(+e.target.value, limit)
            setLength(n)
            setFrom(Math.min(from, duration - n))
          }}
        />
      </label>
      <Events clip={clip} edit={edit} />
      <button
        className="btn soft"
        type="button"
        disabled={!clip.label.trim() || !clip.events.length || samples(data) < 800}
        onClick={() => save({ ...clip, label: clip.label.trim() }, data)}
      >
        <Plus />
        {tr('Add clip')}
      </button>
    </div>
  )
}
export function VoiceEditor({
  kit,
  update,
  busy,
}: {
  kit: SquadKit
  update: (k: SquadKit) => void
  busy: (v: boolean) => void
}) {
  const { style, audio } = kit
  const [file, select] = useState<{ raw: Float32Array; name: string }>()
  const [loading, wait] = useState(false)
  const [active, open] = useState<number>()
  const { toast } = useClub()
  const names = labels()
  const used = audio.reduce((n, s) => n + samples(s), 0) / sampleRate
  useEffect(() => () => stopClip(), [])
  return (
    <section className="card stack voice-editor">
      <h2>
        <AudioLines />
        {tr('Squad sounds')}
      </h2>
      <p>{tr('Pick the bit your mates always quote. Only the cuts you save go to the squad.')}</p>
      <label>
        {tr('Sound pack name')}
        <input
          value={style.soundName}
          maxLength={28}
          placeholder={tr('Squad sounds')}
          onChange={(e) => update({ ...kit, style: { ...style, soundName: e.target.value } })}
        />
      </label>
      <div className="stack compact-gap">
        <div className="side-by">
          <b>
            {tr('Clips')} · {audio.length}/{maxClips}
          </b>
          <small>
            {seconds(used)} / {seconds(maxSeconds)}
          </small>
        </div>
        <Meter value={used / maxSeconds} />
        <small>{tr('Up to 3 seconds per clip. Each player can turn them on in My account.')}</small>
      </div>
      {file ? (
        <Cutter
          raw={file.raw}
          initial={file.name}
          remaining={maxSeconds - used}
          close={() => {
            select(undefined)
            stopClip()
            busy(false)
          }}
          save={(clip, pcm) => {
            update({
              ...kit,
              style: { ...style, clips: [...style.clips, clip] },
              audio: [...audio, pcm],
            })
            select(undefined)
            busy(false)
            open(undefined)
            stopClip()
          }}
        />
      ) : (
        audio.length < maxClips &&
        used <= maxSeconds - 0.05 && (
          <label className="btn soft file">
            <Music2 />
            {loading ? tr('Opening recording…') : tr('Choose recording')}
            <input
              type="file"
              accept="audio/*,.m4a,.mp3,.wav"
              disabled={loading}
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                wait(true)
                busy(true)
                open(undefined)
                try {
                  select({ name: f.name.replace(/\.[^.]*$/, '').slice(0, 26), raw: await recording(f) })
                } catch (err) {
                  toast((err as Error).message, true)
                  busy(false)
                } finally {
                  wait(false)
                }
              }}
            />
          </label>
        )
      )}
      <div className="clips">
        {style.clips.map((clip, i) => (
          <div key={i} className="clip-entry">
            <div className="clip-view">
              <PlayClip label={clip.label} data={audio[i]} />
              <button
                className="clip-title"
                type="button"
                aria-expanded={active === i}
                onClick={() => open(active === i ? undefined : i)}
              >
                <span>
                  <b>{clip.label || tr('Clip name')}</b>
                  <small>{clip.events.map((c) => names[c]).join(' · ') || tr('Play on')}</small>
                </span>
                <small>{seconds(samples(audio[i]) / sampleRate)}</small>
                <ChevronDown />
              </button>
            </div>
            {active === i && (
              <div className="stack">
                <Events
                  clip={clip}
                  edit={(next) =>
                    update({
                      ...kit,
                      style: { ...style, clips: style.clips.map((c, j) => (j === i ? next : c)) },
                    })
                  }
                />
                <button
                  className="plain remove-clip"
                  type="button"
                  onClick={() => {
                    stopClip()
                    update({
                      ...kit,
                      style: { ...style, clips: style.clips.filter((_, j) => j !== i) },
                      audio: audio.filter((_, j) => j !== i),
                    })
                    open(undefined)
                  }}
                >
                  <Trash2 />
                  {tr('Remove clip')}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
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
