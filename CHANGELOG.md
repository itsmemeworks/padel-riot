# Release notes

## 0.4.1 · Cloudflare update checks

- **Check for updates** can read the latest release on Cloudflare Workers again. This also fixes the same request setting for optional usage reports. Reporting stays off until an organiser enables it. Neither request follows redirects.
- **Start a squad** keeps the prepared link when you copy it or hold the button down while the website loads.
- **Self-host setup** now goes straight to the hosting instructions on the website. The downloadable organiser kit still includes **Practise first**.

**For hosts.** Protocol 1. [Upgrade from 0.4.0 or an earlier version](docs/upgrade.md). There are no database changes from [0.4.0](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.4.0). If the old check cannot reach GitHub, [get the download here](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.4.1).

## 0.4.0 · Match night

[Try the demo](https://padelriot.app/#demo) · [Get the organiser kit](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.4.0) · [Upgrade your squad](docs/upgrade.md)

- **Get your first four together.** See the court fill as you name the squad. Try a pretend draw before you invite anyone. Practice stays on your device.
- **Pick a night.** Compare replies, book a time and see who’s playing and who’s waiting. Open the match to chat, react, draw the pairs and make a prediction.
- **Settle the score.** Check a result together, suggest a correction and follow your form, partnerships, Cups and personal highlights.
- **Keep your place.** The redesigned app works on a phone, tablet or desktop, with Day and Night, larger text, reduced motion and ten languages. Check a saved schedule offline and reconnect to make changes.
- **Keep your own server.** Self-hosting stays free. You can organise matches and record scores without a Cloud account, subscription or payment details.

**For hosts.** Protocol 1. The last packaged beta was [0.2.0-beta.6](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.2.0-beta.6). Back up the entire installation before upgrading. Use the same address, keys and database. Apply migrations through `0007_morning_changes.sql` and keep the five-minute Worker schedule. Node migrates on startup. Verify access, results, chat and photos before play. Roll back with the matching old application and snapshot. [Installation](docs/self-hosting.md) · [Cloudflare](docs/cloudflare.md) · [Upgrade and rollback](docs/upgrade.md)

## 0.3.0 · “Just one more set.”

[Try a season](https://padelriot.app/#demo) · [Read the upgrade guide](docs/upgrade.md) · [Upgrade an existing squad](docs/upgrade.md)

- **A new look, the same questionable smash.** The new mark, Night and Day colours and a clearer first match run through the website, organiser kit and squad screens.
- **Get four on court.** Share a personal invitation, see which replies are missing and find a time together. Dates such as “Friday 8 January 7.30pm” keep the right day. Two courts at the same time can have separate names.
- **A fair draw, even when plans change.** Everyone gets their own playing or resting update. Late line-up changes for afternoon and evening fixtures wait until 08:00 squad time. An organiser can fill an empty position after kick-off without rerolling the draw.
- **Settle the score.** Send stays in reach on a phone. A score that needs your approval goes to the top of Home. An organiser can settle a disputed friendly, with both proposals and the decision kept on the match.
- **Catch up once.** Open the latest confirmed result and jump to the others. Player stats keep unavailable matches and Wrapped separates personal records from squad totals.
- **Get back in.** A valid recovery link shows the squad and player before you confirm. A used link can’t show either name.

**For hosts.** Client protocol 1. Back up first. Apply migrations through `0007_morning_changes.sql` and use the updated Worker schedule. Node applies migrations on startup. The [upgrade notes](docs/upgrade.md) cover the Pages fallback, verification and rollback. No squad reset is needed.

## 0.2.0-beta.6 · “We definitely won that tie-break.”

[Search the scorebook](https://padelriot.app/#demo/matches/results) · [Follow the table](https://padelriot.app/#demo/stats) · [Try the scorecard](https://padelriot.app/#match-day)

- **Make the demo your size.** Pick 4–16 players for a new sample season. The mobile apps open the Pairs grid for that group and keep the same line-up through a Mini Cup or Full Cup.
- **Find a match.** Type a player, club, date or set score. Try `Maya 7–6`. Score order works both ways. Sort by the closest finish or the most games, or show corrections and imports. Your search stays on this device.
- **Follow a player.** Tap a face in Ranking history and wind back to the match that changed the table. See their highest position, matches on top and current run in that spot. Each squad match counts, including a rest. Players only get a rank once they have played.
- **[Run the last match three ways](https://padelriot.app/#cup).** See who could win the Cup from the bench. In your squad, try the next score without saving it, check set and game differences, then watch the awards and revisit earlier seasons.
- **[Check your predictions](https://padelriot.app/#demo/stats/picks).** Follow your current and best runs, see the score you called and jump to that match. Switch to bench picks for the nights you sat out.
- **Settle a rivalry.** Each pair gets a target from the results before that match. The recap shows whether they made it.
- **Send evidence.** Pick club colours or Night and add one of your catchphrases. Anonymous sharing removes the caption, names and avatars from the export. The court, booking link and group chat stay private.

[Upgrade your installation](docs/upgrade.md) for search across the full native results archive. Existing apps can still read their usual pages. This update keeps client protocol 1 and needs no extra configuration.

## 0.2.0-beta.5 · Which message was that thumbs-up for?

[Try the chat](https://padelriot.app/#demo/chat/next) · [Add a catchphrase](https://padelriot.app/#demo/settings) · [Update your squad](docs/upgrade.md)

- Reply to the exact message you mean or react to it with an emoji or a squad catchphrase. The match has its own reactions. Neither changes anyone’s availability.
- Tap the numbers on [a player’s profile](https://padelriot.app/#demo/player/p0) to find the matches behind them. See seven rates, the number of chances and the scores. Winning two tie-breaks in one match counts twice and opens one scorecard. Move the win-rate slider with a finger, mouse or arrow keys to see how a player was doing that day.
- Save up to eight personal catchphrases in **My account**. The group can use them in match chat. Each one gets two words and ten characters. Plenty for “Your ball”.
- Move club colours, greetings, artwork and sounds between the website, iPhone and Android with a squad pack. Preview it, try a change or undo the import before saving. Games, messages and sign-ins stay on the original installation.
- Replies link to the original message. If it disappears, its words disappear from the quote too. Blocks apply in both directions and an erased profile leaves no reactions.
- Self-hosted squads keep their address and data. Update the host to enable these features in the latest clients. The client protocol is unchanged.

## 0.2.0-beta.4 · Apparently it’s the partner

[Find your best pair](https://padelriot.app/#demo/stats/pairs) · [Follow a rivalry](https://padelriot.app/#demo/stats/teams) · [Pick a target](https://padelriot.app/#demo/achievements/p0) · [Update your squad](docs/upgrade.md)

- Open **Stats → Pairs**. Each square shows a win percentage and how many matches it’s based on. Tap two mates to see their record together. Filter by the opposing pair to settle exactly which four have the closest games.
- Follow two teams through matches, sets and games. Check form before the next fixture, compare months, see who turns a first set into a win and separate rotation turns from nights off.
- Explore 70 personal badges. Pin one to Home and open an earned badge to see the result that unlocked it. First visits are quiet. New awards appear on your own device.
- Share a card with names and avatars or switch them off. The optional preview includes scores under review and labels the card and CSV. Only confirmed results count towards records on Home, the Cup and badges.
- [Play Wrapped](https://padelriot.app/#demo/wrapped) for yourself or the squad. Flip between monthly and yearly stories, pause on a comeback or a Cup win, then share a favourite chapter with or without names and photos.
- Organisers can edit squad colours, greetings, starter portraits and short sound clips from compatible apps. Recordings stay private to the approved squad. Each player chooses whether to hear them.

**For hosts** · Client protocol 1. No database migration from beta 3. An optional player pin saves a badge key. Clients can ask for a compact season history and aggregate attendance without downloading old chats. Keep a [backup and the previous build](docs/archives.md). After updating, check one pair’s match count and try a pin from the demo.

## 0.2.0-beta.3 · Just a friendly, apparently

[Try the Cup](https://padelriot.app/#demo/cups) · [Explore the formats](https://padelriot.app/#cup) · [Update your squad](docs/upgrade.md)

- Try a Mini Cup or a Full Cup with your own squad before starting a season. Step through example results, see how the table moves and skip to the title decider. The preview works with open spots and never touches your real record.
- A shield marks your squad admin. The Cup explains who can start a season and how many players you still need. Organisers can invite them straight from there.
- Open a player’s stats from the Cup, team pairings and match details. Come back to the same example match or unfinished season setup.

**For hosts** · Client protocol 1. No database migration since 0.2.0-beta.2. The insights response adds an optional `championIds` list so older clients still work. Keep a [backup and the previous build](docs/archives.md). After upgrading, try the Cup preview as a squad member.

## 0.2.0-beta.2 · Who’s bringing the balls?

[Try the availability poll](https://padelriot.app/#find-time) · [Preview a WhatsApp card](https://padelriot.app/#match-day) · [Update your squad](docs/upgrade.md)

- Open **Chat** from a booking, even before the first reply. When chat is off, the match shows who can enable it. Only the organiser can switch it on for the squad. Existing preferences are preserved.
- The account and player lists have more room around icons, clear keyboard focus and aligned highlights. Wrapped and Achievements have new artwork with motion that respects your settings.
- The website lets you vote on a weekend, inspect a real scorecard with or without names and try the steps from booking to rematch. The examples contain fictional players and stay on your device.
- Open apps check the host’s release on normal squad updates. Tap the reload prompt when you’re ready. The app waits while you’re editing.

**For hosts** · Client protocol 1. No new migration since 0.2.0-beta.1. Keep your [backup and previous build](docs/archives.md) and check that migrations through `0005_indexed_limits.sql` are applied. Test chat with an empty line-up after upgrading. Older clients can still use the squad settings on the web.

## 0.2.0-beta.1 · Game night

[Update an existing host](docs/upgrade.md) · [Keep a backup](docs/archives.md) · [See the Spanish preview](https://padelriot.app/es/)

**Host instructions** — Client protocol 1. Keep a full backup, the previous build and configuration. Apply migrations through `0005_indexed_limits.sql` before switching the Worker. The new index covers expired rate limits. Node and the Pages installer run their own migrations. See the [restore and rollback steps](docs/archives.md#roll-back-safely).

- Set an avatar as you join. Organisers can choose a starter photo until you take over. Switch light and dark themes during setup, see how long each story lasts and keep Next in the same place.
- Open **Matches → Find a game** to poll a date range before booking. Vote for mornings, afternoons or evenings, see who’s free together and turn a slot into a booking with fresh replies. [Try the poll](https://padelriot.app/#demo/find) and let the demo squad answer.
- Plan a rematch, ask about a proposed start, chat before the four are confirmed and volunteer as a reserve. Add a second court to an eligible friendly when eight or more want to play.
- Choose a social draw or a closer game, see the reason for each draw and replay the signed result. Form distinguishes a small sample from an established run.
- See how your prediction did and how your result moved the table. Share a card with names and avatars or hide the players before sharing. The shared picture leaves out private access links.
- Paste the whole Playtomic share, import a calendar event or read the time from a screenshot on your device. Check the details before saving. The players named on a provisional booking can still change.
- Keep an unfinished score through a connection problem, avoid duplicate bookings and keep read receipts moving forward. A third set counts as a decider only when it starts level.
- Use [player safety controls](CODE_OF_CONDUCT.md), save a recovery link and check the installed host version from Admin. Existing squads keep their feature choices.
- The public demo loads on demand. The downloadable practice copy works offline, including all ten languages.

### Also in this release

- [Start a free Cloud squad](https://cloud.padelriot.app/#create) directly from the website. Already invited? [Join or sign in](https://cloud.padelriot.app/#app). Open **My account → Cloud support** for private help.
- [Compare Cloud and self-hosting](https://padelriot.app/#hosting), see match features during setup and practise organising before inviting anyone.
- Copy a private invite link or ready-to-send message. Use your device’s share menu where available or open an email draft. New players can copy their approval code to send privately.
- Keep the free open-source edition on your own server or [try the hosted beta](https://cloud.padelriot.app/). The two installations have separate squads and sign-ins.
- Use a compatible mobile client with your own HTTPS server. The same organiser approvals, single-use links, locked draws and score reviews apply across devices.
- [Share usage counts](docs/usage-counts.md) if your group wants to help us improve Padel Riot. The organiser can opt in at setup or in Admin. The default is off.

- [Make the clubhouse yours](docs/squad-style.md) with a badge, colours, starter photos, greetings, quick reactions and opt-in sound clips. Save a private squad pack and preview it on another host. **Existing Worker hosts must apply migration `0004_squad_style.sql` before deploying.**

- Choose English, Spanish, Italian, French, Portuguese, Dutch, German, Swedish, Danish or Finnish on the website and in the app. Use the globe to switch without losing the score you’re entering. [Try the Spanish demo](https://padelriot.app/?lang=es#demo). Booking shares recognise more date and court formats.
- Set a squad time zone or play away with a different clock on a single booking. Calendar imports, shared start times, score reviews and history exports all keep the court time. [Set the clock](docs/organiser.md#set-the-clock).
- After a host update, open devices can reload from Home when the new interface is available. The prompt leaves score entry and team draws alone.
- The team draw rolls through the player portraits and lands on the recorded pair. The moving strip pauses when you scroll on a phone.
- [Meet other organisers](https://github.com/itsmemeworks/padel-riot/discussions/5) and get help with the first match.

## 0.1.0-beta.3 · Open-source beta

- [Play the website](https://padelriot.app/) with the Thursday Club. Pair up two players or put them on opposite sides of the net to see their record and their version of events.
- [First time contributing?](CONTRIBUTING.md#your-first-contribution) Try a browser edit, report a confusing step or run the app on your computer.
- Setup codes now wrap on narrow screens and support manual copying if clipboard access is blocked. Exit the organiser rehearsal to return to the same masked code in that tab.
- Set up your own squad from [the public template](docs/cloudflare.md#public-template). The organiser saves one code, chooses a new database and runs the wizard on their own address.
- The self-hosting page generates a code in the browser and offers the desktop installer for organisers who prefer to skip the Git connection. Try the setup in the demo before connecting anything.
- The code is open under [AGPL-3.0-only](LICENSE). Squad data stays with the host. Use [private reporting](SECURITY.md) for security issues.

## 0.1.0-beta.2 · Private organiser pilot

- Host a squad on Cloudflare with the offline browser installer, or use the Mac and Windows launchers for automatic database creation. The native Cloudflare template is prepared for a future public release.
- Open **START HERE.html** in the organiser kit to practise offline or set up your own squad. The kit includes the source for this release.
- Set the name, size, venue and house rules with a live squad pass. Save your recovery link, invite your regulars and add the first booking. Try it in **Demo → Squad → Organiser panel**.
- One database accepts one first organiser. Repeat attempts and concurrent claims cannot reopen setup. Notification keys survive redeployment.
- Open private links in a tab that already has the app open. The second navigation event no longer dismisses the join screen after the secret is removed.
- The browser installer, Worker, Pages, Node server and offline demo have separate checks. [Read the Cloudflare setup guide](docs/cloudflare.md).

## 0.1.0-beta.1 · Private release candidate

> “We’re about even, aren’t we?”
>
> Maya leads Jay 11–9. He’s asked if we can start the table from last Thursday.

Padel Riot gives a regular group of 4–16 friends a league of its own. It runs on your server. You can try everything with the fictional Thursday Club first.

### On court

- Paste a Playtomic share or import a calendar booking. Players still choose whether they can make it.
- Rotate the four or run a shared draw. Pick teams manually or at random. Replay the result and check the signed record. A withdrawal promotes the next reserve.
- Let the bench predict the score. Post a result, approve it or challenge it. An unchallenged score counts after 12 hours.
- Explore form, streaks, partnerships, head-to-head records, badges, Mini and Full Cups, and monthly or yearly Wrapped.
- Revisit any season by player or year. Try ten years in the demo before handing anyone the all-time table.

### For the organiser

- Run the app on [Node and SQLite](docs/self-hosting.md) or [Workers and D1](docs/worker.md). The organiser approves new members, controls imports and can hand over the squad.
- Use **Squad → Organiser panel → Squad storage** to check matches, photos, chats and draw records. A host can optionally set a per-squad storage budget.
- Build a [single-file demo](docs/demo.md) that works offline with fictional players. Its sample records stay in the browser.

### Upgrading a preview

Read the [upgrade and rollback steps](docs/archives.md#upgrade-an-existing-host) before starting. This version separates the old squad document into a small header, matches, chats, photos and signed draws. A first authenticated visit upgrades that squad. Keep a matching pre-upgrade snapshot and server build for rollback. Reload older browser tabs.

### Scope and support

Use Node 24 for the self-hosted beta. CI also tests the Node 22.19 baseline. Run one court per booking in Europe/London time. Playtomic imports are a point-in-time copy. Device alerts require HTTPS and host configuration. A new live session downloads result summaries in pages before displaying all-time stats. The per-match chat retains 60 messages. See [security and reporting](SECURITY.md) and the [pilot checklist](docs/beta.md).
