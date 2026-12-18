# Prepare a release

The private beta uses the name **Padel Riot** and [AGPL-3.0-only](../LICENSE). Get owner sign-off on the name, licence, attribution and release audience before publication. The npm package stays private. A passing build never publishes anything.

## Verify the candidate

1. Update [release notes](../CHANGELOG.md), the package version and lockfile. Review artwork, font rights and [production notices](../public/notices.txt). Verify the [source link](demo.md#offer-the-corresponding-source) on the exact build the host will run.
2. Run the [contributor checks](../CONTRIBUTING.md#checks-before-review) and review the actual Git authors, history, screenshots, test fixtures and staged diff. Check that no real names, booking URLs, uploads, customer support content or deployment configuration slipped in.
3. Push the candidate to the private default branch. [Verify Padel Riot](../.github/workflows/verify.yml) runs on pushes to main, pull requests and manual dispatch. It uses read-only permissions, pinned actions and disposable data. It runs a [Gitleaks](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) scan across all fetched revisions, the builds and host checks on Node 22.19 and 24, a local Worker, a ten-year migration and restore drill, browser journeys, release checks and a dependency audit. Review any failure before packaging.
4. On a clean clone of the exact commit, with the GitHub CLI authenticated for the repository, use a new, private destination outside the checkout.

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

This command checks the same commit and workflow as the source release. It builds an offline welcome page, a working rehearsal, a fresh installer, licences and the full corresponding source ZIP. Keep this bundle private during beta. Extract it and open **START HERE.html** to test both routes. The organiser will generate a separate personalised ZIP for Pages.

## Rehearse with another organiser

Give an invited organiser the checked archive, checksum and [hosting guide](self-hosting.md). Ask them to follow the [first-install exercise](beta.md#first-install-exercise) without help. Record the first unclear step, fix the guide and repeat. Use the [archive rollback drill](archives.md#roll-back-safely) on an isolated copy.

## Hold for owner approval

For a private organiser pilot, build the offline installer with `npm run build:kit`. Share the resulting HTML only with approved testers. A downloaded ZIP belongs to a single installation. Confirm the [Cloudflare setup](cloudflare.md) and a restore before introducing real matches.

The [native template](cloudflare.md#public-template) is a separate launch check. After explicit publication approval, verify Cloudflare recognises `RIOT_SETUP_CODE`, creates D1, sets the build and deploy commands, and opens the first-run screen in a clean account. Test a redeploy without reinitialising storage. Enable the website’s template URL only when the public template works.

Treat opening the code, sharing the fictional demo, publishing a release tag and inviting live groups as separate decisions. Keep the development and production squads private. Before opening the repo, agree a monitored private security contact. As soon as the repo is public, enable [private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository) and verify [the reporting instructions](../SECURITY.md) from a non-maintainer account. Review branch protection and require the successful checks for merges where available.

For a public release, use the reviewed commit and the signed-off release notes. Verify a fresh download, checksum and source offer. Hosted sign-ups have a [separate pilot checklist](beta.md).
