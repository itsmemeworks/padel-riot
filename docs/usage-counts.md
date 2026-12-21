# Optional usage counts

How many people have actually got four players together and finished a match? An organiser can help answer that question without sending us the league table.

**Self-hosting is free. Reporting is off by default.** Leaving it off changes nothing about your squad, the demo, the installer or your access to updates. You can ask your group before you decide.

## Your controls

- During real setup, leave **Share usage counts** off or turn it on when you review the squad rules.
- To change your mind, open **Squad → Admin → Share usage counts**. Only the current organiser can change this. Compatible mobile clients also offer the control under **My account**.
- To switch reporting off for a whole server, set the environment variable `RIOT_USAGE=off`. On Cloudflare, set `RIOT_USAGE` to `off` in the Worker variables and redeploy. On Node, restart the server with that variable. If you already share and want the receiver to delete a previous report immediately, turn the squad switch off while the server is online **before** disabling the sender. The host setting pauses the sender and hides the switch. Re-enabling the sender restores the squad’s previous choice.

## When the switch is on

Your **server** sends a snapshot to [Padel Riot Cloud](https://padel-riot-cloud.pete-cheyne.workers.dev/about.html). It goes to the fixed `/api/counts` endpoint. Players’ browsers do not contact a tracking service. The report contains only the following fields.

| Field                                    | What it tells us                                                                                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Random reporting credential and revision | Which previous snapshot to replace and whether an update arrived late. The receiver stores an identifier derived from the credential.                                      |
| Current counts                           | Active roster places, chosen capacity, linked devices, alert registrations, bookings and confirmed results. A pending invite adds no player.                               |
| Settings                                 | Whether chat and photos are enabled, the first reporting platform and a language code.                                                                                     |
| Activity                                 | Totals by feature and platform, plus up to 90 recent UTC days. For example, how often a team draw was made, how many scores were entered or how many chat posts were made. |

The receiver sees the sending server’s network address. A small squad can be distinctive even in aggregate. We leave out squad and player names, individual IDs, match times, venues, scores, chat content, invite and device links, media, subscriptions and push tokens. We do not track individual players across servers. One person playing in two squads contributes two roster places.

Opting in later starts the activity counters from that point. The first snapshot includes current roster, device and match totals. A new snapshot replaces the last one. Roster approvals and score changes can trigger an immediate update. Other changes are grouped into the next report on a write after an hour. A reporting outage does not block a match.

## Stopping and expiry

Switching off clears the local counters and the reporting credential. The server requests deletion of the remote snapshot. A content-free revocation marker prevents late reports reappearing. If the receiver cannot be reached, the old report drops out of current figures after 30 UTC days. Reports and revocation markers expire after 90 days, with daily cleanup. A new opt-in starts with a different credential.

## For contributors

See [the allowlist and sender](../server/usage.ts), [the organiser permission checks](../server/api.ts) and [the tests](../test/usage.test.ts). Run `node --import tsx --test test/usage.test.ts`. The tests use a local in-memory database and a replacement sender. No report leaves the test runner.

[Back to the organiser guide](organiser.md) · [Security and privacy](../SECURITY.md)
