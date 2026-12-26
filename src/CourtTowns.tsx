import { useMemo, useState, type RefObject } from 'react'
import { Check, Search } from 'lucide-react'
import { deviceZone, localTime, zone } from './display'
import { locale, tr } from './language'
import { courtClock, findTowns, zoneBook, type TownChoice } from './town-search'

export function townName(id: string) {
  return zoneBook(locale(), id, id, tr('UK time'), []).find((place) => place.id === id)?.town ?? id
}
export function TownPicker({
  selected = zone,
  at,
  choose,
  field,
  full = false,
}: {
  selected?: string
  at: number
  choose: (zone: string) => void
  field?: RefObject<HTMLInputElement | null>
  full?: boolean
}) {
  const device = useMemo(() => deviceZone(), [])
  const lang = locale()
  const [input, edit] = useState('')
  const [number, more] = useState(20)
  const places = useMemo(() => zoneBook(lang, selected, device, tr('UK time')), [selected, device, lang])
  const matches = useMemo(() => findTowns(places, input.trim()), [input, places])
  const shown = matches.slice(0, number)
  const row = (item: TownChoice) => {
    const { clock, minutes, difference } = courtClock(at, item.id, device)
    const here = item.id === device
    const delta = here
      ? tr('This device')
      : minutes === 0
        ? tr('Same time')
        : tr('{0} from here', difference)
    return (
      <button
        type="button"
        key={item.id}
        aria-pressed={selected === item.id}
        onClick={() => choose(item.id)}
      >
        <span>
          <b>{item.town}</b>
          <small>{[item.region, delta].filter(Boolean).join(' · ')}</small>
        </span>
        <time>{clock}</time>
        {selected === item.id && <Check aria-hidden />}
      </button>
    )
  }
  const top = input.trim() ? [] : shown.filter((x) => x.id === device || x.id === selected)
  const remaining = shown.filter((x) => !top.includes(x))
  return (
    <div className={'town-index' + (full ? ' all-towns' : '')}>
      <label className="town-search">
        <Search aria-hidden />
        <input
          ref={field}
          type="search"
          autoFocus={!full}
          autoComplete="off"
          spellCheck={false}
          placeholder={tr('Town or country')}
          aria-label={tr('Search city or time zone')}
          value={input}
          maxLength={64}
          onChange={(e) => {
            edit(e.target.value)
            more(20)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (matches.length === 1) choose(matches[0].id)
            }
          }}
        />
      </label>
      <div className="zone-results" key={input}>
        {!matches.length && (
          <div role="status" className="town-miss">
            <b>{tr('No town called {0}.', input)}</b>
            <p>{tr('Try the nearest big one, or the country. The time’s usually the same.')}</p>
          </div>
        )}
        {top.length > 0 && (
          <>
            <h2>{tr('Now')}</h2>
            <div className="town-group">{top.map(row)}</div>
          </>
        )}
        {!!remaining.length && (
          <>
            {top.length > 0 && <h2>{tr('Where people play padel')}</h2>}
            <div className="town-group">{remaining.map(row)}</div>
          </>
        )}
        {matches.length > shown.length && (
          <button type="button" className="plain" onClick={() => more((n) => n + 40)}>
            {tr('Show more')}
          </button>
        )}
      </div>
    </div>
  )
}
export function townNote(at: number, id: string = zone) {
  return tr(
    'It’s {0} there now. Matches already booked keep the time they were booked in.',
    localTime(at, id).time,
  )
}
