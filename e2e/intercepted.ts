import { test } from '@playwright/test'

// A service worker can take ownership before page.route sees a simulated
// response or navigation. Scope this fixture to intercepted journeys only.
// Live Node and Worker tests exercise the installed worker directly.
export const it = test.extend({ serviceWorkers: 'block' })
