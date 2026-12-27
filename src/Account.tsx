import { lazy, Suspense, useState, type ReactNode } from 'react'
import {
  Check,
  X,
  ArrowUpRight,
  Globe,
  Bell,
  BookOpen,
  Camera,
  ChevronRight,
  CircleHelp,
  CreditCard,
  FlaskConical,
  History,
  Info,
  KeyRound,
  Languages,
  Link2,
  LogOut,
  MessageCircle,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react'
import { useClub } from './context'
import { HelpBook } from './HelpBook'
import { player } from './display'
import { tr, languages, useLanguage, phrase } from './language'
import { cloud, liveEntry, sourceUrl, standalone } from './edition'
import { Avatar } from './ui'
import {
  SettingsFrame,
  SettingsBlock,
  SettingTitle,
  SettingsFoot,
  type SettingGroup,
} from './SettingList'
import { YourCard, cardColour } from './YourCard'
import { Appearance, LanguageList, SoundPage, useAppearance } from './DevicePrefs'
import { version } from '../shared/release'
const TrySquad = lazy(() => import('./TrySquad'))
import { Devices, AddDevice, Recovery, SignOut } from './Devices'
import './account.css'

type ServiceOptions = {
  serviceHelp?: string
  pass?: ReactNode
  unread?: boolean
  site?: string
}
export function AccountRoot(options: ServiceOptions) {
  const { g, me, board, admin, path, go, sound, demo } = useClub()
  const { unread, pass } = options
  const p = player(g, me)!
  const lang = useLanguage()
  const mode = useAppearance()
  const page = path === 'devices' ? 'devices' : path.split('/')[1]
  const profile = !page || page === 'profile' || page === 'phrases' || page === 'photo'
  const focus = profile ? 'profile' : page === 'device-add' ? 'devices' : page
  const top = (
    <button
      type="button"
      className="account-coin"
      style={cardColour(p)}
      data-account="profile"
      onClick={() => go('account/profile')}
    >
      <Avatar p={p} size={74} decorative />
      <span>
        <strong>{p.courtName ?? p.name}</strong>
        {p.alias && <b>“{p.alias}”</b>}
        <small>{admin ? tr('Runs {0}', g.name) : g.name}</small>
      </span>
      <ChevronRight aria-hidden="true" />
    </button>
  )
  const saved = admin ? !board.recoveryReminder : board.hasBackup
  const groups: SettingGroup[] = [
    {
      title: tr('You'),
      items: [
        { key: 'profile', label: tr('Photo, name and phrases'), Icon: Camera, to: 'account/profile' },
        { key: 'player', label: tr('Your season'), Icon: Trophy, to: 'player/' + me },
        {
          key: 'alerts',
          label: tr('Alerts'),
          Icon: Bell,
          to: 'alerts',
          value: !demo
            ? board.devices.some((d) => d.current && d.push)
              ? tr('On')
              : tr('Off')
            : undefined,
        },
        !!pass && { key: 'pass', label: tr('Your pass'), Icon: CreditCard, to: 'account/pass' },
        {
          key: 'devices',
          label: tr('Signed-in devices'),
          Icon: Smartphone,
          to: 'account/devices',
          value: demo ? 1 : board.devices.length,
        },
        !demo && {
          key: 'recovery',
          label: tr('A way back in'),
          Icon: KeyRound,
          to: 'account/recovery',
          value: saved ? tr('Saved') : tr('Not saved'),
        },
      ],
    },
    {
      title: tr('This squad'),
      items: [
        admin && {
          key: 'admin',
          label: tr('Run the squad'),
          Icon: SlidersHorizontal,
          to: 'admin',
          count: board.pending.length + (g.concerns?.length ?? 0),
        },
        !standalone && {
          key: 'switch',
          label: tr('Switch or add a squad'),
          Icon: Users,
          href: liveEntry,
        },
      ],
    },
    {
      title: tr('This device'),
      items: [
        {
          key: 'look',
          label: tr('Light, dark and movement'),
          Icon: Sun,
          to: 'account/look',
          value: mode,
        },
        {
          key: 'language',
          label: tr('Language'),
          Icon: Languages,
          to: 'account/language',
          value: languages[lang],
        },
        {
          key: 'sound',
          label: tr('Sound'),
          Icon: Volume2,
          to: 'account/sound',
          value: sound ? tr('On') : tr('Off'),
        },
      ],
    },
    {
      title: tr('Help'),
      items: [
        {
          key: 'help',
          label: tr('How it works'),
          Icon: CircleHelp,
          to: standalone ? 'start' : 'account/help',
        },
        !demo && {
          key: 'host',
          label: cloud ? tr('Support') : tr('Ask your host'),
          Icon: MessageCircle,
          to: cloud ? 'support' : 'account/host',
          value: unread ? tr('New support reply') : undefined,
        },
        { key: 'about', label: tr('About Padel Riot'), Icon: Info, to: 'account/about' },
      ],
    },
    {
      title: tr('The demo'),
      items: demo
        ? [
            { key: 'demo', label: tr('Demo lab'), Icon: FlaskConical, to: 'account/demo' },
            { key: 'decade', label: tr('Ten years of results'), Icon: History, to: 'account/decade' },
          ]
        : [{ key: 'try', label: tr('Try sample squad'), Icon: FlaskConical, href: '#demo' }],
    },
    {
      title: tr('Leaving'),
      items: [
        demo
          ? { key: 'exit', label: tr('End the demo'), Icon: LogOut, to: 'account/sign-out' }
          : { key: 'sign-out', label: tr('Sign out here'), Icon: LogOut, to: 'account/sign-out' },
        !demo && {
          key: 'delete',
          risk: true,
          label: admin ? tr('Delete {0}', g.name) : tr('Delete your profile'),
          Icon: Trash2,
          to: admin ? 'admin/delete' : 'account/delete',
        },
      ],
    },
  ]
  function show() {
    switch (page) {
      case 'help':
        return <HelpBook hasPass={!!pass} />
      case 'devices':
        return <Devices />
      case 'device-add':
        return demo ? <Devices /> : <AddDevice />
      case 'recovery':
        return demo ? <Devices /> : <Recovery />
      case 'sign-out':
        return <SignOut />
      case 'look':
        return <Appearance />
      case 'language':
        return <LanguageList />
      case 'sound':
        return <SoundPage />
      case 'about':
        return <About {...options} />
      case 'host':
        if (!cloud) return <HelpBook hasPass={false} />
        break
      case 'delete':
        return <DeleteMe />
      case 'demo':
      case 'decade':
        if (demo)
          return (
            <Suspense fallback={<p role="status">{tr('Opening…')}</p>}>
              <TrySquad archive={page === 'decade'} />
            </Suspense>
          )
        break
      case 'pass':
        if (pass) return pass
        if (!cloud)
          return (
            <article className="card pass-self">
              <h2>{tr('Nothing to pay here.')}</h2>
              <p>
                {tr(
                  '{0} runs on its own server, so there’s no pass and no price. Scores, stats and everything else just work.',
                  g.name,
                )}
              </p>
              <button className="btn primary" onClick={() => go('account')}>
                {tr('Back to your account')}
              </button>
            </article>
          )
        break
    }
    return <YourCard key={g.id + '/' + me} page={page} />
  }
  return (
    <SettingsFrame
      nav={tr('Your account')}
      heading={page === 'pass' ? tr('Your pass') : undefined}
      scope="account"
      groups={groups}
      opening={top}
      page={page}
      focus={focus}
    >
      {show()}
    </SettingsFrame>
  )
}

function About({ serviceHelp, site }: ServiceOptions) {
  return (
    <section className="setting-series">
      <SettingTitle label={tr('About Padel Riot')} />
      <SettingsBlock
        group={{
          items: [
            { key: 'version', label: tr('Version'), value: version, Icon: Info },
            {
              key: 'host',
              label: tr('Hosted by'),
              note: cloud ? tr('Padel Riot Cloud') : standalone ? tr('On this device') : location.host,
              Icon: Globe,
            },
            {
              key: 'site',
              label: tr('About Padel Riot'),
              href: site ?? '#top',
              Icon: BookOpen,
              outside: !!site,
            },
            !!serviceHelp && {
              key: 'policy',
              label: serviceHelp,
              href: '/about.html',
              Icon: ArrowUpRight,
              outside: true,
            },
            !!sourceUrl && {
              key: 'source',
              label: tr('Source code'),
              note: tr('Free to run on your own server'),
              href: sourceUrl,
              Icon: Link2,
              outside: true,
            },
          ],
        }}
      />
    </section>
  )
}
export function DeleteLists({ remove, keep }: { remove: string[]; keep: string[] }) {
  return (
    <div className="delete-lists">
      {[remove, keep].map((lines, index) => {
        const Mark = index ? Check : X
        return (
          <section className="settings-block" key={index}>
            <h2>{index ? tr('What stays') : tr('What goes')}</h2>
            <ul className={'settings-box device-uses' + (index ? '' : ' risk')}>
              {lines.map((text, i) => (
                <li key={i}>
                  <Mark aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
function DeleteMe() {
  const { decide, admin, demo, g, me, busy, send, go, back, status } = useClub()
  const [failed, fail] = useState(false)
  const [confirm, set] = useState('')
  const p = player(g, me)!
  if (demo) return <SignOut />
  if (admin)
    return (
      <section className="setting-series">
        <SettingTitle label={tr('Hand over the squad first')}>
          {tr('Hand over the squad before deleting your profile.')}
        </SettingTitle>
        <SettingsFoot>
          <button className="btn primary" onClick={() => go('admin/handover')}>
            {tr('Choose who takes over')}
          </button>
          <button className="btn soft" onClick={() => go('admin/delete')}>
            {tr('Delete the whole squad instead')}
          </button>
        </SettingsFoot>
      </section>
    )
  async function erase() {
    if (
      confirm !== p.name ||
      !(await decide(
        tr('Delete my profile'),
        {
          title: tr('Delete my profile?'),
          detail: tr('This removes {0} from {1} on every device. It can’t be undone.', p.name, g.name),
        },
        true,
        tr('Keep my profile'),
      ))
    )
      return
    if (!(await send({ op: 'eraseProfile', confirm }))) fail(true)
  }
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Delete your profile')}>
        {phrase('From {0}, for good. It can’t be brought back.', g.name)}
      </SettingTitle>
      <DeleteLists
        remove={[
          tr('Your name, photo and phrases'),
          tr('Every message you’ve written here'),
          tr('Your predictions and points'),
          tr('Your way in, on every device'),
        ]}
        keep={[
          tr('Past results stay under “Former player”.'),
          tr('The draws you were in'),
          tr('Your profile in any other squad'),
        ]}
      />
      {cloud && (
        <p>
          {tr('This doesn’t cancel a pass. Do that where you bought it.')}{' '}
          <button className="plain" onClick={() => go('account/pass')}>
            {tr('Your pass')}
          </button>
        </p>
      )}
      <label className="door-field">
        <b>{phrase('Type your name to confirm: {0}', p.name)}</b>
        <input
          autoComplete="off"
          value={confirm}
          onChange={(e) => set(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
        />
      </label>
      {failed && (
        <p role="alert">{tr('Your profile hasn’t been deleted. Check your signal and try again.')}</p>
      )}
      <SettingsFoot>
        <button
          className="btn negative"
          disabled={busy || confirm !== p.name || status === 'offline'}
          onClick={erase}
        >
          {busy ? tr('Deleting…') : tr('Delete my profile')}
        </button>
        <button className="btn soft" onClick={back}>
          {tr('Keep my profile')}
        </button>
      </SettingsFoot>
    </section>
  )
}
