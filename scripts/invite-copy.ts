import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

// Keep one translation source. Project just the invitation, navigation,
// conduct and validation copy from it, without bundling any server code.
const sources = [
  'src/main.tsx',
  'src/Root.tsx',
  'src/App.tsx',
  'src/Joining.tsx',
  'src/Theme.tsx',
  'src/ui.tsx',
  'src/Safety.tsx',
  'src/Plan.tsx',
  'src/language.tsx',
  'src/api.ts',
  'shared/protocol.ts',
  'shared/model.ts',
  'server/api.ts',
]
export function inviteCopy(): Plugin {
  return {
    name: 'riot-invite-copy',
    enforce: 'pre',
    resolveId(id) {
      const lang = /\/locales\/([a-z]{2})\.json\?invite(?:&|$)/.exec(id)?.[1]
      if (lang) return '\0riot-invite-' + lang
    },
    load(id) {
      const lang = /^\0riot-invite-([a-z]{2})$/.exec(id)?.[1]
      if (!lang) return
      const file = resolve('src/locales', lang + '.json')
      this.addWatchFile(file)
      const text = sources
        .map((file) => {
          this.addWatchFile(resolve(file))
          return readFileSync(file, 'utf8')
        })
        .join('\n')
        .replaceAll("\\'", "'")
        .replaceAll('\\"', '"')
      const copy = JSON.parse(readFileSync(file, 'utf8'))
      return {
        code:
          'export default ' +
          JSON.stringify(Object.fromEntries(Object.entries(copy).filter(([key]) => text.includes(key)))),
        map: null,
      }
    },
  }
}
