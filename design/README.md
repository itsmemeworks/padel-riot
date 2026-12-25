# The Padel Riot design

This is the one place the app’s look, words and rules are decided: iPhone, iPad, Android and the web, on Cloud and on your own server. If the app and this folder disagree, one of them needs fixing.

**[See it live](https://itsmemeworks.github.io/padel-riot/design/)** · [Every screen](SCREENS.md) · [Every journey](JOURNEYS.md) · [Change something](#change-the-design)

<!-- counts -->

214 screens, 970 states and 89 journeys.

<!-- /counts -->

> **This is where the app’s heading.** It isn’t all built yet. When a screen here doesn’t match the app, this is the plan and the app is today.

![Six phone screens: three in and one more needed, the sit-out draw, the team draw, adding a score, a win and the league.](preview/night.webp)

![The match on a desktop, with the court in the middle and the chat beside it.](preview/desktop.webp)

## Five rules

1. **One court, one night.** The four people on the court are the interface. They keep their corners from the reply to the replay.
2. **Colour says where you’re up to.** Finding a night is orange. Four in is lilac. A win is lime.
3. **Numbers are the stars.** One big number a screen. Everything else sits down and lets it speak.
4. **It moves like a ball.** It drops, bounces once and settles. Nothing fades in, nothing floats.
5. **Your mates wrote it.** Short and dry. One joke a screen, never on a button, never when something’s gone wrong.

And the ones people forget:

- No gradients. No shadows on panels. No blue on blue.
- Glass is for the bars you look through, like the walls of a court. Never for panels, cards or sheets.
- One filled button a screen. If it isn’t ready, it can still be pressed and says what’s missing.
- Lime means press this, this is on, or you won. Orange means you lost. Never swap them, and never use either as text on a pale page.
- Anything that hasn’t happened yet is drawn in chalk, with a dashed line. Anything made up says “Pretend”.
- The draw is decided on the server before anything moves. The show never changes the result.

## The colour of the moment

By day the sky takes the colour. By night the sky goes dark, and the headline and court keep it. Results and reveals keep the full colour in both.

<!-- moments -->

| When                                   | Sky by day | Headline by night | Court by day | Court by night |
| -------------------------------------- | ---------- | ----------------- | ------------ | -------------- |
| Finding a night                        | skyOrange  | #ff8f61           | blue         | clay           |
| Waiting on replies, Home, Stats        | lilac      | lilac             | blue         | violet         |
| Five for four, the squad               | pink       | pink              | blue         | pink           |
| Teams out, predictions                 | green      | mint              | blue         | green          |
| The sit-out draw, match night, scoring | night      | chalk             | blue         | blue           |
| The team draw and the Cup              | violet     | lilac             | clay         | violet         |
| Agreeing a score, a win                | lime       | lime              | pink         | green          |
| A loss                                 | skyOrange  | #ff8f61           | blue         | clay           |
| Forms, settings, money, safety         | chalk      | chalk             | none         | none           |

<!-- /moments -->

## What each colour is for

Use the role, not the colour. Words are at least 4.5 to 1 against what’s behind them, and headlines and outlines at least 3 to 1. [A test](../test/design-system.test.ts) checks this.

<!-- roles -->

| For            | Plain page, day    | Coloured page, day       | Night                    |
| -------------- | ------------------ | ------------------------ | ------------------------ |
| `sky`          | chalk `#f5f6ff`    | the colour of the moment | night `#0c1240`          |
| `ink`          | night `#0c1240`    | night `#0c1240`          | chalk `#f5f6ff`          |
| `inkQuiet`     | slate `#4b5679`    | `#1f2555`                | quiet `#bdc5e8`          |
| `headline`     | night `#0c1240`    | night `#0c1240`          | the colour of the moment |
| `panel`        | white `#ffffff`    | night `#0c1240`          | nightRaised `#1b245f`    |
| `onPanel`      | night `#0c1240`    | chalk `#f5f6ff`          | chalk `#f5f6ff`          |
| `onPanelQuiet` | slate `#4b5679`    | quiet `#bdc5e8`          | quiet `#bdc5e8`          |
| `raise`        | raiseDay `#eceffd` | raised `#27316b`         | raisedNight `#2d3878`    |
| `well`         | wellDay `#e1e6fb`  | deep `#080d33`           | wellNight `#0a0f38`      |
| `line`         | lineDay `#c9d0ee`  | `#2c3772`                | `#35408a`                |
| `edge`         | edgeDay `#6f7ba8`  | edgeNight `#8d99cc`      | edgeNight `#8d99cc`      |
| `go`           | night `#0c1240`    | night `#0c1240`          | lime `#d8ff3e`           |
| `onGo`         | lime `#d8ff3e`     | lime `#d8ff3e`           | night `#0c1240`          |
| `link`         | `#1b3ed1`          | lime `#d8ff3e`           | lime `#d8ff3e`           |
| `good`         | `#05613b`          | mint `#55e2a3`           | mint `#55e2a3`           |
| `bad`          | red `#b9203a`      | `#ff9599`                | `#ff9599`                |
| `win`          | lime `#d8ff3e`     | lime `#d8ff3e`           | lime `#d8ff3e`           |
| `lose`         | orange `#ff5b3d`   | orange `#ff5b3d`         | orange `#ff5b3d`         |

<!-- /roles -->

## Type

<!-- type -->

| Name    | Font    | Phone | Tablet | Wide | Line | Weight | For                                         |
| ------- | ------- | ----- | ------ | ---- | ---- | ------ | ------------------------------------------- |
| Shout   | Anton   | 64    | 88     | 104  | 1.06 | 400    | One per result, reveal or Wrapped frame     |
| Scene   | Anton   | 46    | 60     | 64   | 1.06 | 400    | The headline of a screen, up to eight words |
| Title   | Anton   | 28    | 28     | 28   | 1.1  | 400    | A ticket’s day, a panel’s one big word      |
| Score   | Anton   | 92    | 92     | 92   | 1    | 400    | The number a screen is about                |
| Figure  | Anton   | 32    | 40     | 40   | 1    | 400    | Numbers in panels and rows                  |
| Lead    | DM Sans | 18    | 18     | 18   | 1.4  | 500    | The line under the headline                 |
| Heading | DM Sans | 18    | 18     | 18   | 1.25 | 800    | A group of rows                             |
| Body    | DM Sans | 16    | 16     | 16   | 1.45 | 500    | Everything else                             |
| Button  | DM Sans | 18    | 18     | 18   | 1.2  | 800    | Buttons                                     |
| Small   | DM Sans | 14    | 14     | 14   | 1.4  | 500    | Second lines                                |
| Tiny    | DM Sans | 13    | 13     | 13   | 1.35 | 600    | Times, tab labels. Never smaller than 12    |

<!-- /type -->

DM Sans grows with the reader’s text size, up to 200%. Anton stops at 130%, because it starts large. Nothing is ever smaller than 12.

## Space and layout

<!-- space -->

Space: 4, 8, 12, 16, 24, 32, 48, 72. Corners: cell 9, control 14, button 20, panel 24, sheet 32.

<!-- /space -->

| Window       | Layout                                                             |
| ------------ | ------------------------------------------------------------------ |
| Under 600    | One column. Tabs at the bottom, one main button docked above them. |
| 600 to 1,099 | Two columns. The match and its chat sit together.                  |
| 1,100 and up | The list stays, and what you picked opens beside it.               |

Measure the window, not the device. Anything you press is at least 44 points on iOS and the web, and 48 on Android.

## The court

[The court pictures](assets/court) come in five angles and seven colours, by day and by night. [anchors.json](assets/court/anchors.json) says where feet land on each one, so a person’s coin stands in the right place. Everyone keeps the same corner all night.

## Names

![Picking a court name: typing it, a first name that’s too long to shout, a name somebody already has, and the card with both names on it.](preview/names.webp)

Everyone has a full name and a court name. The court name is new, so it isn’t in the app yet.

<!-- names -->

- **Two names.** “Your name” is today’s name field: 22 characters, same rules, same data. “Court name” is a new field next to it, one to six letters. Both belong to one squad, so you can be Ben on Thursday and Benji on Sunday.
- **Where each one goes.** The court name goes nearly everywhere: courts, scorecards, tables, charts, chat, alerts and headlines. The full name goes where you need to be sure who it is: requests to join, their card, their season, Members, and typing your name to delete your profile. Safety reports to the organiser carry both.
- **Filling it in.** It copies the first word of their name while they type, if that’s six letters or fewer, and stops once they touch it. A longer first name leaves the box empty and offers short ones, such as Chris for Christopher.
- **Counting.** Count the way a person would: é, ß and an emoji are one each. Swift’s count does this. Kotlin needs BreakIterator, and the web needs Intl.Segmenter. Check it on the server too, and cap the bytes, because one emoji can be a lot of them.
- **Too long.** Never chop it while they type. Say how many too many, keep the button off, and offer ones that fit.
- **Same court name twice.** One of each in a squad, ignoring capitals. Offer the name with their last initial, then with a 2, but only if it fits and it’s free. The second Finn becomes “Finn B”. The server decides, so if two people pick the same one at once, the second is asked again with everything they typed still there.
- **Same full name twice.** Still not allowed, as today. Say so under the box. On an invite, put “That’s me” first, so nobody joins twice.
- **What’s allowed.** Any alphabet, spaces, hyphens, apostrophes and emoji, with at least one letter or number. Trim the ends and close up double spaces. Hidden characters stay blocked, as they are today.
- **People already in a squad.** Give everyone a court name straight away on the server: their first name if it’s six letters or fewer, then the first suggestion that’s free, then the first four letters and a number. Then ask them once, with that filled in. Nobody’s full name changes.
- **Older apps.** An app that doesn’t send a court name still works. The server fills one in the same way.
- **Changing it.** Any time, on your card. Old results, tables and chat change with it, as they do for names today.
- **Imports and backups.** Match on the full name first, then the court name. If one could be two people, ask. A backup from before court names gets them on the way in.
- **Screen readers.** Read the court name, as everyone else sees it. On a card, read both.
- **On the court.** Full size if it fits. If two labels would touch, go one size smaller, then put one of them under its coin, then slide them apart. A label never covers a face, another name or a speech bubble.
- **Two names together.** Side by side if they fit, otherwise one above the other. Never drop the second person.

<!-- /names -->

## At the edges

These are today’s limits unless they say New or Changed. What people see is the design.

<!-- limits -->

| What                      | Limit                                         | What people see                                                                                                                              |
| ------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Full name                 | 22 characters                                 | In full on their card, their season, Members and requests. Wraps if it has to.                                                               |
| Court name                | 6 letters (New)                               | What everyone sees on the court, the scorecard and the table. One of each in a squad.                                                        |
| Squad name                | 42 characters                                 | One line, cut with “…” in the top bar. In full on Squad, on the invite and when deleting. On the court it’s one word a line, as big as fits. |
| Phrase                    | 10 characters, 2 words                        | The box counts down. Up to eight each, all different.                                                                                        |
| Club, court               | 80 and 30 characters                          | Wraps to two lines on the match. Cut on a ticket. The map link always uses the whole name.                                                   |
| Message                   | 300 characters                                | The count shows from 260. The latest 60 stay, and the page says so.                                                                          |
| Excuse                    | 6 words, 48 characters                        | One line, one each, losers only.                                                                                                             |
| People in a squad         | No limit on Cloud, 4 to 16 on your own server | Up to ten stand on the court. After that it’s the ten who played most recently, then everyone else below.                                    |
| Just you, or two or three | Allowed                                       | The empty places are drawn in chalk. No table, no streak, no percentages.                                                                    |
| More than four in         | Any number                                    | Four play and the rest wait in order. At eight you can open a second court.                                                                  |
| Nobody’s played           | 0                                             | Never 0%. Show a dash, and say what would fill it.                                                                                           |
| Fewer than five matches   | 1 to 4                                        | Shown as early days and left out of first place.                                                                                             |
| Level at the top          | Settled in order                              | Win rate, then wins, then sets, then games. If a Cup’s still level after that, they share it.                                                |
| Big numbers               | 1,000 and up (New)                            | Use the local separator. Over 9,999 becomes 10k on tiles and stays whole in tables. A red dot stops at 9+.                                   |
| Long sets                 | 7–6, and tie-breaks to any score              | Cells grow for two digits, so 18–16 fits.                                                                                                    |
| The clocks change         | Squad’s time zone                             | If a time happens twice that night, it asks which one. If it doesn’t exist, it says so and offers the nearest two.                           |
| Two people press at once  | First one counts                              | The second sees what happened and who did it. It’s never an error, and nothing’s saved twice.                                                |
| Offline or slow           | Up to 7 days for a score                      | What you typed stays on the phone. It never says “sent” until it is.                                                                         |
| Somebody leaves           | Results stay                                  | They become “Former player” in old matches, with a grey coin, and come off the table. Everyone else’s numbers stay the same.                 |
| Small phone, big text     | 320 wide, 200%                                | Things stack. Buttons, scores and names are never cut. Pictures shrink first.                                                                |

<!-- /limits -->

## Movement

<!-- motion -->

- **One big moment at a time.** If a badge and a win arrive together, the win plays first and the badge waits on the same screen.
- **Never in the way.** Every moment can be skipped from the first frame and replayed later. Skipping shows the same result, complete.
- **Nothing you do daily waits.** Replying, chatting, changing tabs and adding a score respond at once. Movement runs alongside, never before.
- **The server owns the draw.** The result exists before anything moves. The show starts from the server’s clock, so everyone watching sees the same beat.
- **Sixty frames, or less of it.** Drop the shadows first, then the number of balls, then the bounce. Never the result.
- **Off means off.** Reduced motion follows the phone’s own setting and the switch in your account. Sound is off until you turn it on. Haptics follow the system.

| Movement         | When                                                | What happens                                                                                                                                                                                                      | Time in ms                                    | With reduced motion                        |
| ---------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------ |
| Press            | Any button                                          | Shrinks to 0.94 as your thumb lands, springs back when it lifts.                                                                                                                                                  | 80 down, 350 back                             | Colour change only                         |
| Say yes          | You press “I’m in”                                  | The button fills lime. Your coin falls onto the empty place, squashes once and bounces once. The headline changes when it lands.                                                                                  | 900                                           | The coin is simply there                   |
| Drop in          | A court appears with people on it, once per visit   | Coins fall from above the glass, 130 ms apart, each with its shadow growing under it.                                                                                                                             | 900 each                                      | Everyone’s in place                        |
| Not ready        | You press something that can’t happen yet           | The button shakes its head and the line above says what’s missing.                                                                                                                                                | 300                                           | The line appears and is read out           |
| Sheet            | A sheet, pane or menu opens                         | Arrives from its own edge and settles. The page behind darkens and stays still.                                                                                                                                   | 500 in, 250 out                               | Fades in 120 ms                            |
| Push             | You open something from a list                      | The system’s own page change. The coin or ticket you pressed travels into its new place.                                                                                                                          | 350                                           | Cross-fade                                 |
| Colour change    | The night moves on: replies, sit-out, teams, result | The new colour splashes out from the ball until it fills the screen. It never fades.                                                                                                                              | 650                                           | Plain cut                                  |
| Send             | You send a message                                  | The bubble leaves the box and lands at the end of the chat. Reactions pop at 1.1, once.                                                                                                                           | 350                                           | Appears                                    |
| Waiting          | Anything takes longer than 400 ms                   | The ball bounces on the spot. Shapes stand in for what’s coming, so nothing jumps.                                                                                                                                | 600 a bounce                                  | A still ball and the word “Loading”        |
| Overtake         | The table changes, or you drag through the season   | Rows slide past each other and the coin that gained jumps as it passes.                                                                                                                                           | 450                                           | The new order, with arrows                 |
| Sit-out draw     | More said yes than can play                         | The lights go down. Everyone stands in a ring. Three beats, then people land on court one at a time. The last two are held. Then the four stand at the net, and the biggest face is on the bench with the reason. | 7,650 from server time, 2,310 of it the count | The result and its reason, straight away   |
| Team draw        | The pairs are drawn                                 | It starts from the four at the net. They swap places, then drop into their corners. Your side is always nearest, and your partner lands last.                                                                     | 7,050 from server time, 2,310 of it the count | Both pairs in place                        |
| Win              | The score is agreed and you won                     | Lime splashes across. The score is painted on the turf, balls rain down, your streak and rank count up.                                                                                                           | 2,600                                         | The finished screen. No balls              |
| Loss             | The score is agreed and you lost                    | Orange, no rain. The court tilts, one ball rolls off it.                                                                                                                                                          | 1,400                                         | The finished screen                        |
| Champions        | A Cup season ends                                   | The Cup lands on court, the screen shakes once, the floodlights come up, balls rain. Then the spoon, quietly.                                                                                                     | 4,000                                         | Cup in place, lights on                    |
| Badge earned     | A match you agreed earned you something             | The medal spins in like a coin and stamps down with a slight tilt. Several arrive as one stack.                                                                                                                   | 900                                           | The medal and its name                     |
| Wrapped          | You play your month or year                         | Each frame splashes in from the ball in a new colour. One number counts up, then holds. Press to go on, hold to stay.                                                                                             | 650 in, 4,500 held                            | Plain cuts, no timer: you press to move on |
| Chalk to solid   | Someone joins, or the first score is agreed         | The dashed ring shrinks to 0.6, fills with their colour and springs back to full size. The name tag loses its dashes.                                                                                             | 500                                           | Solid at once                              |
| A pretend season | You press “Run a pretend season”                    | Seven matches at 850 ms each. Bars stretch, lanes swap places, then everybody goes back to level.                                                                                                                 | 5,950                                         | Shows the last table, still marked Pretend |

<!-- /motion -->

## How it talks

Say what happened, then what to do. Sound like the driest one in the group chat. Drop the joke for money, safety, removal, injury or anything that’s gone wrong. No exclamation marks. They and them for everyone.

| Not this                       | This                                                   |
| ------------------------------ | ------------------------------------------------------ |
| Result confirmed successfully! | 6–4 3–6 7–5. It counts.                                |
| Select participants            | Who’s sitting out?                                     |
| An error occurred              | That didn’t save. Your score is still here. Try again. |
| Are you sure?                  | Remove Nico from the squad?                            |

## Use it in code

- **Web:** [tokens.css](tokens/tokens.css)
- **iPhone and iPad:** [PadelTokens.swift](tokens/PadelTokens.swift)
- **Android:** [PadelTokens.kt](tokens/PadelTokens.kt)
- **Anything else:** [tokens.json](tokens/tokens.json)

They hold the same values and are made from [one file](tokens/source.mjs), so don’t edit them by hand. `src/design.ts` still holds the current app’s palette. As each part of the app is rebuilt, move it to these.

`design/src` draws the screens for the live page. Copy its spacing, words and timing, not its code.

## Change the design

1. Change it here first: a colour or size in [tokens/source.mjs](tokens/source.mjs), a rule in [rules/](rules), a screen in [src/screens/](src/screens).
2. Run `npm run design`. It updates the token files, the tables on this page and the lists of screens and journeys.
3. Run `npm run build:design` and open `build/design/index.html`. Check it by day and by night, on a phone and a wide window, with big text and in German.
4. Change the app in the same pull request, or say in it what’s left to do.

`npm test` fails if the token files or lists are out of date, if text is too faint, if a limit here doesn’t match the server, or if the app gains a colour that isn’t in the design.

## A screen is done when

- It matches the live page by day and by night, on a phone, a tablet and a wide window.
- Loading, empty, error, offline, not allowed and somebody-got-there-first are all built.
- It holds up with four six-letter court names, a 22-letter full name, a 42-letter squad, German and Finnish, and 200% text.
- It works with a screen reader, a keyboard and reduced motion.
- Somebody brand new can use it.

Everybody here is made up, and the faces are generated. Notes for building the native apps live with the native apps.
