# The Padel Riot design

This is the one place the app’s look, words and rules are decided: iPhone, iPad, Android and the web, on Cloud and on your own server. If the app and this folder disagree, one of them needs fixing.

**[See it live](https://itsmemeworks.github.io/padel-riot/design/)** · [Every screen](SCREENS.md) · [Every journey](JOURNEYS.md) · [Change something](#change-the-design)

<!-- counts -->

214 screens, 978 states and 89 journeys.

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
- Glass is for the bars you look through, like the walls of a court. Never for panels, cards or whole sheets. Pages slide [under it](#under-the-glass).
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

| Window       | Layout                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------ |
| Under 600    | One column. Tabs at the bottom, one main button docked above them.                               |
| 600 to 719   | One column beside the rail. The match keeps its tabs for court, chat and details, as on a phone. |
| 720 to 1,099 | Two columns. The match and its chat sit together.                                                |
| 1,100 and up | The list stays, and what you picked opens beside it.                                             |

Measure the window, not the device. Anything you press is at least 44 points on iOS and the web, and 48 on Android.

## The court

[The court pictures](assets/court) come in five angles and seven colours, by day and by night. [anchors.json](assets/court/anchors.json) says where feet land on each one, so a person’s coin stands in the right place. Everyone keeps the same corner all night.

## Under the glass

On the native apps, the page scrolls behind the header. You see its colour and shape slide past, blurred, right up behind the clock.

- **At the top there’s no bar.** As soon as something’s under it, it’s glass, with one faint line along the bottom.
- **It’s one pane.** The clock and the header share the same glass, from the top edge of the screen.
- **The title and buttons never move, shrink or fade.** Only the page does.
- **Every page that scrolls,** and any sheet long enough to scroll under its own title. Draws, reveals and results fill the screen and have no header.
- **Only the native apps.** The web app keeps its own header, and the bottom bars stay as they are: glass on iPhone, solid on Android.

[Try it live](https://itsmemeworks.github.io/padel-riot/design/#system): scroll it, and switch it to each fallback.

<!-- glass -->

| Part                                 | Value                                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Blur                                 | 12 points, colours 1.5 times stronger                                                          |
| Line along the bottom                | 1 pixel, `ink` at 16%                                                                          |
| Arrives over                         | the first 16 points of scrolling, tied to the thumb                                            |
| `sky` in the glass by day            | find 80%, replies 68%, five 68%, teams 88%, court 68%, draw 88%, agree 68%, loss 80%, work 68% |
| `sky` in the glass at night          | 68%                                                                                            |
| When it can’t blur, or can’t keep up | 96%, with the same line                                                                        |
| Less transparency                    | solid `sky`, with the same line                                                                |
| More contrast                        | solid `sky`, with the line at 70%                                                              |

<!-- /glass -->

### In every situation

<!-- under -->

| When                    | What happens                                                                                                                                                                                                                                                                                                                                 | iPhone and iPad                                                                                 | Android                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| At the top of a page    | No bar, no blur, no line. The sky runs from the very top of the screen to the bottom.                                                                                                                                                                                                                                                        | The page starts below the header through the safe area.                                         | The page starts below the header through padding inside the scroll.                                   |
| Scrolling               | Over the first 16 points, the blur, the sky and the line all arrive together. The amount follows the scroll and has no timer. After that nothing changes until you’re back in those 16 points.                                                                                                                                               | Follows the bounce too: pulled down past the top counts as the top.                             | The stretch at either end doesn’t count as scrolling.                                                 |
| The clock and the edges | One pane, from the top edge of the screen to the bottom of the header. The clock, signal and battery take the header’s `ink`: dark on a light sky, light on a dark one, by day and by night.                                                                                                                                                 | Runs behind the island or the notch.                                                            | Runs behind the status bar and any camera hole. Icons follow the page’s sky, not the phone’s theme.   |
| Short pages             | If everything fits, it never turns to glass, even while you pull at it.                                                                                                                                                                                                                                                                      | Bounce only when there’s something to scroll.                                                   | Nothing to do.                                                                                        |
| Long sheets             | A sheet does the same under its own title and handle, in the sheet’s own colour. The page behind it stays exactly as it was, under the dark.                                                                                                                                                                                                 | Pull down from the top of the sheet to close it. The glass never moves with the drag.           | The same, with the system’s own sheet drag.                                                           |
| Rows under the header   | “Catching up”, the demo and practice strips, filters and search are part of the page, so they pass under the glass with it. If one comes or goes while you’re down the page, you keep your place. Anything that sticks, like Court, Chat and Details over a chat, stops at the bottom of the header in solid `sky` and never joins the pane. | The same                                                                                        | The same                                                                                              |
| Opening a page          | The new page brings its own header, clear at the top. The old one leaves as it was. The two never fade into each other.                                                                                                                                                                                                                      | The system’s push.                                                                              | The system’s page change.                                                                             |
| Coming back             | You land where you were, with the glass already there on the first frame. Tabs remember their place in the same way. Pressing the tab you’re on goes back to the top.                                                                                                                                                                        | Every tab stays alive, so only the one on screen decides.                                       | Keep the scroll position when the page is saved and restored.                                         |
| Swiping back            | Both pages keep the glass they had while your thumb moves. Let go early and nothing has changed.                                                                                                                                                                                                                                             | The edge swipe drags the whole page, header and all.                                            | The predictive preview shrinks the whole page, header and all. The blur may turn solid until it ends. |
| Jumping to something    | Whatever it jumps to stops 8 points below the header, never behind it. That goes for search, a chat message, the box you’re typing in and anything a keyboard or screen reader lands on.                                                                                                                                                     | The same                                                                                        | The same                                                                                              |
| On its side             | A phone’s tabs move to the left edge and the pane starts at their right. It’s only as tall as the header, which stays 44, and the title and buttons keep clear of the corners and any notch. Home has no header this way round, so it has no glass.                                                                                          | The clock goes, as the system does.                                                             | The clock stays, and the pane covers it too.                                                          |
| Tablets                 | Side-by-side lists share one pane, and the one that’s furthest down decides. A panel with its own title, like the chat, keeps its own and never slides under.                                                                                                                                                                                | Full width, behind the floating tabs. The tabs don’t blur a second time while they’re on it.    | Starts at the right of the rail. The rail stays solid.                                                |
| Day and night           | By day the pane keeps enough of the sky for the words on it to reach 4.5 to 1. At night it’s the night sky. If the theme or the colour of the moment changes while you’re down the page, the pane changes with the page, in the same frame.                                                                                                  | The same                                                                                        | The same                                                                                              |
| Bigger text             | The header grows with its words and the page starts lower to match. The title stays on one line, ends in “…” if it has to, and is read out in full. Buttons keep their size.                                                                                                                                                                 | The same                                                                                        | The same                                                                                              |
| More contrast           | No blur. Solid `sky`, and the line goes up to 70% so it reaches 3 to 1. Where the system picks the colours, use its own for both.                                                                                                                                                                                                            | Increase Contrast                                                                               | High contrast text or a raised contrast level                                                         |
| Less movement           | The same as always, because it only moves when you do. Jumps to the top or to a message cut straight there.                                                                                                                                                                                                                                  | Reduce Motion                                                                                   | Remove animations                                                                                     |
| Less transparency       | No blur. Solid `sky` and the usual line, arriving over the same 16 points.                                                                                                                                                                                                                                                                   | Reduce Transparency                                                                             | Android has no setting for this. Use the fallback below                                               |
| When blur is too slow   | Use 96% `sky` and the usual line, arriving over the same 16 points. The header still separates from the page, so nothing else changes. Decide once when the app opens, never halfway down a page.                                                                                                                                            | The system’s material looks after itself. Fall back only if a phone we support misses the mark. | Always below Android 12, on low-memory phones, and on any phone that misses the mark.                 |

**Fast enough to blur?** Scroll Stats and a year of results for ten seconds each. If more than 1 frame in 20 is late, that phone gets the fallback.

<!-- /under -->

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

| What                      | Limit                                         | What people see                                                                                                                                                           |
| ------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full name                 | 22 characters                                 | In full on their card, their season, Members and requests. Wraps if it has to.                                                                                            |
| Court name                | 6 letters (New)                               | What everyone sees on the court, the scorecard and the table. One of each in a squad.                                                                                     |
| Squad name                | 42 characters                                 | One line, cut with “…” in the top bar. In full on Squad, on the invite and when deleting. On the court it’s one word a line, as big as fits.                              |
| Phrase                    | 10 characters, 2 words                        | The box counts down. Up to eight each, all different.                                                                                                                     |
| Club, court               | 80 and 30 characters                          | Wraps to two lines on the match. Cut on a ticket. The map link always uses the whole name.                                                                                |
| Message                   | 300 characters                                | The count shows from 260. The latest 60 stay, and the page says so.                                                                                                       |
| Excuse                    | 6 words, 48 characters                        | One line per match, losers only.                                                                                                                                          |
| People in a squad         | No limit on Cloud, 4 to 16 on your own server | Up to ten stand on the court. After that it’s the ten who played most recently, then everyone else below.                                                                 |
| Just you, or two or three | Allowed                                       | The empty places are drawn in chalk. No table, no streak, no percentages.                                                                                                 |
| More than four in         | Any number                                    | Four play and the rest wait in order. At eight you can open a second court.                                                                                               |
| Nobody’s played           | 0                                             | Never 0%. Show a dash, and say what would fill it.                                                                                                                        |
| Fewer than five matches   | 1 to 4                                        | Shown as early days, with no place in the table until the fifth. Everyone else is numbered as if they weren’t there, and it’s the same place on every screen.             |
| Level at the top          | Settled in order                              | Win rate, then wins, then sets, then games. If a Cup’s still level after that, they share it.                                                                             |
| Level on everything       | Shared                                        | Say it’s level. Never “Maya over Jay”, “top” or “0 points clear”. A shared record names everybody who holds it. Nobody leads a guessing table until somebody has a point. |
| One of anything           | 1                                             | Write it as one: 1 win, 1 match, 1 comeback. That’s its own phrase in every language, in pictures and for screen readers too.                                             |
| Same first letter         | Two people                                    | Without faces, use the first letter and the first one that’s different: My and Mx for Maya and Max.                                                                       |
| Long headlines            | As many lines as it takes                     | Every line keeps the same spacing, even with an Ä or É on it. A score, a set or a time never splits across two lines.                                                     |
| Big numbers               | 1,000 and up (New)                            | Use the local separator. Over 9,999 becomes 10k on tiles and stays whole in tables. A red dot stops at 9+.                                                                |
| Long sets                 | 7–6, and tie-breaks to any score              | Cells grow for two digits, so 18–16 fits.                                                                                                                                 |
| The clocks change         | Squad’s time zone                             | If a time happens twice that night, it asks which one. If it doesn’t exist, it says so and offers the nearest two.                                                        |
| Playing somewhere else    | Only when it matters                          | Forms that set a time, and Details, always name the time zone. Everywhere else it shows only if yours is different. Never in a headline.                                  |
| Two people press at once  | First one counts                              | The second sees what happened and who did it. It’s never an error, and nothing’s saved twice.                                                                             |
| Offline or slow           | Up to 7 days for a score                      | What you typed stays on the device. It never says “sent” until it is.                                                                                                     |
| Matches since a rest      | Since they last sat out                       | A match you missed doesn’t count, and it isn’t a rest. So it’s “six since a rest”, never “six in a row”. Keep “in a row” for wins.                                        |
| Two scores for one match  | Two at a time                                 | Everybody’s agreement stays with the score they picked. Suggesting another moves only your own.                                                                           |
| Half-typed things         | Kept                                          | Going back, turning the phone or reloading keeps them. If something can’t be kept, it asks before you leave. Signing out clears them.                                     |
| Somebody leaves           | Results stay                                  | They become “Former player” in old matches, with a grey coin, and come off the table. Everyone else’s numbers stay the same.                                              |
| Small phone, big text     | 320 wide, 200%                                | Things stack. Buttons, scores and names are never cut. Pictures shrink first.                                                                                             |

<!-- /limits -->

## For everybody

<!-- access -->

- **Contrast.** Words reach 4.5 to 1 against what’s really behind them, by day and by night. Headlines, outlines, switches and the edge of anything you press reach 3 to 1. The clock and battery count as words.
- **Never colour alone.** What’s picked, on, unread or won also has a shape, a tick, a weight or a word. In a list beside a court, the picked row is filled.
- **More contrast.** Glass goes solid and its line gets stronger. Quiet words become full strength. In a browser’s high-contrast mode, what’s picked gets an outline and every button gets an edge.
- **Bigger text.** Up to 200%. Things stack, and nothing overlaps or loses its last line. Red dots and counts stay round, and sit beside their icon instead of over it.
- **The keyboard on screen.** The box you’re typing in, its label and the main button all stay above it, in both directions. Return goes to the next box, and presses the button on the last one.
- **A real keyboard.** Everything can be reached and pressed, in the order you’d read it. The focus ring is always there. A new page puts focus on its headline without scrolling the headline away.
- **Screen readers.** One stop for each thing, with one name, said once. A player on court is one stop. Two names are joined with “and”. Changes are read out politely, once.
- **Turning the phone.** Both ways up, on everything. Turning it keeps your place, what you typed and whatever was open, and looks the same as opening the page that way round.
- **Your thumb.** A drag up or down always scrolls the page, even when it starts on a chart. Only a sideways drag moves along the chart.

<!-- /access -->

## Movement

<!-- motion -->

- **One big moment at a time.** If a badge and a win arrive together, the win plays first and the badge waits on the same screen.
- **Never in the way.** Every moment can be skipped from the first frame and replayed later. Skipping shows the same result, complete.
- **Knows when to wait.** Nothing celebrates over support, safety, money, signing out or anything half-typed. An offer, like installing the app, waits until the coin’s landed and you’ve had two seconds with it.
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
| Under the glass  | You scroll a page in the native apps                | The page slides behind the header. The blur and a faint line arrive with the first 16 points, and leave when you’re back at the top.                                                                              | None. It follows your thumb                   | The same. It only moves when you do        |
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
- It works with a screen reader, a keyboard, more contrast, less transparency and reduced motion.
- On the native apps, the page passes [under the glass](#under-the-glass) in every situation listed there.
- Somebody brand new can use it.

Everybody here is made up, and the faces are generated. Notes for building the native apps live with the native apps.
