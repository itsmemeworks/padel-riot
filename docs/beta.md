# Testing a new squad

[Start a Cloud squad](https://cloud.padelriot.app/#create) · [Try the demo](https://padelriot.app/#demo) · [Install your own copy](cloudflare.md) · [First game guide](organiser.md)

The first question is whether another group can organise, play and confirm a match without the project owner helping. The second is whether the group comes back to look at the rivalry, prediction or Cup before the next booking.

## A small pilot

A good sign is someone opening the table unprompted on Friday morning. An even better sign is someone doing that after a loss.

Anyone can start a Cloud squad. Each player gets their first month free, without a card or automatic charges. For a small trial, start with three groups. Include a four-player group, a group of five that rotates every week and a larger squad with several reserves. Ask each organiser to nominate a second person who can test device linking.

| Moment            | What to try                                                                                   | What to watch for                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Before joining    | Play the two website draws, predict a result, replay a rivalry                                | Can a first-time visitor tell who sits out and who plays together?                       |
| First ten minutes | Create a squad, save recovery, approve a friend from a message and link a second browser      | Can the organiser distinguish the three links? Does the request arrive without a reload? |
| Booking           | Paste a future share with placeholder names, then collect availability                        | Are the actual replies independent of the booking names?                                 |
| Match day         | Lock the four, choose two pairs, replay, then test a genuine withdrawal on a practice booking | Does every device show the same people and receipt? Can a reserve take the vacant spot?  |
| After play        | Approve one result, challenge a second practice score and agree a correction                  | Do the table and Cup reflect only confirmed results?                                     |
| Week two          | Replay the closest rivalry, check form and compare partners                                   | Which screen did the group share without prompting?                                      |

Use fictional practice fixtures in the demo or a disposable test squad. Keep live league data clean. Ask for counts, device type and feedback with permission. There is no third-party analytics SDK. Self-hosted organisers can [opt in to first-party counts](usage-counts.md).

## Release checks

- Each organiser can complete an invitation and a second booking independently.
- Check a real Android phone, an installed iPhone app and a desktop browser. Record whether the same draw, foreground updates, device revocation and background alerts work. Emulation covers layout and interactions. Push delivery needs real devices and a configured HTTPS host.
- Test a six-person withdrawal, a 16-player Cup, a contested result and a restore drill. Treat a reroll, a leaked prediction, a stale approval or cross-squad access as a release blocker.
- Confirm owners can export the results, hand over the group, revoke devices and delete their squad. Explain recovery and backup retention to pilot groups.
- Budget for D1 reads and connection time. Revisit the per-squad document and long-poll design before wider adoption. Measure the largest squad after a season with chat and photos.
- Check the access policy, backup retention, privacy information and private reporting channel before inviting other groups. Keep player data out of public issues, release artefacts and screenshots.

## Current boundaries

Cloud supports multiple squads. Cloud looks after storage automatically. Your match history and stats stay until you choose to delete them. Chat retention and individual upload limits still apply. A self-hosted Cloudflare installation supports one squad of 4–16 players. Both have a squad time zone and an optional override on each booking.

Playing on two courts at 19:00? For one shared list, book a friendly with the second court enabled. For separate replies, give each court a different name, including the first booking. Record each score separately. A booking share can fill in the details. There is no automatic Playtomic results sync.

A player with no signed-in device can use their personal recovery link. If that’s gone too, ask the organiser to [reconnect the existing player](organiser.md#lost-every-device). Creating a new player won’t bring the old results across.

### Feedback to send privately

For a Cloud squad, use **My account → Cloud support**. For a self-hosted squad, contact the organiser.

> Which device and browser did you use? What were you trying to do? What happened instead? Which part would you show the group again? Please leave out names, private links, booking references and screenshots of other people’s messages.

## First-install exercise

Use a disposable host and fictional players. An organiser who did not build the app should try this from the supplied ZIP with only the written guide.

1. Verify the checksum in the same folder as the ZIP. Extract it and run `npm run check:release`. Follow [self-hosting](self-hosting.md) to run over HTTPS. Keep the source ZIP, private data and setup link separate.
2. Create a four-person squad. Save the recovery link. Send a test invite only to consenting participants, or join from other isolated browser profiles. Approve the displayed codes. Try a second device and revoke it.
3. Schedule a game a few minutes ahead. Check that replies and both draws arrive without a reload. After kickoff submit and approve the score. Write down the teams, score and number of confirmed results.
4. Make a full backup. Restore it to a separate location. Compare the oldest result, export, signed draw and storage panel. Keep the original untouched.
5. Follow the [upgrade instructions](archives.md#upgrade-an-existing-host) with the next candidate. Refresh the second browser. Check the same result and record another match.
6. Note time to first match, unclear instructions and any missing detail. Report browser and runtime versions, the first step that needed help, and whether the group could organise a second match without assistance. Omit private links, keys, screenshots of real players and exports.
