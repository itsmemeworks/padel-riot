import { useState } from 'react'
import { CheckCircle, Circle, Crown, FlaskConical, Flag, Palette, UserPlus, Trophy } from 'lucide-react'
import { tr } from './language'
import { useClub } from './context'
import { active, name, archiveSize } from './display'
import { cloud, showcase } from './edition'
import { AdminFrame } from './AdminFrame'
import { SettingLine, SettingTitle, SettingsBlock, useTwinSettings } from './SettingList'
import { PlayerLink } from './PlayerLink'
import { ClubBasics, HouseSettings } from './AdminSettings'
import { MatchArchive, RestOrder } from './AdminRecords'
import { Storage, Retention, YourServer, DeleteClub, Decade } from './Hosting'
import { Members, Handover, Reconnect, RemoveMember } from './MemberControls'
import { Reports } from './Safety'
import './admin.css'

function GettingStarted() {
  const { board, g, go } = useClub()
  const n = active(g).length
  return (
    <SettingsBlock
      scope="start"
      group={{
        items: [
          { key: 'name', label: tr('Name it'), note: g.name, Icon: CheckCircle, to: 'admin/setup' },
          {
            key: 'court',
            label: tr('Say where you play'),
            note: g.settings.venue || tr('Saves typing it for every match'),
            Icon: g.settings.venue ? CheckCircle : Circle,
            to: 'admin/setup',
          },
          {
            key: 'first',
            label: n === 1 ? tr('Invite three more') : tr('Invite someone'),
            note: tr('One link for the group chat'),
            Icon: n >= 4 ? CheckCircle : Circle,
            tap: () => go(board.pending.length ? 'requests' : 'invite'),
          },
        ],
      }}
    />
  )
}

function Attention() {
  const { board, g } = useClub()
  const requests = board.pending.length
  const reports = g.concerns?.length
  return (
    <SettingsBlock
      scope="review"
      group={{
        items: [
          !!requests && {
            key: 'gate',
            Icon: UserPlus,
            label: tr('At the gate'),
            count: requests,
            to: 'requests',
          },
          !!reports && {
            key: 'reports',
            Icon: Flag,
            label: tr('Reports'),
            count: reports,
            to: 'admin/reports',
          },
          !!board.handover && {
            key: 'handover',
            Icon: Crown,
            label: tr('Hand over the squad'),
            value: name(g, board.handover.to),
            to: 'admin/handover',
          },
        ],
      }}
    />
  )
}

function Run({ compact = false }: { compact?: boolean }) {
  const { board, g, demo, games, go } = useClub()
  const n = active(g).length
  const used =
    !cloud && board.space && board.archiveBudget
      ? Math.floor((100 * archiveSize(board.space)) / board.archiveBudget)
      : undefined
  return (
    <section className="setting-series admin-land">
      <SettingTitle label={games.length ? tr('Your squad, your rules.') : tr('Three jobs, then play.')}>
        {g.name}
      </SettingTitle>
      <Attention />
      {!games.length && <GettingStarted />}
      {!compact && (
        <>
          <div className="settings-box extra-counts">
            <button onClick={() => go('admin/members')}>
              <b>{tr('People')}</b>
              <strong>{n}</strong>
              <small>
                {n === 1
                  ? tr('Just you')
                  : g.settings.capacity
                    ? tr('of {0} places', g.settings.capacity)
                    : tr('No limit on Cloud')}
              </small>
            </button>
            <button onClick={() => go('admin/history')}>
              <b>{tr('Matches')}</b>
              <strong>{games.length}</strong>
              <small>{games.length ? tr('Confirmed only') : tr('Not yet')}</small>
            </button>
            {used != null && !demo && (
              <button onClick={() => go('admin/storage')}>
                <b>{tr('Storage')}</b>
                <strong>{used}%</strong>
              </button>
            )}
          </div>
          <button className="squad-studio" onClick={() => go('style')}>
            <Palette aria-hidden />
            <b>{tr('Make it look like yours')}</b>
            <span>{tr('Court colour, badge, greetings and the noises you make.')}</span>
          </button>
        </>
      )}
      <SettingLine
        item={{
          key: 'cups',
          Icon: Trophy,
          label: tr('The Cup'),
          note: tr('View or manage season'),
          to: 'cups',
        }}
      />
      {demo && !showcase && (
        <a href="#demo/setup" className="btn soft">
          <FlaskConical aria-hidden />
          {tr('Try organiser setup')}
        </a>
      )}
      {demo && <Decade />}
    </section>
  )
}

export function Organiser() {
  const { path, board, admin, g, demo, go } = useClub()
  const [, requested, id, item] = path.split('/')
  const wide = useTwinSettings()
  const page = requested || undefined
  const [ranSquad] = useState(admin)
  if (!admin) {
    if (page === 'handover' && !demo)
      return (
        <div className="safety-centre">
          <Handover accepted={ranSquad || id === g.owner} />
        </div>
      )
    return (
      <section className="safety-centre setting-series">
        <PlayerLink id={g.owner} size={60} both />
        <SettingTitle label={tr('This bit’s {0}’s.', name(g, g.owner))}>
          {tr(
            'Only the organiser can open these settings. If something needs changing, ask {0}.',
            name(g, g.owner),
          )}
        </SettingTitle>
        <button className="btn primary" onClick={() => go('squad')}>
          {tr('Back to the squad')}
        </button>
      </section>
    )
  }
  function panel() {
    switch (page) {
      case 'members':
        return <Members picked={id} />
      case 'setup':
      case 'zone':
        return <ClubBasics clock={page === 'zone'} />
      case 'rules':
        return <HouseSettings />
      case 'history':
        return <MatchArchive />
      case 'reports':
        return <Reports detail={id} selected={item} />
      case 'order':
        return <RestOrder key={g.order.join()} />
      case 'remove':
        return <RemoveMember id={id} />
      case 'storage':
        if (!cloud && !demo && board.space) return id === 'retention' ? <Retention /> : <Storage />
        break
      case 'hosting':
        if (!cloud && !demo) return <YourServer />
        break
      case 'delete':
        if (!demo) return <DeleteClub />
        break
      case 'reconnect':
        if (!demo) return <Reconnect id={id} />
        break
      case 'handover':
        if (!demo) return <Handover id={id} />
        break
    }
    return <Run />
  }
  const focus =
    page === 'zone' ? 'setup' : ['reconnect', 'remove'].includes(page ?? '') ? 'members' : (page ?? '')
  return (
    <AdminFrame page={page} focus={focus} start={!wide && <Run compact />}>
      {panel()}
    </AdminFrame>
  )
}
