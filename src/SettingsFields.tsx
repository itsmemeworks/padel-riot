import { tr } from './language'
import { ZoneField } from './TimeZone'
import { deviceZone, type Preferences } from './display.js'
import { Select, Toggle } from './ui.js'
export const defaults: Preferences = {
  timeZone: deviceZone(),
  history: false,
  photos: true,
  chat: true,
  capacity: 8,
  venue: '',
}
export function SettingsFields({
  settings: s,
  limit = 16,
  update,
}: {
  limit?: number
  settings: Preferences
  update: (p: Preferences) => void
}) {
  return (
    <>
      {!!limit && (
        <label>
          {tr('Squad size')}
          <Select
            value={String(s.capacity)}
            label={tr('Squad size')}
            options={Array.from(
              { length: limit - 3 },
              (_, i) => [String(i + 4), tr('{0} players', i + 4)] as const,
            )}
            onChange={(n) => update({ ...s, capacity: Number(n) })}
          />
          <small>{tr('You can grow the squad later, up to 16 players.')}</small>
        </label>
      )}
      <label>
        {tr('Usual venue')} <span className="small">{tr('Optional')}</span>
        <input
          value={s.venue}
          maxLength={80}
          placeholder={tr('e.g. Riverside Padel')}
          onChange={(e) => update({ ...s, venue: e.target.value })}
        />
      </label>
      <div>
        <ZoneField value={s.timeZone} onChange={(timeZone) => update({ ...s, timeZone })} />
        <small className="help">
          {tr('New matches use this time zone. Existing bookings keep their original times.')}
        </small>
      </div>
      <Toggle on={s.chat} onChange={(chat) => update({ ...s, chat })}>
        {tr('Match chat')}
        <small>{tr('All members can read the latest 60 messages per match.')}</small>
      </Toggle>
      <Toggle on={s.photos} onChange={(photos) => update({ ...s, photos })}>
        {tr('Profile photos')}
        <small>{tr('Anyone with a valid squad invite can see player photos.')}</small>
      </Toggle>
    </>
  )
}
