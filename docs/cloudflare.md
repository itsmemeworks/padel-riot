# Host your squad on Cloudflare

**Choose this route to run the open-source app in your own Cloudflare account.** Prefer us to handle updates and backups? [Start a squad · first month of Cloud free](https://cloud.padelriot.app/#create) or [compare hosting](https://padelriot.app/hosting).

Only the organiser needs Cloudflare. Your friends just need a link and a nickname. One installation runs one squad of 4–16 players, with your chosen time zone for bookings.

**[Try the organiser setup](https://padelriot.app/#install/practice)** with fictional players. No invites go out. **Back to setup** takes you to the Cloudflare installer. From the demo, you can also practise under **Squad → Organiser panel → Try organiser setup**.

![Practice invitation and optional settings alongside the Tuesday Smashers squad pass.](screens/setup.png)

**Got the organiser kit?** Extract it on your computer, open **START HERE.html**, then choose **Practise first** or **Set up on Cloudflare**. The practice squad stays on your device. The installer creates the smaller ZIP that goes to Cloudflare.

## Pick a route

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/itsmemeworks/padel-riot)

| What you have                          | Where to begin                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------ |
| GitHub or GitLab                       | [Deploy to Cloudflare](#public-template). The button creates a copy for you.               |
| A browser and the Padel Riot installer | [Browser setup](#browser-setup). No Git account or terminal needed.                        |
| The source ZIP and Node.js 24          | [Automatic setup](#automatic-setup). The desktop launcher creates the Worker and database. |

Choose one route. Running two creates two separate clubs. The website will be reachable by link. Players must be approved to read the squad. If the site itself needs an access gate, follow the [private domain guide](worker.md) instead.

A small trial can start on the free plan. Check [Workers usage](https://developers.cloudflare.com/workers/platform/pricing/) and [database limits](https://developers.cloudflare.com/d1/platform/pricing/), especially if you have other apps in the same account. Live screens keep checking for changes while open. The installer never buys a plan or domain.

## Browser setup

Open **Padel Riot Cloudflare** in a browser on your computer, or choose **Self-host → Start browser setup** on a site that includes the browser installer. Open the HTML file itself, not a file preview.

1. **Save the code.** Copy the setup code to a password manager. Download the app ZIP and keep the installer tab open. The ZIP contains a way to check the code. It never contains the code itself. A reload creates a new pair. If you saved both, choose **I already have a ZIP and code** to resume the guide using the originals. The unlock screen shows the ZIP filename so you can check it matches.
2. **Upload.** In [Cloudflare](https://dash.cloudflare.com/), open **Workers & Pages → Create application** and choose **Pages → Drag and drop your files**. Give the project a public-facing name, upload the unopened ZIP and deploy. Keep the new project open.
3. **Add storage.** Create a fresh D1 database in the same account. Back in the Pages project’s **Production** settings, choose **Bindings → Add → D1 database**. Enter **DB** in capitals for the variable name, choose your new database and save. Make a new production deployment with **the same ZIP** so the connection takes effect.
4. **Open the main address** ending in `.pages.dev`. Use the production address each time. Enter the private setup code and follow [the setup guide](#from-setup-to-invite).

Cloudflare supports a bundled `_worker.js` in a [Pages direct upload](https://developers.cloudflare.com/pages/get-started/direct-upload/). The [database connection](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) takes effect on redeploy. The installer checks for unrelated tables and sets up the Padel Riot tables in one transaction. Keep the database for Production only. Never point a preview at it.

### Make a browser installer from source

On a clean, trusted checkout, use Node.js 24 and run the following. The group organiser does not need to run these commands when given the resulting HTML file.

```sh
npm ci
npm run build:kit
```

The output is `build/installer/cloudflare.html`. Give organisers the **HTML file** so each can generate their own ZIP. Keep this installer separate from your app’s public files. It contains a prebuilt copy of the server as well as the client. A reviewer can run `npm run test:e2e` to exercise the generated ZIP with a local Pages server.

## Automatic setup

[Download the source ZIP](https://github.com/itsmemeworks/padel-riot/archive/refs/heads/main.zip) or use a local checkout. [Install Node.js 24](https://nodejs.org/en/download) if needed. Unzip into a folder you plan to keep. On macOS, open **Install on Cloudflare.command**. On Windows, open **Install on Cloudflare.cmd**. Run only a trusted copy. If your computer blocks the launcher, the browser route also works.

1. Confirm the installation. Sign in to Cloudflare in the browser. The temporary Wrangler login requests account and user details, Worker script access and D1 access. These permissions cover more than one project. Only continue if you trust the installer.
2. Pick your Cloudflare account if prompted. The installer gives the Worker and database unique names, applies the database updates and uploads the site. If Cloudflare needs a first `workers.dev` address for the account, set it up in **Workers & Pages**, then reopen the same installer.
3. The installer signs out of its isolated Wrangler session and checks the new address. It opens your private setup link in your browser. Bookmark the short **site address**, keep the first link private and follow the wizard below.

The launchers install the locked dependencies in that folder. On Linux, or from an existing development checkout, run `npm ci` then `npm run cloudflare`. For a local check, run `npm run build` then `npm run test:install`. This builds a dry run and sends a trial deployment to a local test server with a disposable database. It never signs in to Cloudflare or publishes anything.

### If you close the window

Reopen the launcher in the **same folder** on the same computer. It can resume an interrupted installation. Once live, it opens the existing app. A new folder is for a new club.

The installation record lives under `~/.local/share/padel-riot/` in a folder identified by the original checkout path. It holds the account and database IDs, the address and the first-use key. The launcher forgets that key when it next sees a claimed club. Keep the record private. The launcher uses a separate temporary login directory, attempts sign-out even after an error and removes its temporary files. Check your Cloudflare profile if the computer shut down mid-installation or sign-out was interrupted.

## From setup to invite

1. **Name your squad.** Add your own nickname. You become the organiser.
2. **Save your recovery link privately.** Use a password manager. If you skip this, Home keeps a reminder. Replacing a lost link makes the original stop working.
3. **Create a group invite.** Use **Share invite** or **Copy message**. Approve friends you recognise in **Notifications**. If you’re unsure, check their four digits privately first.

**Finish setting up** sits below the invite. Self-hosted squads start with eight places. You can change this to 4–16, change the time zone from the one on your device and add your usual venue. Chat and profile photos start on. Anyone with a valid invite can see the current photos, so check with your group before sharing. Only organisers can add past results by default. Usage counts stay off unless you choose to share them.

Open [Squad style](squad-style.md) to add your own colours, badge and catchphrases or import a private pack. Choose **Add first match** to paste a booking.

That’s it. The person who usually replies “might be able to” now has two actual buttons.

| Keep this private            | What it does                                                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Squad pack                   | Contains your badge, text, unused starter photos and voice clips. Import it in the app after creating your squad. |
| Setup code or installer link | Creates the first squad. Spent on creation, even if someone changes the code or deletes the squad.                |
| Organiser recovery link      | Restores organiser access. Anyone holding it can take over the squad.                                             |
| Personal device link         | Signs a second device in to an existing profile. Lasts ten minutes, one use.                                      |

**Only the group invite goes in the group chat.** It lasts 48 hours unless replaced or cancelled. A request needs approval before the player can see matches.

## Back up your squad

**After a match night and before every upgrade**, take a copy of D1. If you play most days, do it daily. Keep several dated copies in private encrypted storage away from the original account. Save the matching app version, settings and Worker secrets separately. A results CSV leaves out things such as members, chat and photos.

### Save a copy

1. In the Cloudflare dashboard, open your Worker or Pages project. Under **Bindings**, note the exact D1 database name and ID next to `DB`. Pick a quiet time and ask everyone to pause edits during the copy.
2. On a trusted computer with [Node.js 24](https://nodejs.org/) installed, open a terminal in a new private folder **outside** your code and website. Run the commands below. Replace `my-club` with the database name and use today’s date for the filename. Check the account and database ID before exporting.

```sh
npx wrangler login
npx wrangler whoami
npx wrangler d1 list
npx wrangler d1 export my-club --remote --output=squad-2026-12-23.sql
```

Check Wrangler reports success and the file has content. Keep it private. It can contain chat, photos, device records and push details. Never paste it into support, attach it to an issue or add it to a repository. Remove temporary copies once you have checked the encrypted backup.

### Practise a restore

Rehearse this before relying on the backup and after major updates. Use only the full export you created. Large rows, especially sound clips, can exceed [D1’s SQL statement limit](https://developers.cloudflare.com/d1/platform/limits/). Save a copy of [prepare-d1.mjs](../scripts/prepare-d1.mjs) next to the export. Open that file on GitHub and click **Download raw file**. This small tool runs offline and writes a separate file with shorter statements.

```sh
node prepare-d1.mjs squad-2026-12-23.sql ready.sql
```

Continue only if it says “Ready for a restore rehearsal”. Treat both files as private. Use a new output filename each time. The commands below create a **new database** in your account. Choose an unused name. Leave your live app connected to its original database.

```sh
npx wrangler d1 create my-club-rehearsal
npx wrangler d1 execute my-club-rehearsal --remote --file=ready.sql
npx wrangler d1 execute my-club-rehearsal --remote --command="SELECT (SELECT COUNT(*) FROM riot_groups) AS squads, (SELECT COUNT(*) FROM riot_matches) AS matches, (SELECT COUNT(*) FROM riot_chats) AS chats, (SELECT COUNT(*) FROM riot_photos) AS photos"
```

- Import into an empty database. The file includes the tables. Check the name and new ID at the confirmation prompt. If any part fails, stop. Keep your original database and backup. Check [Cloudflare’s import limits](https://developers.cloudflare.com/d1/best-practices/import-export-data/) before retrying with a fresh empty database.
- Compare the counts with the original at the time of export by running the last command with `my-club`. A chat row represents a match thread. Keep the test copy disconnected from public URLs, scheduled jobs and push delivery. Remove the test copy in D1 after verifying its ID.
- For a **real recovery**, stop edits first. Import into another empty D1 database, check the counts and use the matching version of the app. Review changes since the backup, especially devices or members you removed and data you deleted. Restoring an old copy can bring them back. Resolve those changes before restoring access.
- Change the production `DB` binding to the recovered database. For a project managed in code, update the database name and ID there too. Republish the matching app at the same address, with its existing secrets. Check your organiser profile, the latest saved match and a message. If setup appears or data is missing, stop and switch the binding back to the original database. Do not start another squad.

For a recent mistake, [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) can also roll a whole database back within its retention window. Take a fresh copy before using it. The local Node snapshot commands are for a separate hosting option.

## Troubleshooting

- **Can’t find the app after upload.** Choose Cloudflare Pages for the browser ZIP. Keep the ZIP intact. A generic static file upload or the source ZIP won’t run the app.
- **Connect your database.** Check the Production binding is called `DB` and redeploy after saving. If the database is unrelated or from a newer release, use a new empty database for a fresh install. Never clear an existing one to proceed.
- **Code lost before setup.** With the browser installer, reopen it to generate a new ZIP and code. Redeploy that ZIP to the same project. With the desktop launcher, reopen it from the original folder. With the native template, replace the Worker’s `RIOT_SETUP_CODE` secret with a fresh random code and redeploy.
- **Lost every device and recovery link.** Follow the [member or organiser recovery steps](self-hosting.md#get-an-existing-profile-back). The organiser command requires control of the D1 database.
- **Already set up.** Open your existing browser, follow a personal device link or use the recovery link. Changing the setup code cannot reclaim a squad.
- **No notifications.** Each device needs its own alert permission. Use **My account → Alerts**. The automatic routes create a Web Push key on the first claim and keep it in the squad’s private database state.
- **Updating.** [Back up and verify the database](archives.md#upgrade-an-existing-host). Use the existing project, database and origin. For Pages, upload the ZIP from a newer trusted installer to the same production project. For a desktop install, update the source in the same folder, run `npm ci` then `npm run cloudflare -- --update`. Keep existing deployment records. Reinstalling into an empty database starts with no history.

## Public template

1. **Save a setup code.** Open [Self-host](https://padelriot.app/#install/cloudflare) in a separate tab and save the generated code. You can also generate 24 random letters and numbers with a password manager. Never reuse a password. If you choose **Try organiser setup first**, use **Exit** or **Back to setup** to return to the same code. Reloading or leaving the installer clears it.
2. **[Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/itsmemeworks/padel-riot).** Choose **New GitHub connection** or **New GitLab connection** if your account isn’t linked. Tick **Create private Git repository** and give your project a unique name. If you prefer to avoid a Git connection, use the [desktop installer](#automatic-setup).
3. **Choose your database.** Under **Select D1 database**, pick **+ Create new**. Keep the suggested location. Paste your code into **RIOT_SETUP_CODE** and leave **RIOT_INSTALL** set to `single`.
4. **Check and deploy.** Keep the build and deploy commands (`npm run build` and `npm run deploy`). Turn off **Enable Preview builds**. You only need your main site for a squad. Choose **Deploy**.
5. **Open the site.** Once the build finishes, choose **Visit** and paste the same code. Follow [the setup guide](#from-setup-to-invite). Bookmark your site so you can get back to it without running the installer again.

The [Deploy button](https://developers.cloudflare.com/workers/platform/deploy-buttons/) copies this project into your Git account. Cloudflare connects that copy to your Worker. Review changes in your copy before pushing to its production branch.

Cloudflare reads the empty secret declaration in `.env.example`, the binding descriptions in `package.json` and the resource placeholders in `wrangler.jsonc`. It replaces the D1 ID and supplies the selected secrets. The deploy command applies migrations by the stable binding name `DB` before publishing. The template enables the primary `workers.dev` address and disables version URLs. [Preview builds for other branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/) are controlled by the separate switch in Cloudflare.

For a modified build, follow [the source offer instructions](demo.md#offer-the-corresponding-source).

For a different public template, set `VITE_RIOT_DEPLOY_REPO` at build time to its HTTPS GitHub or GitLab project URL. An explicitly empty value selects the desktop download. A bundled browser installer takes priority when present.
