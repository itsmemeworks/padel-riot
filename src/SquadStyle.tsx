import { useEffect, useState } from 'react'
import {
  AudioLines,
  Check,
  ChevronRight,
  Download,
  FileUp,
  ImagePlus,
  MessageCircle,
  Palette,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  blankStyle,
  call,
  greeting,
  kitRule,
  maxKitBytes,
  palettes,
  squadKit,
  type SquadKit,
  type Style,
} from '../shared/identity.js'
import { name, type Group } from './display.js'
import { useClub } from './context'
import { Page } from './Club'
import { playerCount, tr } from './language'
import { thumbnail } from './thumbnail'
import { Ball, download } from './ui'
import { VoiceEditor } from './VoiceEditor'
import { stopClip } from './sound'

export function SquadMark({ label, style, href }: { label: string; style?: Style; href?: string }) {
  const Tag = href ? 'a' : 'span'
  return (
    <Tag href={href} className="squad-mark" title={label}>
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
const pick = (values: string[], seed: number) => values[seed % values.length] || ''
export function hello(g: Group, id: string, seed: number) {
  const who = name(g, id)
  return greeting(pick(g.style?.greetings ?? [], seed), who) || tr('Ready, {0}?', who)
}
export function quip(g: Group, id: string, seed: number) {
  return greeting(pick(g.style?.lines ?? [], seed), name(g, id))
}
const titles = (): Record<Style['palette'], string> => ({
  riot: 'Padel Riot',
  electric: tr('Electric'),
  clay: tr('Clay'),
  mint: tr('Mint'),
  violet: tr('Violet'),
})
type Update = (patch: Partial<Style>) => void

function BadgeEditor({
  kit,
  patch,
  rename,
}: {
  kit: SquadKit
  patch: Update
  rename: (s: string) => void
}) {
  const { toast } = useClub()
  const { style } = kit
  const colours = titles()
  return (
    <section className="card stack">
      <h2>
        <Palette />
        {tr('Club colours')}
      </h2>
      <label>
        {tr('Squad name')}
        <input value={kit.name} required maxLength={42} onChange={(e) => rename(e.target.value)} />
      </label>
      <div className="badge-upload">
        {style.badge ? (
          <img alt="" width="68" height="68" src={style.badge} />
        ) : (
          <span aria-hidden="true">
            <ImagePlus />
          </span>
        )}
        <div>
          <label className="btn soft compact file">
            <Upload />
            {style.badge ? tr('Replace badge') : tr('Upload badge')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file)
                  try {
                    patch({ badge: await thumbnail(file) })
                  } catch (err) {
                    toast((err as Error).message, true)
                  }
              }}
            />
          </label>
          {style.badge ? (
            <button className="plain" type="button" onClick={() => patch({ badge: '' })}>
              {tr('Remove badge')}
            </button>
          ) : (
            <small>{tr('Square image · JPG, PNG or WebP')}</small>
          )}
        </div>
      </div>
      <div className="palette-picks" role="group" aria-label={tr('Club colours')}>
        {palettes.map((p) => (
          <button
            key={p}
            type="button"
            data-palette={p}
            aria-pressed={p === style.palette}
            onClick={() => patch({ palette: p })}
          >
            <i>{p === style.palette && <Check size={18} strokeWidth={3} />}</i>
            <span>{colours[p]}</span>
          </button>
        ))}
      </div>
    </section>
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
function Words({ style, patch }: { style: Style; patch: Update }) {
  return (
    <section className="card stack">
      <h2>
        <MessageCircle />
        {tr('Banter')}
      </h2>
      <p>{tr('One per line. Put {name} where a player’s nickname should go.')}</p>
      {(['greetings', 'lines', 'calls'] as const).map((field) => {
        const title =
          field === 'greetings'
            ? tr('Greetings')
            : field === 'lines'
              ? tr('One-liners')
              : tr('Match catchphrases')
        const max = field === 'greetings' ? 48 : field === 'lines' ? 100 : 8
        const limit = field === 'greetings' ? 50 : field === 'lines' ? 110 : 10
        const value = style[field].join('\n')
        return (
          <label key={field} className="kit-lines">
            <span className="side-by">
              {title}
              <small>
                {split(style[field]).length} / {max}
              </small>
            </span>
            <textarea
              aria-label={title}
              rows={field === 'lines' ? 5 : 3}
              value={value}
              maxLength={max * (limit + 3)}
              placeholder={
                field === 'greetings'
                  ? tr('Ready, {name}?')
                  : field === 'lines'
                    ? tr('Maybe try one smash at half power.')
                    : tr('Mine!')
              }
              onChange={(e) => patch({ [field]: e.target.value.split('\n') })}
            />
            <small>
              {field === 'calls'
                ? tr('Two words, ten characters. Tap these as match reactions.')
                : tr('Up to {0} characters per line.', limit)}
            </small>
          </label>
        )
      })}
    </section>
  )
}

function StarterPhotos({ style, patch }: { style: Style; patch: Update }) {
  const { g, toast } = useClub()
  const [who, set] = useState('')
  const [photo, pic] = useState('')
  const add =
    who.trim() &&
    photo &&
    style.starters.length < 16 &&
    !style.starters.some((p) => p.name.toLowerCase() === who.trim().toLowerCase())
  return (
    <details className="card starter-photos" open={style.starters.length > 0 || undefined}>
      <summary>
        {tr('Starter photos')} · {style.starters.length}
      </summary>
      <div className="stack">
        <p>
          {tr(
            'With permission, match a photo to an exact nickname. It applies once on approval. Players can change or remove it.',
          )}
        </p>
        {style.starters.map((p, i) => (
          <div className="flex" key={i}>
            <img src={p.photo} width="40" height="40" alt="" />
            <b>{p.name}</b>
            <button
              className="icon-btn"
              type="button"
              aria-label={tr('Remove {0}', p.name)}
              onClick={() => patch({ starters: style.starters.filter((_, j) => i !== j) })}
            >
              <X />
            </button>
          </div>
        ))}
        {!g.settings.photos ? (
          <small>{tr('Enable profile photos in Squad settings to use starter photos.')}</small>
        ) : (
          style.starters.length < 16 && (
            <>
              <label>
                {tr('Nickname')}
                <input maxLength={22} value={who} onChange={(e) => set(e.target.value)} />
              </label>
              <div className="button-row">
                {photo && <img src={photo} width="42" height="42" alt="" />}
                <label className="btn soft compact file">
                  <Upload />
                  {tr('Choose photo')}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0]
                      e.target.value = ''
                      if (f)
                        try {
                          pic(await thumbnail(f))
                        } catch (err) {
                          toast((err as Error).message, true)
                        }
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="btn soft compact"
                  disabled={!add}
                  onClick={() => {
                    patch({ starters: [...style.starters, { name: who.trim(), photo }] })
                    set('')
                    pic('')
                  }}
                >
                  {tr('Add photo')}
                </button>
              </div>
            </>
          )
        )}
      </div>
    </details>
  )
}
function Preview({ kit }: { kit: SquadKit }) {
  const { g, me } = useClub()
  const [seed, preview] = useState(0)
  const style = normal(kit.style)
  const sample = { ...g, name: kit.name.trim() || g.name, style }
  return (
    <div className="kit-preview card stack" data-palette={style.palette}>
      <div className="side-by">
        <b className="label">{tr('Preview')}</b>
        <button
          type="button"
          className="icon-btn"
          aria-label={tr('Shuffle greeting')}
          onClick={() => preview(seed + 1)}
        >
          <Shuffle />
        </button>
      </div>
      <div className="preview-top">
        <SquadMark label={sample.name} style={style} />
      </div>
      <div>
        <strong>{hello(sample, me, seed)}</strong>
        <p>
          {quip(sample, me, seed) ||
            (!g.settings.capacity
              ? sample.name + ' · ' + playerCount(g.players.filter((p) => !p.retired).length)
              : tr(
                  '{0} · {1} of {2} players',
                  sample.name,
                  g.players.filter((p) => !p.retired).length,
                  g.settings.capacity,
                ))}
        </p>
      </div>
      <div className="kit-court">
        <div className="court-art" aria-hidden="true">
          <div className="match-lines" />
        </div>
        <Ball className="hero-ball" />
        <b className="label">{tr('Next match')}</b>
        <strong>19:00</strong>
        <span>{g.settings.venue || tr('Home court')}</span>
      </div>
      <div className="button-row reacts preview-calls">
        {['🔥', '👏', ...style.calls.slice(0, 8)].map((label, i) => (
          <span key={i}>{label}</span>
        ))}
      </div>
      <small>
        <ShieldCheck size={15} />
        {tr('Only approved players see your squad style. The app icon stays Padel Riot.')}
      </small>
    </div>
  )
}

function Editor({ bank }: { bank: string[] }) {
  const { decide, offerUndo, board, g, move, go, busy, toast, path, demo } = useClub()
  const exit = !demo && path === 'style/kickoff' ? 'kickoff' : 'admin'
  const [origin] = useState({ stamp: g.styleAt ?? 0, original: g.name })
  const [kit, update] = useState(() => squadKit(g.name, g.style ?? blankStyle(), bank))
  const [tab, show] = useState<'look' | 'words' | 'sound' | 'pack'>('look')
  const [trimming, edit] = useState(false)
  const [loaded, read] = useState<typeof kit | null>(null)
  const style = normal(kit.style)
  const patch: Update = (changes) => update((old) => ({ ...old, style: { ...old.style, ...changes } }))
  const passed = kitRule.safeParse({ ...kit, style })
  const invalid = !passed.success
  const issue = !kit.name.trim()
    ? tr('Enter a squad name.')
    : style.calls.length > 8 ||
        style.calls.some((c) => !call.safeParse(c).success) ||
        new Set(style.calls.map((s) => s.toLowerCase())).size !== style.calls.length
      ? tr('Use up to eight different catchphrases, each with at most two words and ten characters.')
      : style.clips.some((c) => !c.label.trim() || !c.events.length)
        ? tr('Give each clip a name and at least one event.')
        : invalid
          ? tr('Check the names, line lengths and pack size.')
          : style.starters.length && !g.settings.photos
            ? tr('Turn on profile photos first or remove the starter photos.')
            : trimming
              ? tr('Add or cancel the current clip first.')
              : undefined
  useEffect(() => () => stopClip(), [])
  const save = async (reset = false) => {
    if (!reset && (!passed.success || issue)) return
    if (
      reset &&
      !(await decide(
        tr('Reset squad style'),
        tr('Reset the badge, colours, banter and sounds? Your name, player profiles and matches stay.'),
      ))
    )
      return
    const result = await move(
      { type: 'style', ...origin, kit: reset ? null : passed.data! },
      reset ? tr('Squad style reset') : tr('Squad style saved'),
    )
    if (result) {
      if (reset && g.style)
        offerUndo({
          type: 'style',
          action: {
            type: 'style',
            original: origin.original,
            // The demo increments only the style counter. Live storage stamps
            // the reset with the squad revision, including other activity.
            stamp: (demo ? origin.stamp : board.revision) + 1,
            kit: squadKit(g.name, g.style, bank),
          },
        })
      go(exit)
    }
  }
  const options = [
    ['look', tr('Club colours'), Palette],
    ['words', tr('Banter'), MessageCircle],
    ['sound', tr('Sounds'), AudioLines],
    ['pack', tr('Squad pack'), FileUp],
  ] as const
  return (
    <Page title={tr('Squad style')} subtitle={g.name}>
      <div className="studio">
        <section className="stack">
          <div className="style-tabs" role="group" aria-label={tr('Squad style')}>
            {options.map(([id, title, Icon]) => (
              <button
                type="button"
                key={id}
                disabled={trimming && tab !== id}
                aria-pressed={id === tab}
                onClick={() => show(id)}
              >
                <Icon />
                {title}
              </button>
            ))}
          </div>
          {loaded && (
            <div className="hint" role="status">
              <Check />
              <div>
                {tr('Pack loaded for preview. Save to apply it.')}
                <button
                  type="button"
                  className="plain undo-import"
                  disabled={trimming || busy}
                  onClick={() => {
                    stopClip()
                    update(loaded)
                    read(null)
                    show('look')
                  }}
                >
                  {tr('Undo import')}
                </button>
              </div>
            </div>
          )}
          {tab === 'look' ? (
            <>
              <BadgeEditor kit={kit} patch={patch} rename={(label) => update({ ...kit, name: label })} />
              <StarterPhotos style={style} patch={patch} />
            </>
          ) : tab === 'words' ? (
            <Words style={kit.style} patch={patch} />
          ) : tab === 'sound' ? (
            <VoiceEditor kit={kit} update={update} busy={edit} />
          ) : (
            <section className="card stack">
              <h2>
                <FileUp />
                {tr('Squad pack')}
              </h2>
              <p>
                {tr(
                  'Move your look and sounds to another Padel Riot installation. Preview the changes here before saving.',
                )}
              </p>
              {demo && (
                <div className="hint warn">
                  {tr('Demo changes stay in this browser. Use a sample pack on shared devices.')}
                </div>
              )}
              <label className="btn primary file">
                <Upload />
                {tr('Import pack')}
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (!f) return
                    try {
                      if (f.size > maxKitBytes) throw Error()
                      const result = kitRule.safeParse(JSON.parse(await f.text()))
                      if (!result.success) throw Error()
                      update(result.data)
                      read(kit)
                      show('look')
                    } catch {
                      toast(tr('Choose a valid Padel Riot squad pack under 1.35 MB.'), true)
                    }
                  }}
                />
              </label>
              <button
                type="button"
                className="btn soft"
                disabled={invalid}
                onClick={() =>
                  passed.success &&
                  download(JSON.stringify(passed.data), 'padel-riot.squad.json', 'application/json')
                }
              >
                <Download />
                {tr('Export pack')}
              </button>
              <small>
                {tr(
                  'Keep this file private. It includes recordings and unclaimed starter photos. Accounts, matches and sign-in links stay on the original host.',
                )}
              </small>
              {g.style && (
                <button
                  type="button"
                  className="plain remove-clip"
                  disabled={busy}
                  onClick={() => save(true)}
                >
                  <Trash2 />
                  {tr('Reset squad style')}
                </button>
              )}
            </section>
          )}
          <div
            className="kit-actions stack"
            data-changed={
              !!(
                loaded ||
                g.name !== kit.name ||
                JSON.stringify(g.style ?? blankStyle()) !== JSON.stringify(style)
              )
            }
          >
            {issue && (
              <small className={trimming ? '' : 'error'} role="status">
                {issue}
              </small>
            )}
            <div className="button-row">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => go(exit)}>
                {tr('Cancel')}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={busy || !!issue}
                onClick={() => save()}
              >
                {tr('Save style')}
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        <aside>
          <Preview kit={kit} />
        </aside>
      </div>
    </Page>
  )
}
export function SquadStyle() {
  const { voices } = useClub()
  if (!voices.recordings)
    return (
      <Page title={tr('Squad style')}>
        {voices.failed ? (
          <button type="button" className="btn soft" onClick={voices.reload}>
            <RotateCcw />
            {tr('Retry loading sounds')}
          </button>
        ) : (
          <p role="status">{tr('Loading sounds…')}</p>
        )}
      </Page>
    )
  return <Editor bank={voices.recordings} />
}
