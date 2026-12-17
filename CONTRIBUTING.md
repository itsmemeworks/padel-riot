# Contributing during the beta

Use a private branch, synthetic nicknames and invented booking references. Public examples must work without private league data. Keep real contacts, screenshots, voice recordings, access links and push subscriptions outside this project. Report sensitive issues through the [private process](SECURITY.md).

## Development

Use Node.js 24, `npm ci` and `npm run dev`. Open `http://127.0.0.1:5198/`. For a different port run `PORT=5200 npm run dev`. The in-memory server binds to loopback. Use a separate browser profile for each test player. A second tab in the same browser shares cookies.

| Directory          | Responsibility                                                                          |
| ------------------ | --------------------------------------------------------------------------------------- |
| `shared/`          | Rules, statistics, demo fixtures, imports, messages and request types                   |
| `src/`             | React website, app pages, draw and replay components, motion and sound                  |
| `server/`          | Per-squad permissions, API, revisions, signatures, alert delivery and database adapters |
| `migrations/`      | Numbered SQL shared between SQLite and D1                                               |
| `scripts/`         | Setup, backups, notices and disposable integration checks                               |
| `test/` and `e2e/` | Rules and server tests, then browser journeys and accessibility checks                  |

Change the shared rules and enforce permissions on the server. Add tests for allowed and rejected actions, fresh and stale revisions, and the 4, 5 and 16 player cases. Add a new numbered migration for schema changes. Never edit applied migrations in place. Keep the API response filtered for each recipient.

## Checks before review

```sh
npm run check:format
npm run check
npm run test:host
npm run test:worker
npx playwright install chromium webkit
npm run test:e2e
npm audit
```

- `check` runs TypeScript, tests, notice verification and both production builds. If a dependency changes, run `npm run notices` and review the resulting licences.
- `test:host` exercises a fresh SQLite store, single-use setup, two isolated squads, a restart, snapshot creation and restoration. `test:worker` tests local D1 and the Worker with temporary setup secrets. Both expect a completed build.
- The browser suite starts its own server on port 5218. Leave this port free. Set `CHROME_BINARY` to an existing Chromium-compatible executable to use that instead of Playwright’s bundled Chromium. The mobile project still needs Playwright WebKit.
- Keep the draw replay, prediction and head-to-head walkthrough usable with touch, keyboard, reduced motion and at narrow widths. Recheck focus when exiting a draw. Test with long names, a new player with no games and group sizes on both sides of eight.
- Do not attach live traces, session logs or database files. Report the checks run and any device or cloud limitations. See [the pilot checklist](docs/beta.md) for real-device coverage.

Use `npm run format` to apply the repository’s formatting. Keep secrets in a separate directory, including for local tests. The code licence is [AGPL-3.0-only](LICENSE). Record asset provenance in [docs/assets.md](docs/assets.md).
