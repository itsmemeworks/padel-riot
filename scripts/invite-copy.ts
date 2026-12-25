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
  'src/Door.tsx',
  'src/Names.tsx',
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
export function inviteCopy(site = false): Plugin {
  let external = false
  return {
    name: 'riot-invite-copy',
    enforce: 'pre',
    configResolved(config) {
      external = config.command === 'build' && !config.build.lib && !config.build.ssr
    },
    resolveId(id) {
      const retry = /\/locales\/([a-z]{2})\.json\?retry(?:&|$)/.exec(id)?.[1]
      if (retry) return '\0riot-retry-' + retry
      const lang = /\/locales\/([a-z]{2})\.json\?invite(?:&|$)/.exec(id)?.[1]
      if (lang) return '\0riot-invite-' + lang
    },
    load(id) {
      const retry = /^\0riot-retry-([a-z]{2})$/.exec(id)?.[1]
      if (retry) {
        if (!external) return 'export default []'
        // Reference the same hashed modules as the lazy imports. Keep file
        // downloads and the server renderer free of web-only entry points.
        const file = resolve('src/locales', retry + '.json')
        const url = (id: string) =>
          'import.meta.ROLLUP_FILE_URL_' +
          this.emitFile({ type: 'chunk', id, preserveSignature: 'strict' })
        const paths = [url(file)]
        if (!site) paths.push(url(file + '?invite'))
        return 'export default [' + paths.join(',') + ']'
      }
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
