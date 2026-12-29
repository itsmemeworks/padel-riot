# Security and privacy

## Report a problem

Use [GitHub’s private report form](https://github.com/itsmemeworks/padel-riot/security/advisories/new). If the form is unavailable, ask the project maintainers to enable private vulnerability reports without including any details of the issue. Keep suspected vulnerabilities out of public issues, discussions and pull requests.

If you are using a self-hosted installation, contact that operator too. Include the affected version, runtime, browser, steps with fictional data and what you expected. Keep live squad names, session cookies, invite and recovery links, access codes, push endpoints and database files out of reports.

Keep testing on a disposable local squad. Do not test another group’s data or its production host.

## Supported versions

Fixes target the latest code on `main`. Apply updates after a [verified backup](docs/archives.md#upgrade-an-existing-host). There are no maintained older release branches.

## What the app checks

- The portable server requires a single-use setup key for each new squad. The development host allows local test creation. A platform host can authorise organisers through its own access policy.
- New Cloudflare installations accept a single claim per database. A unique index rejects concurrent attempts. The setup secret can be replaced before the first claim. Changing it later never reopens the installer. Browser-generated ZIPs and the desktop launcher supply a digest. The native template uses a Cloudflare secret. Keep setup credentials, installer records and backup files private.
- Direct-upload ZIPs are personalised in the browser. The installer makes no network requests for packaging. Only load it from a trusted source. Production and preview must never share a database. Use the production origin for every player.
- Every live squad has a separate browser credential in an HTTP-only cookie. HTTPS uses the `__Host-` prefix and the Secure flag. Opening a squad renews that device’s 180-day session at most once every 24 hours. The server also rejects inactive sessions after 180 days, including in the mobile apps. Device sign-out revokes the associated session immediately.
- Invitations allow a join request. A valid link, including a forwarded one, previews the squad name, organiser nickname, player count, chosen court colour, next available player colour if there is space, next match weekday and current player photos when enabled. Unclaimed photos, other player names, booking details and messages stay private. Membership starts with organiser approval. If unsure, verify the optional four digits through a separate trusted channel before approving.
- A device link signs into an existing profile. A personal recovery link restores its player’s profile. Only an organiser’s own recovery link restores organiser access. Any holder of a valid recovery link can preview the player and squad names. Confirming recovery rotates that link and signs out other devices. Keep these links private.
- For offline use, the browser may keep the last open squad name and ID, the last update time and up to four upcoming or ongoing fixtures. This can include dates, times, venues, courts, players and pairings. It does not cache private chat, invite links or player photos in this schedule. Use a trusted device and sign out before handing it to anyone else.
- Requests are scoped to a squad and player on the server. The API checks origin, content type, a custom header and a strict schema on mutations. The server removes other players’ unsealed predictions, device details and private alerts from normal responses.
- A reconnect link works once within 24 hours. Only an organiser can issue one for an active member. The self-hosted organiser fallback requires database access. Confirming either link replaces the previous sessions and recovery key. Treat the temporary file as a credential and remove it after use.
- A revision check prevents two writers from silently replacing one another’s draws or approvals. The host signs the live draw receipts for a match with a per-squad key. The signatures link the recorded history and allow comparison with a previously saved record. The host holds the signing key. A receipt cannot establish independent randomness or protect against a compromised host. Fictional demo draws are unsigned.

## Data handled by the host

The host can read the data it stores. This includes names, optional photos, booking information and links, results, messages, reactions, read markers, predictions, notifications and device records. The latest 60 chat messages per match are retained. Disabling photos or chat clears that content from live squad state. Member retirement keeps the historical scores. Squad deletion removes the squad’s match, photo, chat, style, audio and signed draw rows and leaves a deletion marker in its header. Backups follow the operator’s separate retention policy.

An organiser may enable a [squad style](docs/squad-style.md) with a name, badge, text, starter photos and optional voice clips. Unassigned photos are restricted to the organiser. A matching approved player takes control of the photo on assignment. Approved members can access recordings even when they leave playback disabled. Confirm permission to share media first. Any exported pack is a private, unencrypted file that can contain recordings and unused portraits. Keep it out of source code, public uploads, issues and screenshots.

The browser stores the local demo and display preferences. Avoid pasting real exports into a shared browser. Live API responses use `no-store`. The alert service worker does not cache squad data. Opted-in push subscriptions use the browser’s push service and alerts may appear on the lock screen. Notifications are best effort. Opening the squad fetches current state.

## Optional reporting

Self-hosted installations send no usage counts by default. An organiser can opt in to server-to-server counts. This includes current roster and match totals, daily feature counters, alert coverage, language and platform. The collector receives a random reporting credential and sees the server’s network address. See [the payload, retention and host controls](docs/usage-counts.md). Treat a backup containing that credential as private.

Compatible native apps use separate credentials per HTTPS origin and store them on the device. They send the selected squad's credential for a match operation. Sign out or revoke a missing device from a trusted one. A self-hosted server cannot enable mobile purchases.

## Operator checklist

- Use a dedicated HTTPS origin, one deployment per environment and a private durable data directory. Keep secrets and snapshots outside the web root and source checkout.
- Keep request bodies, cookies, setup output, subscription details and link fragments out of application logs and error reports. Review reverse proxy and hosting logs separately.
- Keep backup access restricted, plan retention with the group and verify a restore before real matches. Review session and link revocations after restoring older data.
- Rotate exposed invitations immediately. Revoke suspect devices from another trusted session. If the organiser link leaked, use **Organiser panel → New recovery link** and review outstanding requests, devices and the handover state.
- Review updates before installing, use the lockfile and test with synthetic data. No independent security audit has been performed on this release.
