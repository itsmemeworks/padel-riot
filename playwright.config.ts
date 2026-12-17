import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:5218'
export default defineConfig({
  testDir: './e2e',
  timeout: 75000,
  expect: { timeout: 9000 },
  workers: 1,
  retries: 0,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL,
    locale: 'en-GB',
    timezoneId: 'Europe/London',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 950 },
        launchOptions: { executablePath: process.env.CHROME_BINARY || undefined },
      },
    },
    {
      name: 'mobile',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command: 'npm run build && node build/server/node.js --dev --test',
    url: baseURL + '/health',
    env: { PORT: '5218' },
    timeout: 55000,
    reuseExistingServer: false,
  },
})
