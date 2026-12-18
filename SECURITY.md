# Security and privacy in the private beta

## Report a problem

During the private beta, contact the maintainer **@pete001** through the private channel used for your invitation. Keep suspected security problems out of issues, discussions and pull requests. If you have no direct contact, ask the organiser to put you in touch without describing the vulnerability.

Once this repository is public and private reporting is enabled, use [GitHub’s private report form](https://github.com/pete001/padel-riot/security/advisories/new). If the form is unavailable, use the private contact above.

If you are using a self-hosted installation, contact that operator too. Include the affected version, runtime, browser, steps with fictional data and what you expected. Keep live squad names, session cookies, invite and recovery links, access codes, push endpoints and database files out of reports.

Keep testing on a disposable local squad. Do not test another group’s data or its production host.

## Supported versions

During beta, fixes target the latest private candidate on `main`. Apply updates after a [verified backup](docs/archives.md#upgrade-an-existing-host). There are no maintained older release branches.

## What the app checks

- The portable server requires a single-use setup key for each new squad. The development host allows local test creation. A platform host can authorise organisers through its own access policy.
- New Cloudflare installations accept a single claim per database. A unique index rejects concurrent attempts. The setup secret can be replaced before the first claim. Changing it later never reopens the installer. Browser-generated ZIPs and the desktop launcher supply a digest. The native template uses a Cloudflare secret. Keep setup credentials, installer records and backup files private.
- Direct-upload ZIPs are personalised in the browser. The installer makes no network requests for packaging. Only load it from a trusted source. Production and preview must never share a database. Use the production origin for every player.
- Every live squad has a separate browser credential in an HTTP-only cookie. HTTPS uses the `__Host-` prefix and the Secure flag. The browser cookie lasts up to 180 days. Device sign-out revokes the associated server session.
- Invitations allow a join request. Membership starts with organiser approval. Verify the code outside the app. A device link signs into an existing profile and a recovery link grants organiser access. Use each only on a trusted device.
- Requests are scoped to a squad and player on the server. The API checks origin, content type, a custom header and a strict schema on mutations. The server removes other players’ unsealed predictions, device details and private alerts from normal responses.
- A revision check prevents two writers from silently replacing one another’s draws or approvals. The host signs the live draw receipts for a match with a per-squad key. The signatures link the recorded history and allow comparison with a previously saved record. The host holds the signing key. A receipt cannot establish independent randomness or protect against a compromised host. Fictional demo draws are unsigned.

## Data handled by the host

The host can read the data it stores. This includes names, optional photos, booking information and links, results, messages, reactions, read markers, predictions, notifications and device records. The latest 60 chat messages per match are retained. Disabling photos or chat clears that content from live squad state. Member retirement keeps the historical scores. Squad deletion removes the squad’s match, photo, chat and signed draw rows and leaves a deletion marker in its header. Backups follow the operator’s separate retention policy.

The browser stores the local demo and display preferences. Avoid pasting real exports into a shared browser. Live API responses use `no-store`. The alert service worker does not cache squad data. Opted-in push subscriptions use the browser’s push service and alerts may appear on the lock screen. Notifications are best effort. Opening the squad fetches current state.

## Operator checklist

- Use a dedicated HTTPS origin, one deployment per environment and a private durable data directory. Keep secrets and snapshots outside the web root and source checkout.
- Keep request bodies, cookies, setup output, subscription details and link fragments out of application logs and error reports. Review reverse proxy and hosting logs separately.
- Keep backup access restricted, plan retention with the group and verify a restore before real matches. Review session and link revocations after restoring older data.
- Rotate exposed invitations immediately. Revoke suspect devices from another trusted session. If the organiser link leaked, use **Organiser panel → New recovery link** and review outstanding requests, devices and the handover state.
- Review updates before installing, use the lockfile and test with synthetic data. No independent security audit has been performed on this beta.
