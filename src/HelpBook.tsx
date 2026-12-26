import { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  Play,
  MessageCircle,
  Server,
  ShieldCheck,
  Shuffle,
  Ticket,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { tr, useLanguage } from './language'
import { cloud, standalone } from './edition'
import { cloudSite } from '../shared/source'
import { useClub } from './context'
import { player } from './display'
import { Avatar } from './ui'
import { SettingTitle, SettingsBlock } from './SettingList'
import './how-to.css'

function Question({ Icon, title, text }: { Icon: LucideIcon; title: string; text: string }) {
  return (
    <details>
      <summary>
        <Icon aria-hidden="true" />
        <b>{title}</b>
        <ChevronDown aria-hidden="true" />
      </summary>
      <p>{text}</p>
    </details>
  )
}

// Also used by Cloud's signed-out help screen. No club context or player data.
export function HelpNotes({ onPass, onDelete }: { onPass?: () => void; onDelete?: () => void }) {
  const lang = useLanguage()
  const policy = (cloud ? '/' : cloudSite) + 'about.html?lang=' + lang
  return (
    <div className="guide-notes">
      <h2>{tr('How it works')}</h2>
      <div className="guide-lines">
        <Question
          Icon={Shuffle}
          title={tr('Who sits out, and why')}
          text={tr(
            'Whoever’s played longest without a break sits out first. Saying you can’t play doesn’t count as a rest.',
          )}
        />
        <Question
          Icon={CheckCheck}
          title={tr('When a score counts')}
          text={tr('All four can approve or correct it. No objections in 12 hours? It counts.')}
        />
        {cloud &&
          (onPass ? (
            <button onClick={onPass}>
              <Ticket aria-hidden="true" />
              <b>{tr('What a pass is for')}</b>
              <ChevronRight aria-hidden="true" />
            </button>
          ) : (
            <Question
              Icon={Ticket}
              title={tr('What a pass is for')}
              text={tr(
                'Set up and book for free. Only the four on court need a pass to record a score.',
              )}
            />
          ))}
      </div>
      <h2>{tr('Your data')}</h2>
      <div className="guide-lines">
        <a href={policy} target="_blank" rel="noopener noreferrer">
          <ShieldCheck aria-hidden="true" />
          <span>
            <b>{cloud ? tr('Privacy') : tr('App privacy')}</b>
            {cloud && <small>{tr('What we keep, and why')}</small>}
          </span>
          <ArrowUpRight aria-hidden="true" />
        </a>
        <a href={policy + '#terms'} target="_blank" rel="noopener noreferrer">
          <FileText aria-hidden="true" />
          <b>{tr('Terms')}</b>
          <ArrowUpRight aria-hidden="true" />
        </a>
        {onDelete && (
          <button onClick={onDelete}>
            <Trash2 aria-hidden="true" />
            <span>
              <b>{tr('Delete my profile')}</b>
              <small>{tr('Your results stay with the squad')}</small>
            </span>
            <ChevronRight aria-hidden="true" />
          </button>
        )}
      </div>
      <p>
        {!cloud &&
          tr(
            'Padel Riot’s privacy page covers the app. Your host decides how the server keeps your data.',
          )}{' '}
        {tr('These open in your browser.')}
      </p>
    </div>
  )
}

export function HelpBook({ hasPass }: { hasPass: boolean }) {
  const { g, admin, demo, go } = useClub()
  const [copied, mark] = useState(false)
  const [manual, show] = useState(false)
  const owner = player(g, g.owner)
  const self = !cloud && !demo
  return (
    <section className="setting-series">
      <SettingTitle label={tr('Help')} />
      <h2 className="night-shout">{self ? tr('Your host runs this one.') : tr('What do you need?')}</h2>
      {self ? (
        <>
          <p>
            {tr(
              '{0} lives on a private server. For access or anything missing, ask the person who looks after it.',
              g.name,
            )}
          </p>
          <div className="guide-call">
            <h3>
              <Server aria-hidden="true" /> {location.host}
            </h3>
            <p>
              {tr('Your matches, chat and photos are kept there. Padel Riot can’t see or restore them.')}
            </p>
            {manual && (
              <input
                aria-label={tr('Copy the address')}
                readOnly
                onFocus={(e) => e.target.select()}
                value={location.origin}
              />
            )}
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.origin)
                  mark(true)
                } catch {
                  show(true)
                }
              }}
            >
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? tr('Copied') : tr('Copy the address')}
            </button>
          </div>
          {owner && (
            <SettingsBlock
              group={{
                items: [
                  {
                    key: 'owner',
                    face: <Avatar p={owner} size={44} decorative />,
                    label: owner.name,
                    note: tr('Organiser'),
                    tap: () => go('player/' + owner.id),
                  },
                ],
              }}
            />
          )}
        </>
      ) : cloud && !demo ? (
        <>
          <p>{tr('Quick answers first. A person if that doesn’t do it.')}</p>
          <div className="guide-call">
            <h3>{tr('Ask us')}</h3>
            <p>{tr('Private, and nothing to do with your squad’s chat.')}</p>
            <button onClick={() => go('support')}>
              <MessageCircle aria-hidden="true" />
              {tr('Write to support')}
            </button>
          </div>
        </>
      ) : null}
      <SettingsBlock
        group={{ items: [{ key: 'tour', label: tr('Show me around'), Icon: Play, to: 'start' }] }}
      />
      {!standalone && (
        <HelpNotes
          onPass={hasPass ? () => go('account/pass') : undefined}
          onDelete={admin || demo ? undefined : () => go('account/delete')}
        />
      )}
    </section>
  )
}
