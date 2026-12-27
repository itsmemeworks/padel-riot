# Update an existing squad

If you use Padel Riot Cloud, the service handles upgrades. When a new version is ready, finish your score and tap the reload banner. If a friend hosts your squad, send them this page.

## Which version do we have?

In a self-hosted squad, open **Squad → Organiser panel → Server updates**. The server and open browser can be on different versions. On an older host without that panel, check the version in the installed `package.json` or your last deployment.

**Check for updates** asks your server to read the [public releases](https://github.com/itsmemeworks/padel-riot/releases). GitHub sees the host’s request. No player, squad, device or private link is included. It runs when you tap, and installs nothing. Beta installations can see beta releases. Stable installations ignore previews. If the check is unavailable, open the release list yourself.

**0.4.1** uses client protocol **1**. Update the host before asking players to use newer features. If a later update changes the protocol, check the release notes for compatible clients first. Keep the current build and database together until you have verified the new pair.

## Before anyone updates

1. Have the organiser export the results CSV. Note the oldest score, the latest standings and the next fixture. Finish any edits and arrange a quiet window with the squad.
2. Keep a protected copy of the current deployment, settings and secrets. Pause writes and take a **full backup**. Include the original `host.json` for Node. For D1, record the database ID, provider recovery point and Worker or Pages deployment. [Test a restore](archives.md#upgrade-an-existing-host) in isolation. A CSV alone leaves behind accounts, chat, photos and receipts.
3. Get the matching source or organiser kit from the [release](https://github.com/itsmemeworks/padel-riot/releases). Check its companion checksum in the download folder, for example `shasum -a 256 -c Padel-Riot-source.zip.sha256`. Confirm the file name matches. Keep the original address, signing keys and data. Skip the new squad wizard.

## Choose the route you originally used

| Installation                | How to update                                                                                                                                                                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare deploy button    | In the existing project, update the connected copy of the repository to the reviewed release. Confirm the build is still bound to the same `DB` and uses the existing secret. Its deploy command applies numbered migrations before publishing. |
| Browser installer and Pages | Use the new trusted installer to create a ZIP for the same project. Upload it to the existing production Pages project with the original database binding and secrets. The Pages runtime checks the migration history and applies new entries.  |
| Desktop installer           | Save the deployment records, update the source in the same folder, then run `npm ci` and `npm run cloudflare -- --update`. Check the displayed project before confirming.                                                                       |
| Custom Worker               | Follow the [private Worker steps](worker.md) with your original private configuration. Apply the numbered migrations to the existing binding before deploying the new build.                                                                    |
| Node and SQLite             | Follow the [host guide](self-hosting.md). Run `npm ci` and `npm run check` in a fresh checkout. Stop the old service and run `npm start` with the original environment and data directory. Startup applies the migrations.                      |

### Upgrading to 0.4.1

If you run 0.4.0 on Cloudflare, [open the release directly](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.4.1). The old **Check for updates** button may report that it cannot reach GitHub. Back up first and deploy to your existing project and address. Keep your D1 binding, secrets and setup unchanged. There is no new migration from 0.4.0. For rollback, redeploy [0.4.0](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.4.0) with the same storage.

Coming from [0.2.0-beta.6](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.2.0-beta.6) or an earlier beta? Follow the storage steps below before opening the new version. If you already run 0.3.0 from source and have migration 0007, no additional schema change is needed. Use your current installation address and reload once the update banner appears. You can keep your existing player and device links.

In the new app, start on **Home**, use **Matches** for your fixtures and **Squad** to invite friends or run your club. Use **My account** to link another device. Self-hosting stays free, including saving results.

Keep your existing D1 binding, database and secrets. The new `riot_wakes` table and index hold a squad ID and the next due time for overnight line-up alerts. They do not replace any match data. Workers need the schedule in `wrangler.jsonc` as well as the migration. If you maintain a separate Worker configuration, copy the `triggers` entry into it and keep any other schedules you rely on. The Node host checks each minute. A Pages-only installation catches up on the first visit after 08:00, so use the Worker or Node host for unattended delivery.

For this release, apply migrations through `0007_morning_changes.sql` before starting the updated Worker. Local SQLite installs apply the same change on startup. Active polls move from the squad header to `riot_availability` on the next member visit or write. The move and the squad revision commit together. Existing votes, including those in squads with more than eight open polls, are preserved. Back up the database before upgrading and use the matching snapshot if you roll back. Older builds cannot read the new poll table.

Each squad can have eight open polls across both proposed times and date ranges. Voting and closing remain available at the limit. The public demo reuses up to eight synthetic samples per minute per process and allows 60 requests per minute per client address. If everyone shares a reverse proxy, follow the trusted proxy setup before relying on per-visitor limits.

## Check before playing

- Open an authorised device, reload the browser if prompted and check the server version. If setup appears, stop and check the binding or data directory.
- Compare the CSV, earliest result, standings, signed draw, unread chat, next fixture and roster. Test an invitation and a reply on a second device in your isolated rehearsal.
- When everything checks out, take another backup. Keep a copy off the host with restricted access.

If any check fails, keep writes paused and save a copy of the problem database. [Restore the matching previous build and snapshot together](archives.md#roll-back-safely). Reconcile access changes and deletion requests before reopening. If you need help, share the version, hosting route and error with [the community](https://github.com/itsmemeworks/padel-riot/discussions). Keep private links, codes, snapshots and screenshots containing player data out of public posts.
