# Contributing to Padel Riot

If the draw puts you with the same person three Thursdays running, that’s possible. If it puts you with yourself, we’d love the steps to reproduce it.

For a bug report, tell us the squad size, what you did, what you expected and which browser you used. For a feature, start with the bit of your weekly game that’s harder than it needs to be.

Fork the repository and work on a branch. Use fictional nicknames and invented booking references. Public examples must work without private league data. Keep real contacts, screenshots, voice recordings, access links and push subscriptions outside this project. Report sensitive issues through the [private process](SECURITY.md).

## Writing for the squad

Write the way you’d message someone you play with every week. A little detail goes further than a punchline. “Same time Thursday?” is usually enough.

Keep the jokes in the examples. A real player should never look like they said something they didn’t. Bookings, scores, alerts, permissions and recovery steps need a straight answer.

The [Thursday Club conversations](src/ThursdayChat.tsx) use the fictional website results. If you change the sample players or scores, check both sides of the rivalry grid. Jay will check anyway.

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
npm run test:install
npm run test:worker
npm run test:years
npm run check:release
npx playwright install chromium webkit
npm run test:e2e
npm audit
```

- `check` runs TypeScript, tests, notice verification and both production builds. If a dependency changes, run `npm run notices` and review the resulting licences.
- `test:install` checks provisioning, a failed install, isolation and a local bundle. `build:kit` makes the single-file installer and the browser suite runs its ZIP through a disposable Pages runtime. These checks need no cloud credentials.
- `test:host` exercises a fresh SQLite store, single-use setup, two isolated squads, a restart, snapshot creation and restoration. `test:worker` tests local D1 and the Worker with temporary setup secrets. Both expect a completed build.
- `test:years` checks [ten seasons of history](docs/archives.md), migration and restoration on SQLite and a local D1 emulator. It does not contact a live squad.
- `check:release` checks tracked files or a clean source ZIP, including relative documentation links, packaged asset licences and all production notices. [Release checks](docs/releasing.md) also cover the full history.
- The browser suite starts its own server on port 5218. Leave this port free. Set `CHROME_BINARY` to an existing Chromium-compatible executable to use that instead of Playwright’s bundled Chromium. The mobile project still needs Playwright WebKit.
- Keep the draw replay, prediction and head-to-head walkthrough usable with touch, keyboard, reduced motion and at narrow widths. Recheck focus when exiting a draw. Test with long names, a new player with no games and group sizes on both sides of eight.
- Do not attach live traces, session logs or database files. Report the checks run and any device or cloud limitations. See [the pilot checklist](docs/beta.md) for real-device coverage.

Use `npm run format` to apply the repository’s formatting. Keep secrets in a separate directory, including for local tests. The code licence is [AGPL-3.0-only](LICENSE). Record asset provenance in [docs/assets.md](docs/assets.md).
