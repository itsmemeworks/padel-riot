import { stepView, useMode } from './Plan'
import { LanguagePicker, languageQuery, tr } from './language'
import { useEffect, useRef, useState } from 'react'
import { cloud, standalone, sourceUrl } from './edition'
import { upstream, website, cloudSite } from '../shared/source'
import { Pause, Play, Users } from 'lucide-react'
import { SiteLinks, SiteMenu } from './SiteMenu'
import { exampleGroup } from '../shared/demo.js'
import { type Game } from './display.js'
import { shuffle } from '../shared/rotation.js'
import { Brand } from './ui.js'
import { Theatre } from './Theatre'
import { MatchDay } from './MatchDay'
import { TimeSample } from './TimeSample'
import { type Versus } from './Rivalries'
import { enableSound } from './sound'
import { hostedLink, club, recent } from './siteSamples'
import { Exhibition, Highlights } from './SiteIntro'
import { DrawSample } from './SiteDraw'
import { Rivals, Numbers } from './SiteStats'
import { Predictions } from './SitePicks'
import { Season, BadgeChallenge } from './SiteSeason'
import { FAQ } from './SiteFaq'
export function Landing({ section = '', draw }: { section?: string; draw?: 'teams' | 'bench' }) {
  const [paused, setPaused] = useState(false)
  const mode = useMode()
  useEffect(() => {
    stepView('welcome')
  }, [])
  const [size, setSize] = useState(5),
    [order, pick] = useState<string[]>([]),
    [film, watch] = useState<'' | 'bench' | 'teams'>('')
  const [sound, audio] = useState(false)
  const [played, reveal] = useState<string[]>([])
  const [round, setRound] = useState<Game>()
  const [duel, setDuel] = useState<Versus>({ a: 'p0', b: 'p2', partners: false })
  const openedBy = useRef<HTMLElement | null>(null)
  const clubNow = { ...club, ...exampleGroup(size), games: club.games }
  function resize(n: number) {
    setSize(n)
    setRound(undefined)
    pick([])
    reveal([])
  }
  function start(mode: 'bench' | 'teams') {
    if (!film) openedBy.current = document.activeElement as HTMLElement | null
    if (!order.length) pick(shuffle(clubNow.order))
    if (sound) enableSound()
    watch(size === 4 ? 'teams' : mode)
  }
  function focusSection(selector: string) {
    // The drawer restores focus after unmount. Hand it on to the chosen
    // example once the page is interactive again.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const panel = document.querySelector<HTMLElement>(selector)
        panel?.focus({ preventScroll: true })
        panel?.scrollIntoView({ block: 'center', behavior: 'instant' })
      }),
    )
  }
  function followDraw() {
    // Choose the sample result BEFORE the visitor predicts. The same
    // line-up always returns to the same fixture and the same outcome.
    if (!round) {
      const score = shuffle(club.games)[0].score!
      setRound({
        ...recent,
        id: 'sample-' + order.join('-'),
        slots: order.slice(0, 4),
        rested: order.slice(4),
        score,
      })
    }
    close()
    focusSection('#picks .pick-box')
  }
  function compare(value: Versus) {
    setDuel(value)
    focusSection('#numbers .heat-cell[aria-pressed="true"]')
  }
  function close() {
    if (film) reveal((v) => (v.includes(film) ? v : [...v, film]))
    watch('')
    const opener = openedBy.current
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    })
  }
  const frozen = paused || !!film
  const showPicks = section === 'picks' || !!round
  useEffect(() => {
    const visible = new IntersectionObserver(
      (items) => {
        for (const item of items)
          if (item.isIntersecting) {
            item.target.classList.add('revealed')
            visible.unobserve(item.target)
          }
      },
      { threshold: 0.07 },
    )
    document.querySelectorAll('.arrive').forEach((el) => {
      el.classList.add('watch')
      visible.observe(el)
    })
    return () => visible.disconnect()
  }, [section, showPicks])
  return (
    <>
      <div inert={!!film} className={'site' + (frozen ? ' stopped' : '')} id="top">
        <header className="site-header">
          <div className="frame site-nav">
            <Brand />
            <SiteLinks />
            <LanguagePicker />
            <a className="btn top-open" href={standalone ? '#demo' : '#app'}>
              {standalone ? tr('Open demo') : tr('Open app')}
            </a>
            <SiteMenu />
          </div>
        </header>
        <main>
          <section className="splash">
            <div className="frame front">
              <div className="lead">
                <div className="label hero-label">
                  <span className="speed-mark">
                    <i />
                    <i />
                    <i />
                  </span>
                  {cloud
                    ? mode === 'beta'
                      ? tr('CLOUD · LAUNCH OFFER')
                      : 'PADEL RIOT CLOUD'
                    : tr('PADEL FOR FRIENDS')}
                </div>
                <h1>
                  {tr('Good mates.')}
                  <br />
                  <em>{tr('Bad losers.')}</em>
                </h1>
                <p>
                  {tr(
                    'A private padel league for your mates. Draw teams, track scores and find your best partner. Ideally someone who’ll talk you out of that smash.',
                  )}
                </p>
                <div className="cta">
                  {cloud ? (
                    <a className="btn primary tall new-squad" href="#create">
                      <Users />
                      {tr('Create a squad')}
                    </a>
                  ) : (
                    <button
                      className="btn primary tall"
                      onClick={() => start(size === 4 ? 'teams' : 'bench')}
                    >
                      <Play fill="currentColor" />
                      {tr('Play the draw')}
                    </button>
                  )}
                  <a className="btn ghost tall" href="#demo">
                    {tr('Try the demo')}
                  </a>
                </div>
                <div className="micro">
                  <Users size={18} />
                  {cloud ? tr('No squad size limit') : tr('4–16 players')} <i />{' '}
                  {cloud && mode === 'beta' ? tr('No card needed') : tr('1–2 courts')} <i />{' '}
                  {tr('No download')}
                </div>
                {cloud && (
                  <div className="launch-terms">
                    <b>
                      {mode === 'beta'
                        ? tr('First month free. No automatic charges.')
                        : tr('£1.49 per player per month.')}
                    </b>{' '}
                    {mode === 'beta'
                      ? tr('Then £1.49 per player per month if you opt in.')
                      : tr(
                          'Set up and book for free. Only the four on court need a pass to record a score.',
                        )}{' '}
                    <a href={hostedLink(website, 'hosting')} rel="noreferrer">
                      {tr('Compare plans')}
                    </a>
                  </div>
                )}
              </div>
              <Exhibition paused={frozen} />
              <button
                className="motion-control"
                aria-label={paused ? tr('Play page animations') : tr('Pause page animations')}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          </section>
          <Highlights />
          <DrawSample
            linked={draw}
            group={clubNow}
            start={start}
            resize={resize}
            played={played}
            order={order}
            paused={frozen}
          />
          {section === 'find-time' && <TimeSample paused={frozen} />}
          <Rivals duel={duel} set={setDuel} paused={frozen} />
          {section === 'replay' && <Numbers paused={frozen} />}
          {showPicks && (
            <Predictions
              key={round?.id || 'original'}
              sound={sound}
              game={round || recent}
              g={round ? clubNow : club}
              drawn={!!round}
              compare={compare}
              paused={paused}
            />
          )}
          <MatchDay g={club} m={recent} />
          {section === 'cup' && <Season paused={frozen} />}
          {section === 'targets' && <BadgeChallenge sound={sound} paused={frozen} />}
          {section === 'faq' && <FAQ />}
        </main>
        <footer className="frame site-foot">
          <div className="foot-identity">
            <Brand />
            {cloud ? (
              <a href="/about.html">{mode === 'beta' ? tr('About Cloud') : tr('Your player pass')}</a>
            ) : (
              <span>{standalone ? tr('Offline demo') : tr('Open source')}</span>
            )}
          </div>
          <a className="btn primary compact" href="#demo">
            <Play aria-hidden size={16} />
            {tr('Try the demo')}
          </a>
          <div className="foot-links">
            <a href="#faq">{tr('FAQs')}</a>
            {cloud && (
              <>
                <a href={cloudSite + 'about.html' + languageQuery()} rel="noreferrer">
                  {tr('Privacy')}
                </a>
                <a href={cloudSite + 'about.html' + languageQuery() + '#contact'} rel="noreferrer">
                  {tr('Contact')}
                </a>
              </>
            )}
            {standalone ? (
              <a href="#demo/setup">{tr('Try setup')}</a>
            ) : (
              <a href={cloud ? hostedLink(website, 'hosting') : '#install'}>{tr('Self-host')}</a>
            )}
            <a href="#picks">{tr('Prediction league')}</a>
            <a href="#targets">{tr('Badges')}</a>
            {standalone ? (
              <a href="#demo/admin">{tr('Try admin')}</a>
            ) : (
              <a href="#app">{tr('Open app')}</a>
            )}
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                {tr('Source code')}
              </a>
            ) : (
              !standalone && (
                <a href={upstream} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              )
            )}
          </div>
        </footer>
      </div>
      {film && (
        <Theatre
          key={film}
          g={clubNow}
          plan={{
            teams: film === 'teams',
            four: order.slice(0, 4),
            queue: order.slice(4),
            eligible: clubNow.order,
          }}
          sound={sound}
          setSound={audio}
          close={close}
          nextText={film === 'bench' ? tr('Draw teams') : tr('Call the score')}
          next={() => {
            if (film === 'bench') {
              reveal((v) => (v.includes('bench') ? v : [...v, 'bench']))
              start('teams')
            } else followDraw()
          }}
          byline={tr('Sample draw · Replay keeps the same result')}
        />
      )}
    </>
  )
}
