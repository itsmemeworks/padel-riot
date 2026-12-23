# Run the Worker adapter

For the guided installation and automatic first-squad setup, follow the [Cloudflare quick start](cloudflare.md). This page covers the advanced option for an operator with a custom domain and private gate. The [Node and SQLite host](self-hosting.md) supports the same rules and API on your own server.

## Start locally

```sh
npm ci
npm run check
npm run test:worker
```

The last command runs a disposable local Workers and D1 emulator. It generates two test setup links in a temporary directory, checks key rotation, applies migrations, loads the website, creates a squad, tests invite approval and access restrictions, then restores an export in a fresh local database and checks both members, their match, chat and sound clips. It does not publish a Worker or require a cloud account.

For a local demo with persistent emulator storage, run `npm run db:local` and `npm run preview:worker -- --local`. Use the printed URL for the demo. The ordinary preview has no setup secret, so squad creation remains closed.

Configure the [source code link](demo.md#offer-the-corresponding-source) when building a modified deployment.

## Prepare a private deployment

1. Choose a dedicated hostname in a zone you manage and a unique Worker name. Set up your private access policy before connecting the route. The Worker does not add a host-level sign-in page. Without that policy, anyone reaching the hostname can see the fictional sample site.
2. Create a new D1 database for this installation in your own account. Keep the database and any production exports separate from development.
3. Copy `wrangler.jsonc` to `wrangler.private.jsonc`. Change the Worker name, database name and dummy UUID to your values. Keep the bindings named `DB` and `ASSETS`. Set `workers_dev` and `preview_urls` to `false` in the private copy. Remove the `RIOT_INSTALL` entry from `vars` for a host that issues separate organiser links. Configure a [custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) for the intended hostname.
4. Set the production origin and private data directory before generating the single-use link. The path must stay outside the asset directory. Run the following in a private terminal.

```sh
export RIOT_ORIGIN=https://padel.example.org
export RIOT_DATA="$HOME/.local/share/padel-riot-worker"
export RIOT_PUSH_CONTACT=mailto:organiser@example.org
npm run setup:worker
```

Keep the printed organiser URL private. The host file `worker-secrets.json` contains a setup digest and the Web Push configuration. A normal Node `host.json` is a different format. Never commit or serve either file.

### Check the bundle without publishing

```sh
npx wrangler deploy --dry-run --config wrangler.private.jsonc \
  --secrets-file "$RIOT_DATA/worker-secrets.json"
```

Review the reported bindings and configuration. This checks bundling. It cannot confirm the remote database, domain or access rules.

### When the operator is ready to go live

The next two commands modify the cloud account. Confirm the target account, worker, private hostname and database in the copied config before running them. See [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/) and [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

```sh
npx wrangler d1 migrations apply DB --remote --config wrangler.private.jsonc
npx wrangler deploy --config wrangler.private.jsonc \
  --secrets-file "$RIOT_DATA/worker-secrets.json"
```

Keep the same secrets on subsequent deployments. To provision a different squad use `npm run setup:worker -- --new-link` with the original environment, then update the Worker secrets. The old digest remains active remotely until the update is deployed.

For an existing database, follow the [upgrade and rollback instructions](archives.md#upgrade-an-existing-host) first. See the [optional per-squad storage budget](archives.md#set-an-optional-budget) for operators sharing a database.

## Acceptance checks

- Check the access policy in a signed-out browser before using a real name. Check that the demo works inside the gate.
- Open your one-use link and save the recovery link. Approve a second test browser. Confirm a third browser cannot read the squad just by knowing its ID.
- Submit a reply and confirm the other browser sees it. The long poll checks the revision roughly every 850 ms while a squad is open. Watch request and D1 read volume before adding groups.
- Enable **My account → Alerts** on a supported test device and use **Send test alert**. Validate foreground and background alerts separately.
- [Export and restore D1 in a separate database](cloudflare.md#back-up-your-squad). The SQLite snapshot commands only operate on a local Node data directory.

The private hosted preview can use a separate access adapter managed by its platform. It is isolated from this Worker, and its access policy does not carry over.
