import { inviteCopy } from './scripts/invite-copy.ts'
import { paint } from './src/design.ts'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { version } from './shared/release.ts'
import { readerAssets } from './scripts/riot-reader.ts'
import { loadScreen } from './scripts/load-screen.ts'
import { alertWorker } from './scripts/alert-worker.ts'
import { sourceForBuild, deployForBuild } from './shared/source.ts'
export default defineConfig(({ mode }) => {
  // Git ignores private packs, but Vite copies public/ verbatim, including
  // ignored files. Fail before either a dev server or a deploy can expose one.
  if (
    readdirSync('public', { recursive: true, encoding: 'utf8' }).some((file) =>
      /\.squad\.json$/i.test(file),
    )
  )
    throw Error('Move squad packs out of public/ before starting Padel Riot.')
  const env = loadEnv(mode, process.cwd(), 'VITE_RIOT_')
  return {
    plugins: [
      react(),
      inviteCopy(),
      {
        name: 'riot-launch-colour',
        transformIndexHtml: (html) => html.replaceAll('__RIOT_LAUNCH__', paint.launch),
        generateBundle() {
          const fileName = 'riot.webmanifest'
          const manifest = JSON.parse(readFileSync('public/' + fileName, 'utf8'))
          this.emitFile({
            type: 'asset',
            fileName,
            source:
              JSON.stringify(
                { ...manifest, background_color: paint.launch, theme_color: paint.launch },
                null,
                2,
              ) + '\n',
          })
        },
      },
      alertWorker(),
      loadScreen(),
      readerAssets(),
      {
        name: 'riot-version',
        transformIndexHtml: () => [
          { tag: 'meta', attrs: { name: 'padel-riot-version', content: version } },
        ],
      },
    ],
    define: {
      __RIOT_SOURCE_URL__: JSON.stringify(sourceForBuild(env.VITE_RIOT_SOURCE_URL)),
      __RIOT_DEPLOY_URL__: JSON.stringify(deployForBuild(env.VITE_RIOT_DEPLOY_REPO)),
      __RIOT_CLOUD__: 'false',
      __RIOT_STANDALONE__: 'false',
    },
    build: { target: 'es2022', chunkSizeWarningLimit: 530 },
  }
})
