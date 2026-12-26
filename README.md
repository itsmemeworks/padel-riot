# Padel Riot

**Your own padel league.** The app that gets your mates on court, draws the teams and keeps score. Book wherever you like.

**[Start a squad · first month of Cloud free](https://cloud.padelriot.app/#create)** · **[Try the demo](https://padelriot.app/#demo)** · **[Self-host for free](#self-host-on-cloudflare)** · [Visit the website](https://padelriot.app/)

> **Maya** · [That smash of yours](https://padelriot.app/#numbers/rivals/maya/finn) won us about six points tonight.<br />
> **Finn** · I was playing against you.<br />
> **Maya** · I know.

[![Your own padel league. The Padel Riot website, with Maya and Ruby beating Liv and Zoe 6–4 on a padel court.](docs/screens/cover.png)](https://padelriot.app/)

**[Crea tu grupo · primer mes gratis en Cloud](https://cloud.padelriot.app/?lang=es#create)** · [Prueba la demo](https://padelriot.app/es/#demo) · [Busca un hueco](https://padelriot.app/es/#find-time) · [Sortea las parejas](https://padelriot.app/es/#draw) · [Instálalo en Cloudflare](https://padelriot.app/es/#install)

[English](https://padelriot.app/?lang=en) · [Español](https://padelriot.app/es/) · [Italiano](https://padelriot.app/?lang=it) · [Français](https://padelriot.app/?lang=fr) · [Português](https://padelriot.app/?lang=pt) · [Nederlands](https://padelriot.app/?lang=nl) · [Deutsch](https://padelriot.app/?lang=de) · [Svenska](https://padelriot.app/?lang=sv) · [Dansk](https://padelriot.app/?lang=da) · [Suomi](https://padelriot.app/?lang=fi)

**Already running a squad?** [Read the changes](CHANGELOG.md) · [Upgrade and roll back](docs/upgrade.md) · [Safety and reporting](CODE_OF_CONDUCT.md)

The website, demo and app follow your browser language. Use the globe to change it on this device. Play in Spanish, reply in Swedish and let everyone see the same draw. Names and chat messages stay as you wrote them. Set your home time zone once. Book a court abroad and everyone sees the court time plus their own if it differs.

**“Any night works for me.”** [Tap a few times in the weekend poll](https://padelriot.app/#find-time) and see how quickly that turns into Friday evening. [Chat before you have four](https://padelriot.app/#demo/chat/next), then [send the score to WhatsApp](https://padelriot.app/#match-day) with names and avatars or keep it anonymous.

**“I’m better on the left.”** [Pick your partner](https://padelriot.app/#demo/stats/pairs) and compare your win rates together and apart. Now [swap the opposition](https://padelriot.app/#demo/stats/teams) and replay the rivalry, one match at a time. [Pin a personal target](https://padelriot.app/#demo/achievements/p0) if you fancy chasing something other than that lob.

**“I never lose a tie-break.”** [Watch Maya in the ranking replay](https://padelriot.app/#replay), then open [her scorelines](https://padelriot.app/#demo/player/p0). Tap a percentage to see every match behind it. Including the one nobody mentions.

**“It was 7–6. I remember the lob.”** [Search the scorebook](https://padelriot.app/#demo/matches/results) for `Maya 7–6`. Find the match, check who actually won, then [try a Night scorecard](https://padelriot.app/#match-day). Save your best line for the caption.

## Get your squad online

**Organising the next game?** [Create a squad on Cloud](https://cloud.padelriot.app/#create) in your browser. Name the squad, add your nickname and save your organiser recovery link privately. Send **only the squad invite** to your mates. Approve friends in **Notifications**. Unsure who it is? Check their four digits privately first. [See the first-match guide](docs/organiser.md).

**Invited by a mate?** Open their private link or [paste their message](https://cloud.padelriot.app/#app) for a Cloud squad. If they host their own copy, use the address they sent you. Already signed in? [Open Cloud](https://cloud.padelriot.app/).

|                      | Padel Riot Cloud                                                                      | Open source on your own host                                                                   |
| -------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Get started          | [First month free, no card](https://cloud.padelriot.app/#create)                      | [Deploy on Cloudflare](https://padelriot.app/self-host) or [use Node.js](docs/self-hosting.md) |
| Players              | No squad size limit. Play in multiple squads                                          | 4–16 per squad. One squad per Cloudflare installation                                          |
| Storage              | 16 MB per squad. Photos, chat and imports pause at 90%. Bookings and scores continue. | [You control the limit](docs/archives.md). Provider quotas apply.                              |
| Game night           | Rotation, locked draws, predictions, score reviews, stats, Cups and Wrapped           | The same match features                                                                        |
| Upgrades and backups | We handle them                                                                        | You install updates and keep backups                                                           |
| Help                 | Private replies in **My account → Cloud support**                                     | [GitHub Discussions](https://github.com/itsmemeworks/padel-riot/discussions)                   |
| Cost                 | First month free. No automatic charges                                                | No Padel Riot subscription. Your provider’s costs may apply                                    |

**To celebrate launch, your first month of Cloud is free.** It starts when you create a squad or your organiser approves you. After that, a pass costs **£1.49 per player per month** if you opt in. Joining, organising and adding bookings stay free. To record a result, only the four who played will each need a pass. One pass covers all your linked Cloud squads. [Compare the options](https://padelriot.app/hosting) · [Cloud privacy and deletion](https://cloud.padelriot.app/about)

## Self-host on Cloudflare

This repository is the open-source edition. [Start with the one-click Cloudflare installer](https://padelriot.app/self-host) or [run the code yourself](#run-it-on-your-computer). You control the data. [Optional usage counts](docs/usage-counts.md) are off by default.

**[Practise the setup](https://padelriot.app/#install/practice)** with the Thursday Club. No account, no real invites. Choose **Back to setup** when you finish. When you’re ready, one organiser needs a Cloudflare account and a GitHub or GitLab account. Everyone else just needs an invite.

**[Got your own server?](https://padelriot.app/#install)** Follow four steps from GitHub, with the commands ready to copy. The [self-hosting guide](docs/self-hosting.md) has the detail.

**[Get a setup code and launch Cloudflare](https://padelriot.app/#install/cloudflare)** from your browser. Keep that tab open. The installer takes you to Cloudflare to approve your private copy. Already have a code? Go straight to the template below.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/itsmemeworks/padel-riot)

1. **Make a private copy.** Connect GitHub or GitLab. Tick **Create private Git repository**, choose **+ Create new** for D1 (your database) and turn off **Enable Preview builds**.
2. **Paste your code** into `RIOT_SETUP_CODE`. Get it from the [setup page](https://padelriot.app/#install/cloudflare) or generate 24 random letters and numbers in a password manager. Keep this code to yourself.
3. **Deploy and visit.** Enter the same code on your new site. Enter two names, keep your recovery link safe and create the group invite. Open **Finish setting up** to adjust the defaults. Send the group invite to your mates. The recovery link stays with you.

**[Give it your squad’s voice](docs/squad-style.md).** Add a badge, choose your colours and trim your mate’s “Leave it!” for the team draw. The app can’t promise they’ll leave it. Everyone chooses whether to hear the clips. Keep your private pack when you update or change hosts. [Try the editor](https://padelriot.app/#demo/style).

[Cloudflare walkthrough](docs/cloudflare.md#public-template) · [Prefer a desktop installer?](docs/cloudflare.md#automatic-setup) · [Already have the organiser kit?](docs/cloudflare.md#browser-setup)

![Organiser practice with squad and player names, an optional photo and a live squad preview.](docs/screens/setup.png)

## Meet the Thursday Club

Eight fictional players. Ninety-six matches. One ongoing disagreement about whether it hit the glass or the floor first.

[Play the draw](https://padelriot.app/#draw). Turn the sound on for the countdown, pick the final score and watch the sets. You can **Replay** the draw if you missed it. If you’re on your third replay, yes, those really are the teams.

<p align="center">
  <img width="31%" src="docs/screens/draw.jpg" alt="The five players orbit the draw as the four places fill up.">
  <img width="31%" src="docs/screens/bench.jpg" alt="The last player is benched and can still make a prediction.">
  <img width="31%" src="docs/screens/teams.jpg" alt="Cobalt take on Violet with both pairs’ previous win rates.">
</p>

### “We’re about even, aren’t we?”

Maya leads Jay **11–9**. Jay has a different way of adding it up.

[Pick any two players](https://padelriot.app/#numbers) and see what they’ve got to say for themselves. Press **Replay** to watch the lead change. Switch to **Partners** and suddenly Maya and Jay are all for playing together. They’ve won **11 of 14**.

![Maya leads Jay 11–9 on the rivalry grid. Jay calls it ten each, give or take. Maya suggests giving her one and taking one off him.](docs/screens/rivals.png)

<details>
<summary><strong>What about Ruby and Jay? They’ve played together seven times.</strong></summary>

[One win](https://padelriot.app/#numbers/partners/ruby/jay). They’ve had a word about the formation.

![Ruby proposes a new formation. Jay suggests opposite sides of the net.](docs/screens/partners.png)

</details>

**“👍”** For the time, the venue or the bit about buying everyone a pint? [Reply to the exact message](https://padelriot.app/#demo/chat/next) and [add your own catchphrases](https://padelriot.app/#demo/settings). Try it in the demo. Nothing goes to a real group.

### From the group chat

- [Liv and Finn](https://padelriot.app/#numbers/partners/liv/finn) called every ball down the middle. Unfortunately, they both called “yours”.
- [Maya and Zoe](https://padelriot.app/#numbers/partners/maya/zoe) kept the errors down. Easy enough when the other pair stick you in the fridge and you barely touch a ball.
- [Liv and Ruby](https://padelriot.app/#numbers/rivals/liv/ruby) are still deciding how many lobs count as taking the mick.

Pick any two faces on the grid and swap **Rivals** for **Partners**. There are 56 little conversations, all fictional. Tap **Share pair** to send that exact comparison to a mate.

### A few things to try before Thursday

- **[Find a game](https://padelriot.app/#demo/find).** “Any day except Thursday” is a useful answer now. Pick a week, tap **Any time**, clear Thursday and start the poll. Try **Simulate replies** to see which evenings have four players.
- **[Race through 96 results](https://padelriot.app/#replay).** Follow a player up the table. If you’re sharing a screenshot, you can stop the replay whenever you like.
- **[Make a prediction](https://padelriot.app/#picks).** Three points for the winner, five for the exact score in sets. Check [your last pick and best run](https://padelriot.app/#demo/stats/picks). The reserves get their own table. It’s possible to win something in your slippers.
- **[Try a Cup](https://padelriot.app/#demo/cups).** Change the score in [the last match](https://padelriot.app/#cup). Someone on the bench can still win the title. In the demo, play a Mini Cup (four appearances each) or a Full Cup (twelve), check who needs a win and replay the awards. See which of the [70 badges](https://padelriot.app/#demo/achievements/p0) you’d be chasing.
- **[Play Wrapped](https://padelriot.app/#demo/wrapped).** Monthly or yearly, the whole squad or just you. Pause on your best comeback and share the card. If the comeback was against you, there’s a handy switch for hiding names and faces.
- **[Run the whole demo](https://padelriot.app/#demo).** Switch players and try approvals, corrections, chat, rotation and imports. Change the demo size under **My account**.

## Run it on your computer

Install [Node.js 24](https://nodejs.org/en/download) and [Git](https://git-scm.com/downloads). In a terminal, run these lines in order.

```sh
git clone https://github.com/itsmemeworks/padel-riot.git
cd padel-riot
npm ci
npm run dev
```

Open [your local copy](http://127.0.0.1:5198/). Press **Ctrl+C** in the terminal to stop it. You can also [build a single-file demo](docs/demo.md) that plays offline.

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
| A venue, optional match chat and photos, member approvals, history permissions and a handover | **Squad → Organiser panel**    |
| A Playtomic share, screenshot, calendar event or manual booking                               | **Add a match**                |
| Rotation, reserve order, locked draws and receipts                                            | **Matches → select a booking** |
| Four-player score review and a 12-hour timer for unchallenged results                         | **Matches → select a result**  |
| A personal device link, sign-out or notification preferences                                  | **My account**                 |

Book one court for four or two for eight. For a two-court friendly, collect one set of replies, pick eight different players and enter each court’s score separately. Both games share a start time, time zone and reserve list.

**Using Playtomic?** Book there, then choose **Share → Share externally** and copy the whole message. Include the club heading and calendar line. A bare link to a private match can leave the time and score hidden. Use a screenshot to read the start and finish times on your device, or import a calendar event. [Bring previous scores into the table](docs/organiser.md#bring-past-results-over) with the organiser’s CSV template. Padel Riot never asks for your Playtomic password.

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

**Ten years of “I’m usually better than this.”** Open **Demo → Squad → Organiser panel → Try a decade → Add ten years of results** to jump from 96 to 1,040 results. Filter by year or player and replay the table. The [archive guide](docs/archives.md) covers storage use, backups and a 2,080-match test on both hosts.

The browser suite puts six friends in separate sessions and checks they all saw exactly the same draw. It runs its own server on port 5218. The SQLite and Worker checks create disposable stores. See the [testing notes](CONTRIBUTING.md) for details.

The same React components drive both the website and the app. Shared TypeScript rules handle rotation, scoring, Cups and statistics. The [API](server/README.md) supports a Node.js host with SQLite or a Worker with D1. See [security and reporting](SECURITY.md) before running a real squad.

## Join the conversation

[GitHub Discussions](https://github.com/itsmemeworks/padel-riot/discussions) is the clubhouse for players, organisers and contributors. Tell us [how many of you play](https://github.com/itsmemeworks/padel-riot/discussions/5) or settle an argument. [If you’re away with work, does that count as your turn to sit out?](https://github.com/itsmemeworks/padel-riot/discussions/1)

- **Setting up?** [Check who needs an account](https://github.com/itsmemeworks/padel-riot/discussions/2) or [ask a question](https://github.com/itsmemeworks/padel-riot/discussions/new?category=q-a).
- **Know a good house rule?** [Help us choose between a close game and a random draw](https://github.com/itsmemeworks/padel-riot/discussions/4).
- **Here for the group chat?** [Give us a two-line exchange](https://github.com/itsmemeworks/padel-riot/discussions/3) in the language you play in. Made-up names only, please.

## Fancy helping out?

[Report a problem](https://github.com/itsmemeworks/padel-riot/issues/new?template=bug.md), [suggest an idea](https://github.com/itsmemeworks/padel-riot/issues/new?template=idea.md) or [make your first edit](CONTRIBUTING.md#your-first-contribution) in the browser. A clearer sentence in the setup guide is a useful contribution. Leave real squad data out of public posts. For private reports, see [Security](SECURITY.md).

[Meet the community](https://github.com/itsmemeworks/padel-riot/discussions/5) · [What’s new](CHANGELOG.md) · [Organiser’s guide](docs/organiser.md) · [Hosting guide](docs/self-hosting.md) · [Design](design/README.md) · [Contributing](CONTRIBUTING.md)

**Open source** · [AGPL-3.0-only](LICENSE) · [Third-party notices](public/notices.txt) · [Fictional portraits, artwork and fonts](docs/assets.md)
