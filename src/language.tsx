import { createContext, useState, useSyncExternalStore, type ReactNode } from 'react'
import { retryUrls } from './dictionary-paths'
import { Globe2 } from 'lucide-react'
import { pageLanguage, pagePath } from '../shared/pages'
import { standalone, showcase, sitePrefix } from './edition'

// Labels are endonyms so a player can always find the way back.
export const languages = {
  en: 'English',
  es: 'Español',
  it: 'Italiano',
  fr: 'Français',
  pt: 'Português',
  nl: 'Nederlands',
  de: 'Deutsch',
  sv: 'Svenska',
  da: 'Dansk',
  fi: 'Suomi',
} as const
export type Language = keyof typeof languages
type Words = Record<string, string>
// The offline build stores the shared English keys once. A live installation
// fetches just the selected language from its own host.
declare const __RIOT_COPY__: { keys: string[]; columns: Record<string, string[]> }
const bundled = typeof __RIOT_COPY__ === 'undefined' ? undefined : __RIOT_COPY__
const dictionaries: Record<string, () => Promise<Words>> =
  typeof document === 'undefined' || typeof __RIOT_COPY__ !== 'undefined'
    ? {}
    : import.meta.glob<Words>('./locales/*.json', { import: 'default' })
const joinDictionaries: Record<string, () => Promise<Words>> =
  typeof document === 'undefined' || typeof __RIOT_COPY__ !== 'undefined' || standalone
    ? {}
    : import.meta.glob<Words>('./locales/*.json', { query: '?invite', import: 'default' })
// Older browsers can remember a rejected import until the document closes.
// Retry only on the next choice. A fragment gives that module a new identity
// without changing the request path or the service worker’s offline cache key.
const failedImports = new Map<string, number>()
async function download(code: Language, brief: boolean): Promise<Words> {
  const file = './locales/' + code + '.json'
  const url = retryUrls[file]?.[brief ? 1 : 0]
  const failures = failedImports.get(url) ?? 0
  try {
    if (!failures) return await (brief ? joinDictionaries : dictionaries)[file]()
    // The build supplies the path. Never import URLs from an error message.
    const retry = sitePrefix + url + '#retry-' + failures
    return (await import(/* @vite-ignore */ retry)).default
  } catch (err) {
    if (url) failedImports.set(url, failures + 1)
    throw err
  }
}
// The public website has copy of its own, which no other edition ships.
let moreWords: ((code: string) => Promise<Words>) | undefined
/** Starts the page again in a language whose file has gone. False if it can't. */
let startAgain: ((code: string) => Promise<boolean>) | undefined
/** Lay another set of dictionaries over the app's. Call before prepareLanguage. */
export function extendWords(
  load: (code: string) => Promise<Words>,
  renew: (code: string) => Promise<boolean>,
) {
  moreWords = load
  startAgain = renew
}
function loadWords(code: Language, brief = false): Words | Promise<Words> {
  if (code === 'en') return {}
  if (moreWords)
    return Promise.all([dictionaries['./locales/' + code + '.json'](), moreWords(code)]).then(
      ([app, site]) => ({ ...app, ...site }),
    )
  if (!bundled) return download(code, brief)
  const column = bundled.columns[code]
  return Object.fromEntries(bundled.keys.map((key, i) => [key, column[i]]))
}
const preference = 'riot:language'
let current: Language = 'en'
let explicitChoice = false
let words: Words = {}
let revision = 0
const subscribers = new Set<() => void>()
const subscribe = (f: () => void) => {
  subscribers.add(f)
  return () => {
    subscribers.delete(f)
  }
}
export const useLanguage = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  )
function supported(tag?: string | null): Language | undefined {
  const base = tag?.toLowerCase().split(/[-_]/)[0]
  if (base && Object.hasOwn(languages, base)) return base as Language
}
const pageAt = (path: string) =>
  path.startsWith(sitePrefix + '/') ? pageLanguage(path.slice(sitePrefix.length + 1)) : undefined
function initialLanguage(): Language {
  const link = supported(new URLSearchParams(location.search).get('lang'))
  // English is also where old and shared links land, so it isn't a choice.
  const page = showcase ? pageAt(location.pathname) : undefined
  let chosen = link || (page === 'en' ? undefined : page)
  if (!chosen) {
    try {
      chosen = supported(localStorage.getItem(preference))
    } catch {
      /* Storage can be disabled on a local file. */
    }
  }
  explicitChoice = Boolean(chosen)
  if (chosen) return chosen
  return navigator.languages?.map(supported).find(Boolean) || supported(navigator.language) || 'en'
}
let format = 'en-GB'
export const locale = () => format
export const language = () => current
// Cloud and the website have separate settings. An explicit English selection
// must also survive the trip when the other host defaults to another language.
export const languageQuery = () => (current === 'en' && !explicitChoice ? '' : '?lang=' + current)
const defaultTitle = () =>
  standalone
    ? showcase
      ? tr('Padel Riot · Your own padel league')
      : tr('Padel Riot · Play the offline demo')
    : tr('Padel Riot · Make every match count')
export function resetTitle() {
  document.title = defaultTitle()
}
let limited = false
export const useNeedsDictionary = () =>
  useSyncExternalStore(
    subscribe,
    () => limited,
    () => false,
  )
const onInvitation = () => !standalone && location.hash.startsWith('#join/')

// The first route after an invitation waits for its own copy. A language
// chosen while the download is in flight always takes precedence.
export async function completeLanguage() {
  if (!limited) return
  const lang = current
  const all = await loadWords(lang)
  if (lang === current) {
    words = all
    limited = false
    for (const render of subscribers) render()
  }
}
export async function changeLanguage(next: Language, remember = true) {
  const token = ++revision
  let brief = onInvitation()
  let nextWords: Words
  try {
    nextWords = await loadWords(next, brief)
    // A friend can leave the invite while the new language is in flight.
    if (token === revision && brief && !onInvitation()) {
      brief = false
      nextWords = await loadWords(next)
    }
  } catch (error) {
    // A failed, superseded choice must not mark the active language as broken.
    if (token !== revision || (remember && (await startAgain?.(next)))) return
    if (token === revision) throw error
    return
  }
  if (token !== revision) return
  const prevTitle = defaultTitle()
  current = next
  limited = brief && next !== 'en'
  words = nextWords
  const localTag = navigator.languages?.find((tag) => supported(tag) === next)
  format = next === 'en' ? 'en-GB' : localTag || next
  document.documentElement.lang = next === 'en' ? 'en-GB' : localTag || next
  if (!remember || document.title === prevTitle) resetTitle()
  if (remember) {
    explicitChoice = true
    try {
      localStorage.setItem(preference, next)
    } catch {
      /* Current tab still works. */
    }
    try {
      const url = new URL(location.href)
      if (showcase && pageAt(url.pathname)) {
        url.pathname = sitePrefix + '/' + pagePath(next)
        if (next === 'en') url.searchParams.set('lang', next)
        else url.searchParams.delete('lang')
        history.replaceState(history.state, '', url)
      } else if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', next)
        history.replaceState(history.state, '', url)
      }
    } catch {
      /* Some file viewers disallow history changes. */
    }
  }
  for (const render of subscribers) render()
}
// Called sequentially in a short-lived build process. The website's pages
// use the same translations and components as the interactive site.
export function previewLanguage(lang: Language, copy: Words) {
  if (typeof document !== 'undefined') throw Error('Only used during prerendering')
  words = copy
  current = lang
  format = lang === 'en' ? 'en-GB' : lang
  explicitChoice = lang !== 'en'
}
export async function prepareLanguage() {
  try {
    await changeLanguage(initialLanguage(), false)
  } catch {
    await changeLanguage('en', false)
  }
}

// Only developer-authored messages are keys. Player text stays in slots and
// never enters another translation pass or an HTML parser.
function pattern(key: string) {
  return Object.hasOwn(words, key) ? words[key] : key
}
export function playerCount(count: number) {
  return count === 1 ? tr('1 player') : tr('{0} players', count)
}

export function tr(key: string, ...values: (string | number)[]): string {
  const source = pattern(key)
  return values.length ? source.replace(/\{(\d+)\}/g, (_, n) => String(values[Number(n)])) : source
}
// Compact labels are reserved for tight controls. Keep the full names
// on the page itself and for assistive technology.
export function shortLabel(key: 'Matches' | 'Stats' | 'Recovery') {
  return current === 'en' ? key : tr('Short · ' + key)
}
// Inline controls need the same spacing as the surrounding translated
// words. Pass this through fragments and multi-player names as well.
export const InPhrase = createContext(false)
export function phrase(key: string, ...values: ReactNode[]) {
  return pattern(key)
    .split(/\{(\d+)\}/)
    .map((word, i) =>
      i % 2 ? (
        <InPhrase.Provider key={i} value>
          {values[Number(word)]}
        </InPhrase.Provider>
      ) : (
        word
      ),
    )
}
export function LanguagePicker({ full = false }: { full?: boolean }) {
  const lang = useLanguage()
  const [failed, setFailed] = useState(false)
  return (
    <div className={'language' + (full ? ' language-full' : '')}>
      {full && <span>{tr('Language')}</span>}
      <div className="language-control">
        <Globe2 size={18} aria-hidden="true" />
        <b aria-hidden="true">{full ? languages[lang] : lang.toUpperCase()}</b>
        <select
          aria-label={tr('Language')}
          value={lang}
          dir="auto"
          onChange={(e) => {
            const next = supported(e.currentTarget.value)
            setFailed(false)
            if (next) void changeLanguage(next).catch(() => setFailed(true))
          }}
        >
          {Object.entries(languages).map(([value, label]) => (
            <option key={value} value={value} lang={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {failed && <span role="alert">{tr('Couldn’t load this language. Try again.')}</span>}
    </div>
  )
}

// The wire format keeps older servers and CSV imports compatible. Only
// recognise validation messages with known slots, never free-form content.
export function problemText(s: string): string {
  if (s === 'Choose another nickname or ask the organiser to review pending requests.')
    return tr('Take two. Try another nickname or ask the organiser to check requests.')
  const row = s.match(/^Row (\d+) · (.+)$/)
  if (row) return tr('Row {0} · {1}', row[1], problemText(row[2]))
  const missing = s.match(/^Enter both scores for set (\d+)\.$/)
  if (missing) return tr('Enter both scores for set {0}.', missing[1])
  const set = s.match(/^Check set (\d+)\. For an unfinished last set, select Timed finish\.$/)
  if (set) return tr('Check set {0}. For an unfinished last set, select Timed finish.', set[1])
  const duplicate = s.match(/^Duplicate booking on (.+) at (\d\d:\d\d)\. No results added\.$/)
  if (duplicate)
    return tr('Duplicate booking on {0} at {1}. No results added.', duplicate[1], duplicate[2])
  const friendly = s.match(/^(.+) Choose a friendly\.$/)
  if (friendly) return tr('{0} Choose a friendly.', tr(friendly[1]))
  return tr(s)
}
