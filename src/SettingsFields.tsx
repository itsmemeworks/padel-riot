import { tr } from './language'
import type { Preferences } from './display.js'
import { Select, Toggle } from './ui.js'
export const defaults: Preferences = {
  history: false,
  photos: false,
  chat: false,
  capacity: 8,
  venue: '',
}
export function SettingsFields({
  settings: s,
  update,
}: {
  settings: Preferences
  update: (p: Preferences) => void
}) {
  return (
    <>
      <label>
        {tr('Squad size')}
        <Select
          value={String(s.capacity)}
          label={tr('Squad size')}
          options={Array.from(
            { length: 13 },
            (_, i) => [String(i + 4), tr('{0} players', i + 4)] as const,
          )}
          onChange={(n) => update({ ...s, capacity: Number(n) })}
        />
        <small>{tr('You can grow the squad later, up to 16 players.')}</small>
      </label>
      <label>
        {tr('Usual venue')} <span className="small">{tr('Optional')}</span>
        <input
          value={s.venue}
          maxLength={80}
          placeholder={tr('e.g. Riverside Padel')}
          onChange={(e) => update({ ...s, venue: e.target.value })}
        />
      </label>
      <Toggle on={s.chat} onChange={(chat) => update({ ...s, chat })}>
        {tr('Match chat')}
        <small>{tr('All members can read the latest 60 messages per match.')}</small>
      </Toggle>
      <Toggle on={s.photos} onChange={(photos) => update({ ...s, photos })}>
        {tr('Profile photos')}
        <small>{tr('Players can upload a photo for the squad to see.')}</small>
      </Toggle>
    </>
  )
}
