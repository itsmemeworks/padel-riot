import { locale, tr } from './language'
import './lock-face.css'

export function LockFace({
  type = 'settings',
}: {
  type?: 'approval' | 'teams' | 'settings' | 'before' | 'test'
}) {
  const test = type === 'before' || type === 'test'
  const lines =
    type === 'approval'
      ? [tr('You’re in. Come and meet everyone.')]
      : type === 'teams'
        ? [tr('You’re playing. See who you’re with.')]
        : type === 'test'
          ? [tr('This is the test. It got here.')]
          : type === 'before'
            ? []
            : [tr('You’re playing. See who you’re with.'), tr('There’s a new booking. Are you in?')]
  return (
    <div className="lock-face">
      <div className="lock-clock" aria-hidden>
        <b>
          {new Date(2027, 0, test ? 4 : 7).toLocaleDateString(locale(), {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </b>
        <strong>{test ? '18:42' : '12:06'}</strong>
      </div>
      {lines.length === 0 && <span className="lock-space" aria-hidden />}
      {lines.map((line, i) => (
        <div className="lock-notice" key={line}>
          <span className="lock-logo">
            <img src="/racket-on-light.svg" alt="" />
          </span>
          <span className="grow">
            <b>Padel Riot</b>
            {line}
          </span>
          <small>{i ? '11:58' : tr('Now')}</small>
        </div>
      ))}
    </div>
  )
}
