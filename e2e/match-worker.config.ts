import { defineConfig } from '@playwright/test'
import base from '../playwright.config'

export default defineConfig({
  ...base,
  metadata: { workerFixture: process.env.RIOT_TEST_WORKER || 'self-hosted' },
  testDir: '.',
  testMatch: ['**/match-roles.spec.ts', '**/match-find.spec.ts', '**/offline-squad.spec.ts'],
  timeout: 100000,
  outputDir: '../test-results/worker-matches',
  webServer: undefined,
})
