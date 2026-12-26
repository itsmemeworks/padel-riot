import type { ReactNode } from 'react'
import {
  Crown,
  Database,
  Flag,
  History,
  House,
  ListOrdered,
  MessageCircle,
  Palette,
  Server,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { active, player } from './display'
import { archiveSize } from '../shared/model'
import { cloud } from './edition'
import { useClub } from './context'
import { tr } from './language'
import { Avatar } from './ui'
import { SettingLine, SettingsFrame, type SettingGroup } from './SettingList'

export function AdminFrame({
  start,
  page,
  focus,
  heading,
  children,
  back,
}: {
  start?: ReactNode
  page?: string
  focus: string
  heading?: string
  children: ReactNode
  back?: () => void
}) {
  const { g, board, me, demo, games } = useClub()
  const used =
    board.space && board.archiveBudget
      ? Math.floor((100 * archiveSize(board.space)) / board.archiveBudget) + '%'
      : undefined
  const groups: SettingGroup[] = [
    {
      title: tr('People'),
      items: [
        {
          key: 'members',
          Icon: Users,
          label: tr('Members'),
          value: active(g).length,
          to: 'admin/members',
        },
        {
          key: 'reports',
          Icon: Flag,
          label: tr('Reports'),
          count: g.concerns?.length,
          to: 'admin/reports',
        },
        {
          key: 'invite',
          Icon: UserPlus,
          label: tr('Invites and requests'),
          count: board.pending.length,
          to: 'invite',
        },
        { key: 'order', Icon: ListOrdered, label: tr('Who rests first'), to: 'admin/order' },
      ],
    },
    {
      title: tr('The club'),
      items: [
        { key: 'setup', Icon: House, label: tr('Name, court and time'), to: 'admin/setup' },
        {
          key: 'rules',
          Icon: MessageCircle,
          label: tr('Chat, photos and old results'),
          to: 'admin/rules',
        },
        { key: 'style', Icon: Palette, label: tr('Squad style'), to: 'style' },
        {
          key: 'history',
          Icon: History,
          label: tr('Match history'),
          to: 'admin/history',
          value: games.length,
        },
      ],
    },
  ]
  if (!cloud && !demo)
    groups.push({
      title: tr('Behind the scenes'),
      items: [
        !!board.space && {
          key: 'storage',
          Icon: Database,
          label: tr('Storage'),
          value: used,
          to: 'admin/storage',
        },
        {
          key: 'hosting',
          Icon: Server,
          label: tr('Your server'),
          value: board.host?.version,
          to: 'admin/hosting',
        },
      ],
    })
  if (!demo)
    groups.push({
      title: tr('Stepping back'),
      items: [
        { key: 'handover', Icon: Crown, label: tr('Hand over the squad'), to: 'admin/handover' },
        { key: 'delete', Icon: Trash2, label: tr('Delete {0}', g.name), to: 'admin/delete', risk: true },
      ],
    })
  return (
    <SettingsFrame
      groups={groups}
      nav={tr('Run the squad')}
      focus={focus}
      heading={heading}
      page={page}
      scope="admin"
      back={back}
      opening={
        <>
          {start}
          <SettingLine
            item={{
              key: 'account',
              to: 'account',
              label: tr('Your account'),
              face: <Avatar p={player(g, me)} size={34} decorative />,
            }}
          />
        </>
      }
    >
      {children}
    </SettingsFrame>
  )
}
