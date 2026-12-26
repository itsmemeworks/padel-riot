import { useRef, useState, useSyncExternalStore } from 'react'
import { Check, Play, RefreshCw } from 'lucide-react'
import { useClub } from './context'
import { changeLanguage, languages, useLanguage, tr, type Language } from './language'
import { Toggle, useReducedMotion } from './ui'
import { NightCourt } from './NightCourt'
import { SettingLine, SettingTitle } from './SettingList'
import { changeTheme, followsDevice, watch } from './Theme'
import { VoiceSettings } from './VoiceEditor'
import { ping, enableSound } from './Draw'

export function useAppearance() {
  const { dark } = useClub()
  const auto = useSyncExternalStore(watch, followsDevice, () => true)
  return auto ? tr('System') : dark ? tr('Dark') : tr('Light')
}
export function Appearance() {
  const { dark, quiet, pref } = useClub()
  const locked = useReducedMotion()
  const label = useAppearance()
  return (
    <section className="setting-series setting-appearance">
      <SettingTitle label={tr('Light, dark and movement')}>
        {tr('Only changes this device.')}
      </SettingTitle>
      <div className="appearance-modes">
        {([null, false, true] as const).map((mode) => {
          const text = mode === null ? tr('System') : mode ? tr('Dark') : tr('Light')
          return (
            <button
              key={text}
              type="button"
              onClick={() => changeTheme(mode)}
              aria-pressed={label === text}
              aria-label={text}
            >
              <div aria-hidden="true">
                <NightCourt
                  camera="corner"
                  moment="work"
                  night={mode ?? dark}
                  layout="empty"
                  motion={false}
                />
              </div>
              <b>{mode === null ? tr('Same as my computer') : text}</b>
              {label === text && <Check size={19} aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <h2 className="row-label">{tr('Movement')}</h2>
      <div className="settings-box">
        <Toggle on={locked || quiet} disabled={locked} onChange={(v) => pref('quiet', v)}>
          {tr('Less movement')}
          <small>
            {locked ? tr('Your system preference is on.') : tr('No drops, no ball rain, no sliding')}
          </small>
        </Toggle>
      </div>
      <p>{tr('You still see every draw and every result. They just arrive without the bouncing.')}</p>
    </section>
  )
}

// Keep the endonym visible even when the device has no names for this locale.
function languageNames(current: Language) {
  try {
    return new Intl.DisplayNames([current], { type: 'language', fallback: 'none' })
  } catch {
    return undefined
  }
}

export function LanguageList() {
  const current = useLanguage()
  const names = languageNames(current)
  const localName = (code: Language) => names?.of(code) ?? languages[code]
  const [failed, fail] = useState<Language>()
  const [pending, set] = useState<Language>()
  const selection = useRef(0)
  async function pick(next: Language) {
    const attempt = ++selection.current
    fail(undefined)
    set(next)
    try {
      await changeLanguage(next)
    } catch {
      if (attempt === selection.current) fail(next)
    } finally {
      if (attempt === selection.current) set(undefined)
    }
  }
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Language')}>
        {tr('Only changes this device. Everyone else keeps theirs.')}
      </SettingTitle>
      {failed && (
        <div role="alert" className="setting-alert">
          <p>
            {tr('{0} didn’t download.', localName(failed))}{' '}
            {tr('You’re still in {0}.', localName(current))}
          </p>
          <button type="button" className="plain" onClick={() => void pick(failed)}>
            <RefreshCw />
            {tr('Try {0} again', localName(failed))}
          </button>
        </div>
      )}
      <div
        className="settings-box languages-list"
        role="group"
        aria-label={tr('Language')}
        aria-busy={!!pending}
      >
        {Object.entries(languages).map(([key, name]) => {
          const local = localName(key as Language)
          const hint = local.localeCompare(name, current, { sensitivity: 'accent' }) !== 0
          return (
            <button
              type="button"
              className="setting-line"
              key={key}
              aria-pressed={key === current}
              onClick={() => void pick(key as Language)}
              disabled={pending === key}
              lang={key}
            >
              <span className="setting-name">
                <b>{name}</b>
                {hint && <small lang={current}>{local}</small>}
              </span>
              {key === pending ? (
                <RefreshCw className="spin" aria-hidden="true" />
              ) : (
                <span className="language-tick" aria-hidden="true">
                  {key === current && <Check />}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p>{tr('Phrases, greetings and chat stay in whatever language they were written.')}</p>
    </section>
  )
}
export function SoundPage() {
  const { pref, sound, g } = useClub()
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Sound')}>
        {tr('Off until you say so. Alerts have their own sound, in Alerts.')}
      </SettingTitle>
      <div className="settings-box">
        <Toggle
          on={sound}
          onChange={(v) => {
            if (v) enableSound()
            pref('sound', v)
          }}
        >
          {tr('Sounds in the app')}
          <small>{tr('Short ones, for draws, scores and saves')}</small>
        </Toggle>
        {sound && (
          <SettingLine
            item={{
              key: 'try-sound',
              Icon: Play,
              label: tr('Try it'),
              note: tr('Nothing? Turn the volume up.'),
              tap: () => {
                enableSound()
                setTimeout(() => ping(true), 190)
              },
            }}
          />
        )}
      </div>
      {!!g.style?.clips.length && (
        <section className="settings-block">
          <h2>{g.style.soundName || tr('Squad sounds')}</h2>
          {sound ? (
            <div className="settings-box">
              <VoiceSettings />
            </div>
          ) : (
            <p>{tr('Turn on sounds in the app first.')}</p>
          )}
          <small>{tr('Playing one here only plays it to you.')}</small>
        </section>
      )}
    </section>
  )
}
