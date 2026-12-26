import { lazy, Suspense, useState, type ReactNode } from 'react'
import {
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
  const page = path.split('/')[1]
  const profile = !page || page === 'profile' || page === 'phrases' || page === 'photo'
  const focus = profile ? 'profile' : page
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
          to: 'devices',
          value: demo ? 1 : board.devices.length,
        },
        !demo && {
          key: 'recovery',
          label: tr('A way back in'),
          Icon: KeyRound,
          to: 'devices',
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
        { key: 'help', label: tr('How it works'), Icon: CircleHelp, to: 'start' },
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
          ? { key: 'exit', label: tr('End the demo'), Icon: LogOut, href: liveEntry }
          : { key: 'sign-out', label: tr('Sign out here'), Icon: LogOut, to: 'devices' },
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
      case 'look':
        return <Appearance />
      case 'language':
        return <LanguageList />
      case 'sound':
        return <SoundPage />
      case 'about':
        return <About {...options} />
      case 'host':
        if (!cloud) return <Host />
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
        break
    }
    return <YourCard key={g.id + '/' + me} page={page} />
  }
  return (
    <SettingsFrame
      nav={tr('Your account')}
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
function Host() {
  const { g, go } = useClub()
  const host = player(g, g.owner)
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Ask your host')}>
        {tr(
          'This squad runs on its own server. If something goes wrong, ask the person who looks after it.',
        )}
      </SettingTitle>
      {host && (
        <SettingsBlock
          group={{
            items: [
              {
                key: 'owner',
                face: <Avatar p={host} size={44} decorative />,
                label: host.name,
                note: tr('Organiser'),
                tap: () => go('player/' + host.id),
              },
            ],
          }}
        />
      )}
    </section>
  )
}

function DeleteMe() {
  const { decide, admin, demo, g, me, busy, send, go, status } = useClub()
  const [confirm, set] = useState('')
  const p = player(g, me)!
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Delete your profile')} />
      {demo ? (
        <a className="btn soft" href={liveEntry}>
          {tr('End the demo')}
        </a>
      ) : admin ? (
        <>
          <p>{tr('Hand over the squad before deleting your profile.')}</p>
          <button className="btn primary" onClick={() => go('admin/handover')}>
            {tr('Hand over the squad')}
          </button>
        </>
      ) : (
        <>
          <p>
            {tr(
              'This removes your profile, photo, messages and access on every device for this squad. Past results stay under “Former player”.',
            )}
          </p>
          {cloud && <p>{tr('Deleting your profile doesn’t cancel your pass.')}</p>}
          <label className="door-field">
            <b>{phrase('Type “{0}” to confirm', p.name)}</b>
            <input
              autoComplete="off"
              value={confirm}
              onChange={(e) => set(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
            />
          </label>
          <SettingsFoot>
            <button
              className="btn negative"
              disabled={busy || confirm !== p.name || status === 'offline'}
              onClick={async () => {
                if (
                  await decide(
                    tr('Delete your profile'),
                    tr('Permanently delete your profile from {0}?', g.name),
                    true,
                  )
                )
                  void send({ op: 'eraseProfile', confirm })
              }}
            >
              {tr('Delete your profile')}
            </button>
          </SettingsFoot>
        </>
      )}
    </section>
  )
}
