import {
  ArrowUpRight,
  BookOpen,
  Camera,
  ChevronRight,
  HandHelping,
  Megaphone,
  Server,
  UserRoundMinus,
  type LucideIcon,
} from 'lucide-react'
import { Door, DoorTop } from './Door'
import { cloud } from './edition'
import { tr, useLanguage } from './language'
import { visibility } from './visibility'
import './fair-play.css'

function Line({
  icon: Icon,
  title,
  detail,
  url,
}: {
  icon: LucideIcon
  title: string
  detail: string
  url?: string
}) {
  const body = (
    <>
      <Icon aria-hidden />
      <span>
        <b>{title}</b>
        <small>{detail}</small>
      </span>
    </>
  )
  if (!url) return <div>{body}</div>
  const End = url.startsWith('#') ? ChevronRight : ArrowUpRight
  return (
    <a href={url}>
      {body}
      <End aria-hidden />
    </a>
  )
}

export default function FairPlay() {
  const words = visibility(tr)
  const lang = useLanguage()
  return (
    <Door moment="work" kind="fair-play" top={<DoorTop label={words.title} exit="#start" />}>
      <div className="fair-intro">
        <h1 className="night-title">{words.heading}</h1>
        <p className="night-lead">
          {cloud ? words.explanation : words.host.replace('{0}', location.host)}
        </p>
      </div>
      <section className="fair-audience" aria-label={words.heading}>
        {words.audience.map(([title, detail]) => (
          <article key={title}>
            <h2 className="night-title">{title}</h2>
            <p>{detail}</p>
          </article>
        ))}
      </section>
      <div className="fair-columns">
        <section>
          <h2>{words.fair}</h2>
          <div className="fair-lines">
            {words.rules.map(([title, detail], i) => (
              <Line key={title} icon={i ? Camera : Megaphone} title={title} detail={detail} />
            ))}
          </div>
        </section>
        <section>
          <h2>{words.details}</h2>
          <div className="fair-lines">
            {cloud ? (
              <>
                <Line
                  icon={BookOpen}
                  title={words.policy}
                  detail={tr('Updated 24 December 2026')}
                  url={'/about.html?lang=' + lang}
                />
                <Line
                  icon={UserRoundMinus}
                  title={tr('Delete my profile')}
                  detail={tr('Even if you can’t get in')}
                  url="#delete-account"
                />
                <Line
                  icon={HandHelping}
                  title={tr('Get help')}
                  detail={tr('Without signing in')}
                  url="#help"
                />
              </>
            ) : (
              <Line icon={Server} title={words.owner} detail={words.local} />
            )}
          </div>
        </section>
      </div>
    </Door>
  )
}
