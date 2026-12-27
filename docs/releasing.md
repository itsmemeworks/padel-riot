# Prepare a release

**Padel Riot** is open source under [AGPL-3.0-only](../LICENSE). The npm package stays private. The official main branch publishes the static website after verification. Publishing an app release takes a separate step.

## Verify the candidate

1. Update [release notes](../CHANGELOG.md), the package version and lockfile. Review artwork, font rights and [production notices](../public/notices.txt). Verify the [source link](demo.md#offer-the-corresponding-source) on the exact build the host will run.
2. Run the [contributor checks](../CONTRIBUTING.md#checks-before-review) and review the actual Git authors, history, screenshots, test fixtures and staged diff. Check that no real names, booking URLs, uploads, customer support content or deployment configuration slipped in.
3. Push the candidate to the default branch. [Verify Padel Riot](../.github/workflows/verify.yml) runs on pushes to main, pull requests and manual dispatch. Its build and test jobs use read-only permissions, pinned actions and disposable data. It runs a [Gitleaks](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) scan across all fetched revisions, the builds and host checks on Node 22.19 and 24, a local Worker, a ten-year migration and restore drill, browser journeys, release checks and a dependency audit. Review any failure before packaging.

### Public website

For each new player feature, follow the route from the homepage into a working example with fictional data. Check the copy in the setup tour, feature comparison, README and release notes. Verify all supported languages, mobile widths, keyboard focus, reduced motion and the links back into Cloud and self-host setup. Cover the route in `e2e/website.spec.ts`. Keep the demo isolated from real accounts.

The website lives in `src/website`. Squads that host themselves, Cloud and the offline demo open on `src/Landing.tsx` and never load the website or its 3D court. Launch terms and the App Store and Google Play links are in `src/website/launch.ts`. A store button says it opens at launch until it has a link. The website's own words are in `src/website/locales`, on top of the app's.

Every language has its own address, listed in `shared/pages.ts`, with its own title, description and link card. Those, the structured data and `llms.txt` are written by `scripts/riot-site.ts`, `riot-home.tsx` and `riot-facts.ts` from words already on the page, so change the page and they follow. The price is in `src/website/launch.ts` and, as a number, in `riot-facts.ts`.

[padelriot.app](https://padelriot.app/) serves the public demo, the setup guide and the source for the deployed version. The [old preview address](https://beta.padelriot.app/) redirects to [Cloud](https://cloud.padelriot.app/) so every player signs into the same service. The public Worker has no database, accounts or checkout.

The following steps are for maintainers of the official site. Self-hosters use [the squad guide](cloudflare.md).

1. In a clean checkout of the reviewed public commit, run `npm ci`, `npm run check`, `npm run test:e2e` and `node website/build.mjs`. The script checks the release, builds the showcase and adds the exact tracked source to `build/front`. Review the archive before publishing.
2. Check `npx --no-install wrangler deploy --config website/wrangler.jsonc --dry-run`. Verify the Worker name and all three hostnames. The configuration is separate from the squad installer.
3. With access to the official zone, deploy that same configuration without the dry run flag. Verify the demo, both self-host guides, old rehearsal bookmarks, existing-player links, and a language switch. Check a fresh browser can open Cloud without supplying payment details.
4. Keep earlier application addresses available for installed apps. Cookies, saved home screen shortcuts and alert permissions belong to the address used when they were set up.

### GitHub Pages mirror

The browser job tests the HTML in every language, their local assets and on-demand demo. It then builds `build/pages` with the repository path prefix and verifies the mounted site in Chromium and WebKit. After every check passes on the official main branch, a separate GitHub Pages job publishes that same directory to [the mirror](https://itsmemeworks.github.io/padel-riot/). Only the deployment job can publish Pages. It has no checkout, database or Cloudflare credentials. Pull requests and copied repositories skip both packaging and deployment.

To preview it locally, run `npm run build:website` and serve `build/website` on its own origin. Check the draw and hosting choices on a phone-sized screen. Old setup rehearsal links must open the self-host guide. Run the rehearsal offline from **START HERE.html → Practise first** in the organiser kit. Confirm that the deploy link contains only the public template address. `npm run build:demo` still makes the offline version without the deployment link.

## Package the source

On a clean clone of the exact commit, with the GitHub CLI authenticated for the repository, use a new, private destination outside the checkout.

```sh
npm run package:source -- ../padel-riot-candidate.zip
cd ..
shasum -a 256 -c padel-riot-candidate.zip.sha256
```

The command requires a successful workflow on that commit. It uses `git archive` and creates a local ZIP and SHA-256 file. It cannot publish, tag a release or change access. Check the ZIP contents separately and run `npm run check:release` from an extracted copy before installing anything.

## Package the organiser kit

To give an approved tester one download, run the following from the same clean checkout after installing the locked dependencies.

```sh
npm run package:organiser -- ../padel-riot-organiser.zip
cd ..
shasum -a 256 -c padel-riot-organiser.zip.sha256
```

This command checks the same commit and workflow as the source release. It builds an offline welcome page, a working rehearsal, a fresh installer, licences and the full corresponding source ZIP. Extract it and open **START HERE.html** to test both routes. The organiser will generate a separate personalised ZIP for Pages.

## Rehearse with another organiser

Give an invited organiser the checked archive, checksum and [hosting guide](self-hosting.md). Ask them to follow the [first-install exercise](beta.md#first-install-exercise) without help. Record the first unclear step, fix the guide and repeat. Use the [archive rollback drill](archives.md#roll-back-safely) on an isolated copy.

## Check the deployment before tagging

For a private organiser pilot, build the offline installer with `npm run build:kit`. Share the resulting HTML only with approved testers. A downloaded ZIP belongs to a single installation. Confirm the [Cloudflare setup](cloudflare.md) and a restore before introducing real matches.

The [native template](cloudflare.md#public-template) is a separate launch check. Verify Cloudflare recognises `RIOT_SETUP_CODE`, creates D1, sets the build and deploy commands, and opens the first-run screen in a clean account. Check the default state of the private repository and preview build controls against the organiser guide. Test a redeploy without reinitialising storage.

Keep development and production squads private. Verify [the reporting instructions](../SECURITY.md) and [private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository). Review branch protection and the required checks for merges. Publishing a release tag and inviting live groups are separate decisions.

For a public release, use the reviewed commit and the signed-off release notes. Verify a fresh download, checksum and source offer. Hosted sign-ups have a [separate setup checklist](beta.md).

## Publish the reviewed release

- Compare the release tag, package and lockfile versions, and the client protocol in `shared/release.ts`. Check a real previous checkout with `npm run test:host -- --previous /path/to/built-previous-checkout`. The test uses temporary data for the old release, upgrade and rollback.
- Build the two ZIPs from the same verified commit. Publish them and their checksum files under the matching tag. Only mark a version as a prerelease if its number has a prerelease suffix. Include the [migration and rollback guide](upgrade.md) and point to the previous version. Preserve the tag and assets once published.
- Include the hidden protocol marker `<!-- riot-api=1 -->` in the GitHub release body for protocol 1. The opt-in server check ignores drafts, unrecognised versions and entries without a protocol marker. It shows a warning when the API differs.
- Verify the public tag, checksum downloads and version check from a disposable host. Rehearse a fresh install, snapshot, restore and a complete first game before inviting a new group.
