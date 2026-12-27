import { useEffect, useRef, useState } from 'react'
import { Download, FileUp, RefreshCw, RotateCcw, Trash2 } from 'lucide-react'
import {
  blankStyle,
  kitRule,
  maxKitBytes,
  squadKit,
  type SquadKit,
  type Style,
} from '../shared/identity.js'
import { useClub } from './context'
import { useDraftExit } from './useDraftExit'
import { tr } from './language'
import { liveEntry } from './edition'
import { download } from './ui'
import { readDraft, VoiceEditor, type VoiceDraft } from './VoiceEditor'
import { stopClip } from './sound'
import { StylePreview } from './StylePreview'
import { BadgeEditor, Words } from './KitFields'
import { StarterPhotos } from './StarterPhotos'
import { AdminFrame } from './AdminFrame'
import { SettingsFoot, SettingTitle, useTwinSettings } from './SettingList'

export function SquadMark({ label, style, href }: { label: string; style?: Style; href?: string }) {
  const Tag = href ? 'a' : 'span'
  return (
    <Tag href={href} className="squad-mark" data-palette={style?.palette} title={label}>
      {!style ? (
        <span className="squad-racket" aria-hidden="true" />
      ) : style.badge ? (
        <img width="40" height="40" alt="" src={style.badge} />
      ) : (
        <span aria-hidden="true">{Array.from(label)[0]?.toUpperCase()}</span>
      )}
      <span>
        <b>{label}</b>
        <small>PADEL RIOT</small>
      </span>
    </Tag>
  )
}

const split = (text: string[]) => text.map((v) => v.trim()).filter(Boolean)
function normal(style: Style): Style {
  return {
    ...style,
    greetings: split(style.greetings),
    lines: split(style.lines),
    calls: split(style.calls),
  }
}
type Original = { stamp: number; original: string; kit: SquadKit }
function Editor({ first }: { first: Original }) {
  const { decide, offerUndo, board, g, move, go, busy, path, demo, voices, status } = useClub()
  const setup = path.split('/')[1] === 'kickoff'
  const exit = setup ? 'kickoff' : 'admin'
  const link = setup ? 'style/kickoff' : 'style'
  const here = path === link ? 'look' : path.slice(link.length + 1)
  const options = [
    ['look', tr('Look')],
    ['banter', tr('Banter')],
    ['sounds', tr('Sounds')],
    ['pack', tr('Pack')],
  ] as const
  const starter = here === 'starters',
    clip = here === 'clip'
  const tab = starter ? 'look' : clip ? 'sounds' : options.some((v) => v[0] === here) ? here : 'look'
  const twin = useTwinSettings()
  const [kit, update] = useState(first.kit)
  const [loaded, read] = useState<SquadKit>()
  const [bad, damage] = useState(false)
  const [reading, wait] = useState(false)
  const [typing, write] = useState('')
  const [active, edit] = useState<VoiceDraft>()
  const [trimmed, markTrimmed] = useState(false)
  const unfinished = clip && (trimmed || active === 'loading')
  const edited = kit !== first.kit && JSON.stringify(kit) !== JSON.stringify(first.kit)
  const discard = useDraftExit(edited || !!typing || unfinished, {
    title: tr('Your changes to this squad style will be lost.'),
    leave: tr('Leave without saving?'),
    stay: tr('Keep editing'),
    retains: (next) => !unfinished && (next === link || next.startsWith(link + '/')),
  })
  const picker = useRef<HTMLInputElement>(null)
  const request = useRef(0)
  const changed = first.stamp !== (g.styleAt ?? 0) || first.original !== g.name
  const style = normal(kit.style)
  const patch = (delta: Partial<Style>) =>
    update((old) => ({ ...old, style: { ...old.style, ...delta } }))
  const parsed = kitRule.safeParse({ ...kit, style })
  const noPhotos = !!style.starters.length && !g.settings.photos
  const issue = typing.trim()
    ? tr('Add or cancel the reaction first.')
    : !kit.name.trim()
      ? tr('Enter a squad name.')
      : noPhotos
        ? tr('Turn on profile photos first or remove the starter photos.')
        : parsed.success
          ? ''
          : tr('Check the names, line lengths and pack size.')
  const held = busy || reading || status === 'offline'
  const warning = tr(
    'The style was changed on another device while you were here. Saving now would replace that with yours.',
  )
  function page(where: string) {
    stopClip()
    go(where === 'look' ? link : link + '/' + where)
  }
  function leave() {
    if (starter || clip) {
      page(tab)
      return
    }
    go(exit)
  }
  useEffect(
    () => () => {
      stopClip()
      request.current++
    },
    [],
  )
  useEffect(() => {
    if (!clip) {
      edit(undefined)
      request.current++
    }
  }, [clip])
  async function save(reset = false) {
    if (held || (!reset && (!parsed.success || issue))) return
    if (changed && !(await decide(tr('Save for everyone'), warning, true, tr('Keep theirs')))) return
    if (
      reset &&
      !(await decide(
        tr('Reset the style'),
        tr('Reset the badge, colours, banter and sounds? Your name, player profiles and matches stay.'),
        true,
        tr('Keep ours'),
      ))
    )
      return
    // Confirming a conflict accepts exactly that version. A third edit during
    // the confirmation must still be rejected by the server.
    const stamp = g.styleAt ?? 0
    const result = await move(
      { type: 'style', stamp, original: g.name, kit: reset ? null : parsed.data! },
      reset ? tr('Squad style reset') : tr('Squad style saved'),
    )
    if (!result) return
    if (reset && g.style && voices.recordings)
      offerUndo({
        type: 'style',
        action: {
          type: 'style',
          original: g.name,
          stamp: (demo ? stamp : board.revision) + 1,
          kit: squadKit(g.name, g.style, voices.recordings),
        },
      })
    discard(() => go(exit))
  }
  function open(draft?: VoiceDraft) {
    if (!draft) {
      discard(() => page('sounds'))
      return
    }
    edit(draft)
    if (!clip) page('clip')
  }
  function pickAudio() {
    picker.current?.click()
  }
  async function choose(file: File) {
    const id = ++request.current
    open('loading')
    const selected = await readDraft(file)
    if (id === request.current) edit(selected)
  }
  const sound = (
    <VoiceEditor
      kit={kit}
      update={update}
      active={clip ? active : undefined}
      dirty={markTrimmed}
      open={open}
      choose={pickAudio}
    />
  )
  const body = starter ? (
    <StarterPhotos style={style} patch={patch} close={() => page('look')} />
  ) : clip && active ? (
    sound
  ) : (
    <>
      {twin && <SettingTitle label={tr('Squad style')} />}
      <div className="studio">
        <aside>
          <StylePreview kit={{ ...kit, style }} />
        </aside>
        <div className="setting-series studio-tools">
          {loaded && (
            <div role="status" className="setting-callout">
              {tr(
                'You’re looking at “{0}”. Check all four tabs. Nobody else sees it until you save.',
                kit.name,
              )}
            </div>
          )}
          {changed && (
            <div role="alert" className="setting-alert style-note">
              <RefreshCw />
              {warning}
            </div>
          )}
          {noPhotos && (
            <div role="alert" className="setting-alert">
              {tr('Turn on profile photos first or remove the starter photos.')}
              <button className="btn soft compact" type="button" onClick={() => patch({ starters: [] })}>
                {tr('Remove starter photos')}
              </button>
            </div>
          )}
          {demo && (
            <div className="setting-callout">
              {tr('Demo changes stay in this browser. Use a sample pack on shared devices.')}
            </div>
          )}
          <div className="style-tabs" role="group" aria-label={tr('Squad style')}>
            {options.map(([key, title]) => (
              <button
                type="button"
                key={key}
                disabled={reading}
                aria-pressed={tab === key}
                onClick={() => page(key)}
              >
                {title}
              </button>
            ))}
          </div>
          {tab === 'look' ? (
            <BadgeEditor
              style={style}
              patch={patch}
              label={kit.name.trim() || g.name}
              portraits={() => page('starters')}
              wait={wait}
            />
          ) : tab === 'banter' ? (
            <Words style={kit.style} patch={patch} typing={typing} setText={write} />
          ) : tab === 'sounds' ? (
            sound
          ) : (
            <>
              {bad && (
                <div className="setting-alert" role="alert">
                  {tr('That isn’t a squad pack, or it’s damaged. Nothing’s changed.')}
                </div>
              )}
              <div className="settings-box">
                <button
                  type="button"
                  className="setting-line"
                  disabled={!parsed.success}
                  onClick={() =>
                    parsed.success &&
                    download(JSON.stringify(parsed.data), 'padel-riot.squad.json', 'application/json')
                  }
                >
                  <span className="setting-icon">
                    <Download />
                  </span>
                  <span className="setting-name">
                    <b>{tr('Save your pack')}</b>
                    <small>{tr('Badge, colours, banter, sounds and starter photos in one file.')}</small>
                  </span>
                </button>
                <label className="setting-line file">
                  <span className="setting-icon">
                    <FileUp />
                  </span>
                  <span className="setting-name">
                    <b>{tr('Load a pack')}</b>
                    <small>{tr('You see it first. Nothing changes until you save.')}</small>
                  </span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    disabled={reading}
                    aria-label={tr('Load a pack')}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file) return
                      wait(true)
                      try {
                        if (file.size > maxKitBytes) throw Error()
                        const check = kitRule.safeParse(JSON.parse(await file.text()))
                        if (!check.success) throw Error()
                        update(check.data)
                        read(kit)
                        write('')
                        damage(false)
                        page('look')
                      } catch {
                        damage(true)
                      } finally {
                        wait(false)
                      }
                    }}
                  />
                </label>
              </div>
              <small>
                {tr(
                  'Keep this file private. It includes recordings and unclaimed starter photos. Accounts, matches and sign-in links stay on the original host.',
                )}
              </small>
              <label>
                {tr('Squad name')}
                <input
                  maxLength={42}
                  value={kit.name}
                  disabled={reading}
                  onChange={(e) => update({ ...kit, name: e.target.value })}
                />
              </label>
              {g.style && (
                <div className="settings-box">
                  <button
                    type="button"
                    className="setting-line warning-line"
                    disabled={held || !voices.recordings}
                    onClick={() => save(true)}
                  >
                    <span className="setting-icon">
                      <Trash2 />
                    </span>
                    <span className="setting-name">
                      <b>{tr('Reset to plain Padel Riot')}</b>
                      <small>{tr('Results and people aren’t touched')}</small>
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
          {issue && !noPhotos && (
            <p className="error" role="status">
              {issue}
            </p>
          )}
          {status === 'offline' && <p role="status">{tr('Offline')}</p>}
          {demo && (
            <a className="btn soft" href={liveEntry}>
              {tr('Start a real squad to keep it')}
            </a>
          )}
          <SettingsFoot>
            <button
              className="btn primary"
              type="button"
              disabled={held || !!issue}
              onClick={() => save()}
            >
              {demo ? tr('Try it in the demo') : tr('Save for everyone')}
            </button>
            {loaded ? (
              <button
                className="btn soft"
                type="button"
                disabled={reading || busy}
                onClick={() => {
                  stopClip()
                  update(loaded)
                  read(undefined)
                  write('')
                  damage(false)
                  page('pack')
                }}
              >
                {tr('Forget the pack')}
              </button>
            ) : changed ? (
              <button className="btn soft" type="button" onClick={() => discard(() => go(exit))}>
                {tr('Keep theirs')}
              </button>
            ) : setup ? (
              <button className="btn soft" type="button" onClick={leave}>
                {tr('Cancel')}
              </button>
            ) : null}
          </SettingsFoot>
        </div>
      </div>
    </>
  )
  return (
    <AdminFrame
      focus="style"
      page="style"
      back={leave}
      heading={starter || clip ? undefined : tr('Squad style')}
    >
      <div className="style-lab setting-series">
        {tab === 'sounds' && (
          <input
            ref={picker}
            hidden
            type="file"
            accept="audio/*,.wav,.m4a,.mp3"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void choose(file)
            }}
          />
        )}
        {body}
      </div>
    </AdminFrame>
  )
}

export function SquadStyle() {
  const { g, voices } = useClub()
  // Loading a newer recording bank mustn't unmount a half-finished draft.
  const [first, remember] = useState<Original>()
  if (!first && voices.recordings) {
    remember({
      stamp: g.styleAt ?? 0,
      original: g.name,
      kit: squadKit(g.name, g.style ?? blankStyle(), voices.recordings),
    })
  }
  if (first) return <Editor first={first} />
  return (
    <AdminFrame page="style" focus="style">
      <SettingTitle label={tr('Squad style')} />
      {voices.failed ? (
        <button type="button" className="btn soft" onClick={voices.reload}>
          <RotateCcw />
          {tr('Retry loading sounds')}
        </button>
      ) : (
        <p role="status">{tr('Loading sounds…')}</p>
      )}
    </AdminFrame>
  )
}
