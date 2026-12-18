# Padel Riot

**A self-hosted padel league for 4–16 mates.** Book one court, rotate the four, draw the pairs and keep score. The bench gets a prediction league of its own.

> **Finn** · What time are we playing Thursday?<br />
> **Maya** · Seven.<br />
> **Finn** · I can do half seven.<br />
> **Maya** · You booked it.

[What’s new](CHANGELOG.md) · [Organise a squad](docs/organiser.md) · [Cloudflare setup](docs/cloudflare.md) · [Run your own server](docs/self-hosting.md) · [Contribute](CONTRIBUTING.md)

![Good mates. Bad losers. The animated Padel Riot website showing two pairs in the team reveal.](docs/screens/cover.png)

## Get your squad online

One organiser needs a Cloudflare account. Everyone else needs an invite. If your group already has a name, you’ve finished the part most likely to take all evening.

**Have the organiser kit?** Extract the ZIP and open **START HERE.html**. You can practise the five steps before signing in to Cloudflare.

**[Start with the Cloudflare guide](docs/cloudflare.md).** The private beta includes a browser installer for anyone without GitHub or Node.js. You can also unzip the source on a computer with Node.js 24 and open **Install on Cloudflare** to create the app and database automatically.

![The organiser adjusts the number of players in a new squad, with a live preview of the club pass.](docs/screens/setup.png)

<details>
<summary>Native template for the public release</summary>

Cloudflare requires public source for its native button. Keep using [the private installer](docs/cloudflare.md#browser-setup) until that release.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/pete001/padel-riot)

When prompted, use a fresh, random 24-character secret for `RIOT_SETUP_CODE`. Save it privately. You’ll need it to unlock your new address.

</details>

## Meet the Thursday Club

Eight fictional players. Ninety-six matches. One ongoing disagreement about whether it hit the glass or the floor first.

Try the [single-file offline demo](docs/demo.md), or run the [private beta](docs/beta.md) with Node.js 24 and npm. All the interactive links below open on your **local development server**.

```sh
npm ci
npm run dev
```

Open [the website](http://127.0.0.1:5198/) and press **Play the draw**. Turn the sound on for the countdown, pick the final score and watch the sets. You can **Replay** the draw if you missed it. If you’re on your third replay, yes, those really are the teams.

<p align="center">
  <img width="31%" src="docs/screens/draw.jpg" alt="The five players orbit the draw as the four places fill up.">
  <img width="31%" src="docs/screens/bench.jpg" alt="The last player is benched and can still make a prediction.">
  <img width="31%" src="docs/screens/teams.jpg" alt="Cobalt take on Violet with both pairs’ previous win rates.">
</p>

### “We’re about even, aren’t we?”

Maya leads Jay **11–9**. Jay has a different way of adding it up.

[Pick any two players](http://127.0.0.1:5198/#numbers) and see what they’ve got to say for themselves. Press **Replay** to watch the lead change. Switch to **Partners** and suddenly Maya and Jay are all for playing together. They’ve won **11 of 14**.

![Maya leads Jay 11–9 on the rivalry grid. Jay calls it ten each, give or take. Maya suggests giving her one and taking one off him.](docs/screens/rivals.png)

<details>
<summary><strong>What about Ruby and Jay? They’ve played together seven times.</strong></summary>

One win. They’ve had a word about the formation.

![Ruby proposes a new formation. Jay suggests opposite sides of the net.](docs/screens/partners.png)

</details>

### A few things to try before Thursday

- **[Race through 96 results](http://127.0.0.1:5198/#replay).** Follow a player up the table. If you’re sharing a screenshot, you can stop the replay whenever you like.
- **[Make a prediction](http://127.0.0.1:5198/#picks).** Three points for the winner, five for the exact score in sets. The reserves get their own table. It’s possible to win something in your slippers.
- **[Play a season](http://127.0.0.1:5198/#demo/cups).** Four appearances each in the Mini Cup, twelve in the Full Cup. Collect badges, finish the season and share a monthly or yearly Wrapped.
- **[Run the whole demo](http://127.0.0.1:5198/#demo).** Switch players and try approvals, corrections, chat, rotation and imports. Change the demo size under **My account**.

## Host on your own Node server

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
| Four-player score review and a 12-hour timer for unchallenged results                         | **Matches → select a result**  |
| A personal device link, sign-out or notification preferences                                  | **My account**                 |

Each squad has its own roster, results and access. The beta handles **one court per booking** and uses **Europe/London** time. Playtomic stays in charge of the booking. Padel Riot reads what you paste or import and never asks for your Playtomic credentials.

## Build and verify

```sh
npm run check
npm run test:host
npm run test:install
npm run test:worker
npm run test:years
npm run check:release
npx playwright install chromium webkit
npm run test:e2e
```

**Ten years of “I’m usually better than this.”** Open **Demo → Squad → Admin → Try a decade** to jump from 96 to 1,040 results. Filter by year or player and replay the table. The [archive guide](docs/archives.md) covers storage use, backups and a 2,080-match test on both hosts.

The browser suite puts six friends in separate sessions and checks they all saw exactly the same draw. It runs its own server on port 5218. The SQLite and Worker checks create disposable stores. See the [testing notes](CONTRIBUTING.md) for details.

The same React components drive both the website and the app. Shared TypeScript rules handle rotation, scoring, Cups and statistics. The [API](server/README.md) supports a Node.js host with SQLite or a Worker with D1. See [security and reporting](SECURITY.md) before running a real squad.

Found a bug or got an idea? [Here’s how to get involved](CONTRIBUTING.md).

**Private beta** · [AGPL-3.0-only](LICENSE) · [Third-party notices](public/notices.txt) · [Fictional portraits, artwork and fonts](docs/assets.md)
