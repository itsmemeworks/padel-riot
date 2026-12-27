# Run a private Padel Riot host

For 0.4.0, use the [release downloads and SHA-256 checksums](https://github.com/itsmemeworks/padel-riot/releases/tag/v0.4.0). Download both the ZIP you need and its matching `.sha256` file. In that folder run `shasum -a 256 -c Padel-Riot-source.zip.sha256` for the source or `shasum -a 256 -c Padel-Riot-organiser.zip.sha256` for the kit. Check for `OK` before unzipping. Open **START HERE.html** in the organiser kit. For a new Cloudflare install, follow the [one-click guide](cloudflare.md). If you already have a squad, use the [upgrade steps](upgrade.md) to retain it.

**Prefer to be walked through it?** [Run it yourself](https://padelriot.app/#install) takes you through these steps one at a time and fills your address in for you.

For a guided install without running a server, use [Cloudflare setup](cloudflare.md). The instructions here cover a Node.js process with a persistent SQLite directory. Use one dedicated hostname and serve the app at its root. You can run separate squads on that host.

**Choose Node.js 24.** This version includes [the SQLite and snapshot APIs](https://nodejs.org/api/sqlite.html) that the host uses. The supported lower branch starts at Node.js 22.19. Node 23 is outside the supported range.

## 1. Check your installation

Use a private checkout on a machine you control. From the project root, as the service user, run the following.

```sh
node -v
npm ci
npm run check
npm run test:host
```

If you run a modified version, configure the [source code link](demo.md#offer-the-corresponding-source) before building.

The check builds `dist/` and `build/`. The host test creates a disposable database, verifies the first link is single-use, creates a second squad, restarts and checks a restored snapshot. A SQLite experimental warning on some Node releases is expected.

## 2. Pick an address

For a trial on this machine, keep the defaults. For a shared installation, choose your HTTPS address **before** creating the setup link. Supply the same environment to setup, the server and the backup scripts. The Node host reads environment variables directly. It does not load a dotenv file.

```sh
export RIOT_ORIGIN=https://padel.example.org
export RIOT_DATA="$HOME/.local/share/padel-riot"
export RIOT_PUSH_CONTACT=mailto:organiser@example.org
export HOST=127.0.0.1
export PORT=5198
```

Replace the examples with your own values. Run from the project root so the process can read `dist/` and `migrations/`.

| Variable               | Default                                      | Purpose                                                                                                                               |
| ---------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                 | `5198`                                       | Internal Node listener                                                                                                                |
| `HOST`                 | `127.0.0.1`                                  | Bind address. Keep it on loopback behind a local reverse proxy.                                                                       |
| `RIOT_ORIGIN`          | `http://127.0.0.1:5198` with the chosen port | Exact browser origin including any non-standard public port. No path, query or fragment. HTTPS is required away from loopback.        |
| `RIOT_TRUSTED_PROXIES` | Empty                                        | Optional comma-separated list of the exact IPv4 or IPv6 addresses of your reverse proxies.                                            |
| `RIOT_DATA`            | `./data`                                     | Private, persistent directory for `riot.sqlite`, SQLite sidecars and `host.json`. Put this outside the checkout for a shared install. |
| `RIOT_PUSH_CONTACT`    | The HTTPS origin when configured             | A `mailto:` address or HTTPS URL used when generating the push configuration. No push keys are created on plain loopback by default.  |

The optional `RIOT_ARCHIVE_MB` setting gives each squad its own [storage allowance](archives.md#set-an-optional-budget). Leave it unset to use the host’s available capacity.

### Reverse proxy checklist

- Terminate HTTPS at the proxy and forward all paths to the local listener. Preserve the browser’s original **Host** and **Origin**. Do not serve the source checkout or data directory.
- A player can reopen the last squad offline after visiting it online. The browser keeps the public app files and a read-only list of up to four upcoming bookings, including the court, time and selected players’ names. Sign out on the device to clear its list. A device that is signed out remotely clears the list when it next connects. On shared devices, sign out before handing the device over. Private browsing, storage limits or a separate access gateway can prevent offline use.
- Use a dedicated origin to isolate cookies and the root-scoped service worker. Keep `/api/riot` responses out of caches and allow read requests lasting at least 15 seconds.
- Use any additional private access gate consistently for all players. The standalone landing page and sample demo are visible to anyone who can reach the host. Real setup, membership and device linking still require the relevant credentials.
- By default the server counts requests by connection address and ignores forwarded addresses. The limits are 30 entry operations and 350 other writes per address per minute. Behind one reverse proxy, all players would share those limits.
- If your reverse proxy runs on the same machine and connects to Node over IPv4 loopback, set `RIOT_TRUSTED_PROXIES=127.0.0.1`. Add `,::1` only if it also uses IPv6 loopback. Keep the listener private and trust only hosts you control. Leave the setting empty if other users on that machine can reach Node directly.
- Configure the outermost proxy to overwrite `X-Forwarded-For` with the connection address it sees. Each subsequent trusted proxy should append its immediate peer. Node [reads the list from the right](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For#selecting_an_ip_address) and stops at the first untrusted address. Missing or invalid hops fall back to the connection address. Names, wildcards and address ranges in the setting prevent startup.
- Run one instance with local, durable disk. If using a process manager, set its working directory, environment and unprivileged service user explicitly.

## 3. Create the first squad

```sh
umask 077
npm run setup
npm start
```

Setup prints a private URL once. Open that exact URL when the server is ready. The host stores a digest of the one-use key and, on HTTPS, a new Web Push key pair. Keep `host.json` private. Exclude setup output from deployment logs and screen recordings.

Visit `/health` to check readiness. The expected response is `ok`. Open the ordinary site in a separate browser profile. It should offer the demo and invite entry without granting access to your squad. Use the [organiser guide](organiser.md) to approve a member, check live replies in two browsers and test a device link.

### A second organiser

```sh
npm run setup -- --new-link
```

Use the original environment. This replaces any unused setup URL and authorises **one new squad**. Existing squads and push keys remain. To get back into an existing squad use a linked device or its private recovery link.

Follow the [archive upgrade and rollback guide](archives.md#upgrade-an-existing-host) before updating. Keep the old build and a tested snapshot together. SQLite applies numbered migrations at startup. Reuse the original environment and skip setup.

## Get an existing profile back

If a player has lost their last signed-in device and their recovery link, the organiser can open **Admin → Manage members**, choose the player and select **Reconnect**. Confirm their identity separately, then copy the new link into a private chat with them. The link works once within 24 hours. Issuing another one replaces it. Use **Cancel link** to withdraw it before use.

Opening the page is safe. Confirming recovery signs out the old devices, keeps the same player, history and stats, and prints a replacement personal link for the player to save. The squad sees a note when they return.

### Lost organiser access

If every organiser device and the original private link have gone, the person who controls the database can issue a temporary link from a trusted computer. There is no public reset endpoint. Use the same checkout, database and site origin. Run the command in the original Node environment with its existing `RIOT_DATA` directory.

```sh
npm run reconnect:organiser -- --origin https://squad.example.org
```

For a Cloudflare installation, sign in with Wrangler, check that the D1 binding in your configuration points to the intended database, then supply that configuration. For local testing use `--local` in place of `--remote`.

```sh
npm run reconnect:organiser -- --origin https://squad.example.org --d1 DB --config wrangler.private.jsonc --remote
```

If the host has several squads, add `--squad` followed by the ID after `#s/` in the squad address. The command prints the filename of a new private text file under `data/`. You can choose an unused path with `--output`. Keep the file out of shared folders. Give the link only to the verified organiser. It expires in 24 hours, works once, and replaces any unused temporary link. The regular recovery link and devices keep working until someone confirms recovery.

On confirmation, the usual organiser recovery rules apply. The previous sessions, recovery link, device link, squad invitation, pending requests and handover are cleared. Save the new recovery link privately and delete the temporary file.

## Backup and restore

```sh
npm run backup
```

This writes and checks a timestamped SQLite snapshot under `./backups/`. To pick a private destination, pass a new filename with `npm run backup -- /path/to/new.sqlite`. Keep a separate protected copy of the matching `host.json`. Store the two together in your backup system with access restricted to operators. Backups contain player data, session digests, push subscriptions and signing keys.

Restore to an empty directory on a trusted machine. Keep the old data directory untouched. Stop the service before switching it to a restored copy.

```sh
export RIOT_DATA="$HOME/.local/share/padel-riot-restored"
npm run restore -- /path/to/snapshot.sqlite
install -m 600 /path/to/matching/host.json "$RIOT_DATA/host.json"
npm start
```

Restore checks the snapshot and refuses to overwrite a database or its sidecars. Verify known results and test an invitation in an isolated restore before relying on a backup. A rollback can restore old links and sessions, including ones revoked after the snapshot. Revoke stale access, rotate recovery and outstanding invitation links, and account for any deletion requests before reopening the service.

## Quick diagnosis

| Symptom                                    | Check                                                                                                                                                                                                             |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web page returns 421 or a save returns 403 | Match the full origin, preserve Host and Origin, and use the exact hostname in the printed link. `localhost` and `127.0.0.1` differ.                                                                              |
| Setup says the host is already configured  | Check `RIOT_DATA` and use the existing recovery or device link. Use `--new-link` only to provision a fresh squad.                                                                                                 |
| Another screen has stopped updating        | Bring the app to the foreground, check its connection banner and verify the proxy allows long requests. A normal idle poll lasts roughly ten seconds.                                                             |
| No background alerts                       | Check the HTTPS keys, device permission and installation guidance in **My account → Alerts**. Use **Send test alert**. Live updates while open work independently.                                                |
| A large upload fails                       | Start with the exact template, 100 rows or fewer and a file of 180 KB or less. A single request is capped at 225,000 bytes. Check the host’s [archive budget](archives.md#set-an-optional-budget) and disk space. |

See [security and reporting](../SECURITY.md) for the trust boundary and [Worker setup](worker.md) for the alternative runtime.
