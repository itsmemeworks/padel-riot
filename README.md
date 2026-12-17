# Padel Riot

**A private padel league for 4–16 friends.** Book your usual court, ask who’s playing, draw the teams and give the bench something to shout about.

[Organise a squad](docs/organiser.md) · [Self-host](docs/self-hosting.md) · [Try the Worker](docs/worker.md) · [Contribute](CONTRIBUTING.md)

![Good mates. Bad losers. The animated Padel Riot website showing two pairs in the team reveal.](docs/screens/cover.png)

## Give it a spin

Use Node.js 24 and npm in this checkout. The [private beta](docs/beta.md) runs on your own machine with a fictional Thursday Club.

```sh
npm ci
npm run dev
```

Open [the website](http://127.0.0.1:5198/) and press **Play the draw**. Sound is optional. Pick a score after the teams land, watch the sets, then meet two rivals from that draw. Changing your pick won’t change the result.

<p align="center">
  <img width="31%" src="docs/screens/draw.jpg" alt="The five players orbit the draw as the four places fill up.">
  <img width="31%" src="docs/screens/bench.jpg" alt="The last player is benched and can still make a prediction.">
  <img width="31%" src="docs/screens/teams.jpg" alt="Cobalt take on Violet with both pairs’ previous win rates.">
</p>

### Find out who’s carrying you

[Open the head-to-head grid](http://127.0.0.1:5198/#numbers). Maya leads Jay **11–9** across the net. Put them on the same side and they’ve won **11 of 14**. Press **Replay** to watch the lead change, then switch to **Partners** to compare their records together and apart.

![Interactive rivalry grid with player portraits, match totals, a two-player score and a timeline of every meeting.](docs/screens/rivals.png)

- **[Race through 96 results](http://127.0.0.1:5198/#replay).** Follow one friend as the table moves, scrub back to a comeback or look for a personal best.
- **[Make a prediction](http://127.0.0.1:5198/#picks).** Three points for the winner, five for the exact score in sets. Reserves have their own table.
- **[Play a season](http://127.0.0.1:5198/#demo/cups).** Complete a Mini or Full Cup, chase badges and share monthly or yearly highlights.
- **[Run the whole demo](http://127.0.0.1:5198/#demo).** Switch players and try approvals, corrections, chat, rotation and imports. Change the demo size under **My account**.

## Bring your own friends

The development server keeps its squad data in memory. Stop it before using the same port for a persistent host. Keep the setup link private.

```sh
npm run build
npm run setup
npm start
```

Open the one-use link printed by setup, save your organiser recovery link and create a separate invite for your group. **The default URL only works on this computer.** For phones or remote players, choose a dedicated HTTPS origin before setup and follow the [hosting guide](docs/self-hosting.md).

| What the group needs                                                                          | Where it happens               |
| --------------------------------------------------------------------------------------------- | ------------------------------ |
| A venue, optional match chat and photos, member approvals, history permissions and a handover | **Squad → Admin**              |
| A Playtomic share, calendar event or manual booking                                           | **Add a match**                |
| Rotation, reserve order, locked draws and receipts                                            | **Matches → select a booking** |
| Four-player score review and a 12-hour window for corrections                                 | **Matches → select a result**  |
| A personal device link, sign-out or notification preferences                                  | **My account**                 |

Each squad has its own roster, results and access. The beta handles **one court per booking** and uses **Europe/London** time. Playtomic stays in charge of the booking. Padel Riot reads what you paste or import and never asks for your Playtomic credentials.

## Build and verify

```sh
npm run check
npm run test:host
npm run test:worker
npx playwright install chromium webkit
npm run test:e2e
```

The browser suite runs its own test server on port 5218. The SQLite and Worker checks create disposable stores. See the [testing notes](CONTRIBUTING.md) for details.

The same React components drive both the website and the app. Shared TypeScript rules handle rotation, scoring, Cups and statistics. The [API](server/README.md) supports a Node.js host with SQLite or a Worker with D1. See [security and reporting](SECURITY.md) before running a real squad.

**Private beta** · [AGPL-3.0-only](LICENSE) · [Third-party notices](public/notices.txt) · [Fictional portraits, artwork and fonts](docs/assets.md)
