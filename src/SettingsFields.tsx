import type { Preferences } from '../shared/model.js'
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
        Squad size
        <Select
          value={String(s.capacity)}
          label="Squad size"
          options={Array.from({ length: 13 }, (_, i) => [String(i + 4), i + 4 + ' players'] as const)}
          onChange={(n) => update({ ...s, capacity: Number(n) })}
        />
        <small>You can grow the squad later, up to 16 players.</small>
      </label>
      <label>
        Usual venue <span className="small">Optional</span>
        <input
          value={s.venue}
          maxLength={80}
          placeholder="e.g. Riverside Padel"
          onChange={(e) => update({ ...s, venue: e.target.value })}
        />
      </label>
      <Toggle on={s.chat} onChange={(chat) => update({ ...s, chat })}>
        Match chat<small>All members can read the latest 60 messages per match.</small>
      </Toggle>
      <Toggle on={s.photos} onChange={(photos) => update({ ...s, photos })}>
        Profile photos<small>Players can upload a photo for the squad to see.</small>
      </Toggle>
    </>
  )
}
