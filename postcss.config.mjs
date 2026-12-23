import { fileURLToPath } from 'node:url'
import { designVariables } from './src/design.ts'

// Vite reads this for the app, the standalone demo, the site and the installer.
export default {
  plugins: [
    {
      postcssPlugin: 'riot-design',
      Once(sheet, { result, parse }) {
        const rules = designVariables(sheet.toString())
        if (rules) sheet.prepend(parse(rules, { from: sheet.source.input.file }))
        result.messages.push({
          type: 'dependency',
          plugin: 'riot-design',
          file: fileURLToPath(new URL('./src/design.ts', import.meta.url)),
        })
      },
    },
  ],
}
