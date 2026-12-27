# Contributing to Padel Riot

If the draw puts you with the same person three Thursdays running, that’s possible. If it puts you with yourself, we’d love the steps to reproduce it.

## Your first contribution

You can help in five minutes, even if you’ve never written code. Start in [Discussions](https://github.com/itsmemeworks/padel-riot/discussions/5). Sign in to GitHub, open a conversation and add a comment. We’d love to hear [how your group handles the fifth player](https://github.com/itsmemeworks/padel-riot/discussions/1) or [what you’d change](https://github.com/itsmemeworks/padel-riot/discussions/new?category=ideas). If you need help, [ask the community](https://github.com/itsmemeworks/padel-riot/discussions/new?category=q-a).

- **Try a match.** [Open the demo](https://padelriot.app/#demo) on your phone. Can you find out who’s sitting out and make a prediction? If you get stuck, [tell us where](https://github.com/itsmemeworks/padel-riot/issues/new?template=bug.md). A short description is enough.
- **Try organising.** Extract the [organiser kit](https://github.com/itsmemeworks/padel-riot/releases/latest/download/Padel-Riot-organiser.zip) and open **START HERE.html → Practise first**. If a step is confusing, suggest the words you’d like to see or edit the [organiser guide](docs/organiser.md).
- **Suggest a specific change.** [Open an issue](https://github.com/itsmemeworks/padel-riot/issues/new?template=idea.md) about something your group does every week. An issue is a public conversation about a problem or an idea. [Check existing issues](https://github.com/itsmemeworks/padel-riot/issues) first in case someone has already started one.

Please use invented names and bookings. Public posts, screenshots and files must leave out real contact details, invitations, scores from private squads, recordings, recovery links and device subscriptions. If you think someone’s data or access is at risk, [report it privately](SECURITY.md).

### Edit a guide in your browser

1. Sign in to GitHub. Open the file you’d like to improve, such as [the organiser guide](https://github.com/itsmemeworks/padel-riot/blob/main/docs/organiser.md), and select the pencil icon.
2. If GitHub asks you to **fork**, accept. A fork is your own copy of the project. You can safely try things there.
3. Make one small change. Use **Preview** to check the result. Choose **Commit changes** and write a short summary, such as “Explain which link goes in the group chat”. If offered a choice, create a new branch.
4. Choose **Propose changes** or **Create pull request**. Check the comparison goes from your branch into `itsmemeworks/padel-riot` on `main`. A pull request asks the team to review your edit before it goes into the shared project.
5. Say what you changed and how you checked it. “I previewed the guide and followed the link” is enough for a link fix. GitHub runs automated checks. If one fails or needs maintainer approval, leave a comment and we can help.

### Help with a translation

Do your mates actually say it like that? [Play a match in Spanish](https://padelriot.app/?lang=es#demo) or change language with the globe. Tell us the page, the current line and what your group would say in [Discussions](https://github.com/itsmemeworks/padel-riot/discussions/5). Feel free to write in the language you play in.

You can also [edit a translation](https://github.com/itsmemeworks/padel-riot/tree/main/src/locales) using the pencil steps above. The English text on the left identifies the line. Edit the words on the right. Keep each numbered placeholder such as `{0}` exactly once for each time it appears in English. You can move it to where a name or number fits. Keep line breaks in share messages. The short labels have to fit a 320px phone.

Developers can run `npm test` to check the dictionaries and `npm run test:e2e` to try them in both browsers. The active languages are in [language.tsx](src/language.tsx). Only translate text that the app provides. Put names, club details and scores into placeholders and leave real chat untouched.

### Small code changes

Want to write a better return for a smash? [Try the rivalries grid](https://padelriot.app/#numbers), pick two players, then switch to **Partners**. Their two-line exchanges live in [ThursdayChat.tsx](src/ThursdayChat.tsx). Pick one pair, keep the score accurate and check their conversation in both modes.

For bigger changes, talk through the idea in an issue first so we can help work out what to test.

## Writing for the squad

Write the way you’d message someone you play with every week. A little detail goes further than a punchline. “We both called yours” tells us exactly what happened.

Keep the jokes in the examples. A real player should never look like they said something they didn’t. Bookings, scores, alerts, permissions and recovery steps need a straight answer.

The [Thursday Club conversations](src/ThursdayChat.tsx) use the fictional website results. If you change the sample players or scores, check both sides of the rivalry grid. Jay will check anyway.

## Development

Install [Git](https://git-scm.com/downloads) and [Node.js 24](https://nodejs.org/en/download). Use **Fork** on the [project page](https://github.com/itsmemeworks/padel-riot) and copy your fork’s HTTPS address from **Code**. Replace `YOUR-USERNAME` below with your GitHub name.

```sh
git clone https://github.com/YOUR-USERNAME/padel-riot.git
cd padel-riot
git switch -c improve-squad-guide
npm ci
npm run dev
```

Open [your local copy](http://127.0.0.1:5198/). Stop the server with **Ctrl+C**. When you’re happy with your changes, use `git status` to review the files. Commit just the ones you intended to change, then run `git push -u origin improve-squad-guide`. Open your fork in GitHub and choose **Compare & pull request**.

For a different port run `PORT=5200 npm run dev`. The in-memory server binds to loopback. Use a separate browser profile for each test player. A second tab in the same browser shares cookies.

| Directory          | Responsibility                                                                          |
| ------------------ | --------------------------------------------------------------------------------------- |
| `shared/`          | Rules, statistics, demo fixtures, imports, messages and request types                   |
| `src/`             | React website, app pages, draw and replay components, motion and sound                  |
| `src/website/`     | The public website: its court, playable features, phones, stats and own translations    |
| `server/`          | Per-squad permissions, API, revisions, signatures, alert delivery and database adapters |
| `migrations/`      | Numbered SQL shared between SQLite and D1                                               |
| `design/`          | How every screen looks, reads and moves, with the colours and sizes to use              |
| `scripts/`         | Setup, backups, notices and disposable integration checks                               |
| `test/` and `e2e/` | Rules and server tests, then browser journeys and accessibility checks                  |

Change the shared rules and enforce permissions on the server. Add tests for allowed and rejected actions, fresh and stale revisions, and the 4, 5 and 16 player cases. Add a new numbered migration for schema changes. Never edit applied migrations in place. Keep the API response filtered for each recipient.

## Changing how something looks

[The design](design/README.md) is the one place colours, type, layout, movement, wording and limits are decided. [See every screen live](https://itsmemeworks.github.io/padel-riot/design/) before you start.

- Building something it already shows? Match it by day and by night, on a phone and a wide window.
- Need something different? Change the design in the same pull request, then run `npm run design`. Don’t add a one-off colour or size to the app.

`npm test` checks that the app’s colours and limits agree with the design.

## Checks before review

**Adding something players can use?** Show it on [the website](https://padelriot.app/). Give someone new a way to try it with fictional data, link to the right demo screen and update the comparison if needed. Try a phone and a keyboard, check the other languages and add a browser test. Mention the change in your pull request. If the change only affects the server, a short explanation is enough.

For a guide edit, preview it and follow any links you changed. For code, start with `npm run check` and try the affected screen. Let us know what you tried and where you could use help. Here’s how to run the full set locally.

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
npm run test:matches
npm audit
```

- `check` runs Oxlint, TypeScript, tests, notice verification and both production builds. Run `npm run lint` for a quick local check. If a dependency changes, run `npm run notices` and review the resulting licences.
- Each pull request runs an npm audit and a read-only Dependabot preview on the proposed package files. The preview shows available updates in the log. High or critical npm advisories fail the audit. Dependabot opens grouped update pull requests for npm and GitHub Actions each week. Those changes go through the same checks.
- `test:install` checks provisioning, a failed install, isolation and a local bundle. `build:kit` makes the single-file installer and the browser suite runs its ZIP through a disposable Pages runtime. These checks need no cloud credentials.
- `test:host` exercises a fresh SQLite store, single-use setup, two isolated squads, a restart, snapshot creation and restoration. `test:worker` tests local D1 and the Worker with temporary setup secrets. Both expect a completed build.
- `test:matches` uses the web assets from `npm run build`. It covers joining, recovery, booking, availability, match chat, reserve offers, results and offline play in Chromium and WebKit. Each scenario has its own local Cloudflare Worker and D1 database. No Cloudflare login is needed.
- `test:years` checks [ten seasons of history](docs/archives.md), migration and restoration on SQLite and a local D1 emulator. It does not contact a live squad.
- `check:release` checks tracked files or a clean source ZIP, including relative documentation links, packaged asset licences and all production notices. [Release checks](docs/releasing.md) also cover the full history.
- The browser suite starts its own server on port 5218. Leave this port free. Set `CHROME_BINARY` to an existing Chromium-compatible executable to use that instead of Playwright’s bundled Chromium. The mobile project still needs Playwright WebKit.
- Keep the draw replay, prediction and head-to-head walkthrough usable with touch, keyboard, reduced motion and at narrow widths. Recheck focus when exiting a draw. Test with long names, a new player with no games and group sizes on both sides of eight.
- Do not attach live traces, session logs or database files. Report the checks run and any device or cloud limitations. See [the pilot checklist](docs/beta.md) for real-device coverage.

Use `npm run format` to apply the repository’s formatting. Keep secrets in a separate directory, including for local tests. The code licence is [AGPL-3.0-only](LICENSE). Record asset provenance in [docs/assets.md](docs/assets.md).
