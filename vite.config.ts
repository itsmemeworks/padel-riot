import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { sourceForBuild } from './shared/source.ts'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_RIOT_SOURCE_URL')
  return {
    plugins: [react()],
    define: {
      __RIOT_SOURCE_URL__: JSON.stringify(sourceForBuild(env.VITE_RIOT_SOURCE_URL)),
      __RIOT_STANDALONE__: 'false',
    },
    build: { target: 'es2022', chunkSizeWarningLimit: 530 },
  }
})
