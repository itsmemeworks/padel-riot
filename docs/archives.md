# Keep the whole season

Open **Matches → Results**. Pick any year and player, sort oldest first or jump to a range. Open a fixture, then **Back** to return to that page. **Stats → All time** also offers earlier years. The leaderboard, partnerships, head-to-head records and Wrapped use the same confirmed results. Results under review stay out until agreed or automatically accepted.

After a CSV import you’ll see just the matches you added, even if they’re several years apart. Use **Show all results** to return to the full archive. Duplicate bookings stop the whole batch so you can correct the file and try again.

In the fictional demo, go to **Squad → Organiser panel → Try a decade**. That adds 944 earlier fixtures to the original 96 while keeping the matches you’ve already tried. Pick a year you were good. If anyone asks, it’s a perfectly reasonable sample size.

## What takes up space?

On your own server, **Squad → Organiser panel → Squad storage** shows the organiser the saved bytes for matches, chat, photos, signed draw records and [squad style](squad-style.md). The database also has accounts, indexes, spare pages and its own overhead. The totals describe one squad’s content. Check database usage and free disk space with the host too.

- There is no expiry date for results. A player leaving keeps their historical record. Cancelling a match leaves it out of the stats.
- The existing chat policy keeps the most recent 60 messages per match. The archive upgrade preserves all retained messages and read markers. Alerts keep the latest 90 entries.
- Increasing the host allocation preserves everything. A player can remove a photo. Switching off chat or photos removes the corresponding content for **everyone** after confirmation. These actions leave scores and signed draws alone.
- A style pack counts once per squad. Its badge, unused starter photos and voices live separately from results. Once a starter photo is assigned, its bytes move to the player photos total. Resetting the style leaves assigned photos alone.
- Exporting a CSV or taking a snapshot does **not** free space. A CSV contains confirmed results. Only a complete backup includes device access, draw signatures and conversations.

## Set an optional budget

By default the app sets no total squad size limit. Hosts can set `RIOT_ARCHIVE_MB` to a whole number of decimal MB per squad. For example, set `RIOT_ARCHIVE_MB=100` in the Node service environment or `"vars": { "RIOT_ARCHIVE_MB": "100" }` in the private Worker configuration. Restart or redeploy after changing it.

The organiser sees the allocation, with a warning at 80%. An upload of a photo or style pack, a chat post or a history import that would grow the archive past 90% is declined before saving. Shrinking content is allowed. Bookings, results, reviews, withdrawals and account recovery can still use the remaining room. A physical database limit can still stop any write. Leave capacity for other squads, indexes and migration, and monitor the real storage separately. Check your plan’s [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) if you use a Worker.

## Check the scale yourself

From a clean checkout with dependencies installed, run `npm run test:years`. It uses temporary SQLite files and a local D1 emulator with remote bindings disabled. It never needs a real squad or Cloudflare account.

The test builds 2,080 fixtures for 16 players at four games a week, with 124,800 retained messages, 4,160 signed draw records, 33,280 predictions and 16 synthetic photo payloads. It compares result counts, winning pairs, predicted scores, bench appearances, year filters, CSV and the oldest chat. It books and approves another match, then checks a restored SQLite snapshot and a cold copy of the local D1 emulator. It also races two readers upgrading an old squad with eight bytes left.

A representative SQLite snapshot was about **45 MB**. It used short example messages and repeated photo placeholders. Longer text, player uploads and the number of replacements change the result. A cold emulator copy checks the adapter. Test a real provider restore separately before relying on it.

## Upgrade an existing host

1. Hold new writes. Keep the previous build, matching configuration, signing secrets and a full database backup. Test the copy in isolation. Leave enough free storage for the old records and new tables during the upgrade.
2. **Node and SQLite** — run `npm run backup` against the old data directory and protect the matching `host.json`. Prepare the new checkout with `npm ci` and `npm run check`. Start it with the same origin and data directory. Numbered SQL migrations run at startup. Skip setup.
3. **Workers and D1** — save a recoverable provider backup and the previous Worker version. Apply the [numbered migrations](worker.md) to the intended database before deploying the matching Worker. Keep the original bindings and secrets.
4. Open one existing squad with an authorised device. Its first authenticated read or change moves the old single document into separate tables in one transaction. Other squads upgrade on first use. Reopen old browser tabs if prompted. Keep only the new server running.
5. Compare the previous CSV, oldest match and current standings. Check a signed draw, profile and chat. Confirm a second browser receives a new reply. Use a disposable squad for trial edits. Verify another snapshot before ending maintenance.

### Roll back safely

Stop writes. Preserve a private copy of the newer database for reconciliation. Restore the **pre-upgrade** snapshot and matching old build and configuration together in a separate location. Old code cannot read an upgraded squad. Rolling back the application alone can strand it.

For SQLite, use the [empty-directory restore](self-hosting.md#backup-and-restore). For D1, rehearse your provider’s recovery procedure on an isolated database. Check access and known scores before switching traffic. Changes since the snapshot need reconciliation, including revoked sessions, removed profiles, new scores and links. Rotate stale access before letting the group back in.

## Repair a missing match or draw on an isolated copy

Use this narrow recovery step only when a complete, trusted SQLite snapshot still has the same squad revision and archive header as the newer snapshot. This can happen after losing rows for one squad while another squad has kept playing. For ordinary upgrades or a changed revision, use the full restore above.

With the service stopped and two private, consistent snapshots, work in an isolated folder. Supply the internal squad UUID and a new destination filename.

```sh
node --import tsx scripts/riot-restore.ts healthy.sqlite newer.sqlite SQUAD_UUID checked-copy.sqlite
```

The tool verifies the healthy archive’s byte totals, fixture references and draw signatures. It refuses to overwrite any existing file, merge changed rows or repair a deleted squad. Only missing rows are added to a new copy of the newer database. It runs an integrity check and never deploys the copy. Treat any refusal as a signal to investigate with the full backups.

Before using the copy, verify a known signed draw, the results CSV, revocations and deletion requests for the recovered squad. Confirm an unaffected squad’s newest change is still there. The tool runs offline on SQLite. For D1, use the provider’s isolated recovery tools and a reviewed restore plan.
