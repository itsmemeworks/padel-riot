# Make it yours

Choose **Squad → Organiser panel → Squad style**. You can also open **Squad style** below your invite during setup. Only the organiser sees the editor.

A badge, a familiar greeting and an exceptionally confident “Mine!” go a long way. The signed-in squad gets its own header and colours. Padel Riot still identifies the app on the home screen, on the public website, under the squad name and on shared stats.

[Try the editor with the fictional squad](https://padelriot.app/#demo/style). Choose the organiser in the player switcher. Demo changes are saved in this browser. Use made-up material on a shared device.

## First five minutes

1. **Club colours** — choose a palette and a square badge. Check the preview in light and dark mode. A badge is optional. If you leave it blank the app uses the first letter. Someone with a valid invitation can see the court colour. The badge, greetings and clips stay with the squad.
2. **Banter** — put each line on its own row. Try `Who’s covering the middle, {name}?` and `The back glass has asked for a quieter evening`. Use the shuffle button in the preview to see another combination. Add up to eight quick match reactions, each at most two words and ten characters. People can still add a personal catchphrase.
3. **Sounds** — choose a short recording, trim it and pick the moments when it should play. Listen before adding it. One clip can cover several events. You can assign several clips to the same event.
4. **Save style** — check the preview first. The saved changes reach the other members on their next sync. **Cancel** leaves the current style alone.
5. **My account → Sound effects** — each player can turn on the named sound pack on this device and listen to individual clips. It starts off. Turning off sound effects silences the clips too.

Only use photos, voices and artwork the group has permission to share. The host can access stored content. Approved members can access the sounds, even when playback is off. Normal match updates leave the recordings out. The editor and players who switch on the sound pack fetch them separately.

### Starter photos

Check that your group is happy with **Profile photos**. This starts on. In **Club colours**, pair a photo with the exact nickname the player will use. Anyone can type a nickname. If unsure, check the four digits privately before approval.

- A matching approved player receives the photo once. Existing photos and a player’s decision to remove a photo take priority. Names ignore letter case.
- Until a matching approval, only the organiser sees that starter photo in the app. Remove unused ones from the editor.
- After assignment the player controls their own photo. Replacing the pack leaves their choice alone. Switching off profile photos removes all profiles’ pictures and any unused starters.

### Size guide

| Content                  | Limit                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| Badge and starter photos | JPEG, PNG or WebP uploads up to 10 MB each, cropped to a square and converted to a small JPEG |
| Welcome text             | 48 greetings of up to 50 characters and 100 one-liners of up to 110 characters                |
| Recording to trim        | Up to 8 MB and 60 seconds in a format your browser can decode                                 |
| Saved clips              | 16 clips, up to 3 seconds each and 24 seconds in total                                        |
| Complete pack            | 1.35 MB, including the badge, unused starter photos and audio                                 |

The editor trims audio on your device. Only the selected clips are saved. If the file is too big, remove a few unused photos or shorten a clip.

## Moving to another host

**Squad pack → Export pack** downloads a private `.squad.json` file with the name, colours, badge, greetings, one-liners, quick reactions, recordings, sound triggers and unused starter photos. The file is readable by anyone who has it. Keep it out of Git, public site folders and group chats. Export after saving to capture the current style.

1. Keep the existing squad online. Make a [verified backup](archives.md#upgrade-an-existing-host) and keep the original installation details.
2. Create a fresh squad on the other host. Store the new recovery link privately, then check the time zone and house rules in **Finish setting up**.
3. Open **Squad style → Squad pack → Import pack**, select the file and check the preview. If it has starter photos, review them and either enable profile photos with consent or remove the photos. Save and check both the organiser and a regular member.
4. For a fresh start, send new invitations when the group is ready. Each player approves alerts and sounds on their devices. Add each future booking once, then collect fresh replies. Choose one host for all new results.
5. If you already have history, [export confirmed scores](organiser.md#bring-past-results-over) separately. Check player names, court times, results and totals on the new host before switching. Keep the old host or its complete backup for anything the CSV leaves behind.

| Keep             | What it recovers                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Squad pack       | The look, language you wrote and sounds. No roles, accounts, claimed profile photos, house rules or matches.                                     |
| Results CSV      | Confirmed match results for the matching players. It leaves out chat, pending scores, invitations, device access, signed draws and Cup state.    |
| Full host backup | The installation, including private state. Protect the matching configuration and secrets separately. Restore only to a trusted compatible host. |

**Reset squad style** removes the badge, custom colours, lines, sounds, quick reactions and unused photos. It leaves the current squad name, player profiles, old messages and matches in place.

## Keeping up with Padel Riot

Run the standard release. Each squad’s style lives in the host database, separate from the application files. Your group can stay on the same release as everyone else without maintaining a customised branch. Take a private backup and rehearse an upgrade before updating the live app. Preserve the original address, database, bindings and signing keys.

- **Cloudflare** — follow the [update instructions for your installation](cloudflare.md#troubleshooting). The template creates a source copy. It does not automatically follow new Padel Riot releases. Review upstream changes before deploying and retain your own database binding.
- **Node** — follow the [host upgrade checklist](archives.md#upgrade-an-existing-host) with a clean checkout and the same data directory. Never put a real pack in the source tree.
  After you deploy, devices with a live squad open check the app on your own host periodically and when returning after time away. **Reload app** appears on Home when the interface has changed. Finish any match or score entry first. You can close the prompt and keep playing. This check never fetches or installs code from GitHub.

### Moving to Cloud

[Start a squad on Cloud](https://cloud.padelriot.app/#create) and import your style pack in **Squad → Organiser panel → Squad style**. Automatic migration is unavailable. Keep the private pack, separate results export and a working backup until a supported move has been rehearsed.

The pack format is versioned (`padel-riot-squad`, version `1`). Both the editor and host validate the contents. The app rejects unsupported versions and unexpected fields. The format accepts plain text, named palettes and embedded media. It has no script, HTML, tracking or external media settings.
