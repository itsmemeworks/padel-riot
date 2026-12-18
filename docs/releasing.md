# Prepare a release

**Padel Riot** is open source under [AGPL-3.0-only](../LICENSE). The npm package stays private. The official main branch publishes the static website after verification. Publishing an app release takes a separate step.

## Verify the candidate

1. Update [release notes](../CHANGELOG.md), the package version and lockfile. Review artwork, font rights and [production notices](../public/notices.txt). Verify the [source link](demo.md#offer-the-corresponding-source) on the exact build the host will run.
2. Run the [contributor checks](../CONTRIBUTING.md#checks-before-review) and review the actual Git authors, history, screenshots, test fixtures and staged diff. Check that no real names, booking URLs, uploads, customer support content or deployment configuration slipped in.
3. Push the candidate to the default branch. [Verify Padel Riot](../.github/workflows/verify.yml) runs on pushes to main, pull requests and manual dispatch. Its build and test jobs use read-only permissions, pinned actions and disposable data. It runs a [Gitleaks](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) scan across all fetched revisions, the builds and host checks on Node 22.19 and 24, a local Worker, a ten-year migration and restore drill, browser journeys, release checks and a dependency audit. Review any failure before packaging.

### Public website

The browser job builds and tests `build/website`, containing only `index.html` and `cover.png`. After every check passes on the official main branch, a separate GitHub Pages job publishes that same directory to [the website](https://itsmemeworks.github.io/padel-riot/). Only the deployment job can publish Pages. It has no checkout, database or Cloudflare credentials. Pull requests and copied repositories skip both packaging and deployment.

To preview it locally, run `npm run build:website` and serve `build/website` on its own origin. Check the draw, the hosting choices and the setup rehearsal on a phone-sized screen. Confirm that the deploy link contains only the public template address. `npm run build:demo` still makes the offline version without the deployment link.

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

For a public release, use the reviewed commit and the signed-off release notes. Verify a fresh download, checksum and source offer. Hosted sign-ups have a [separate pilot checklist](beta.md).
