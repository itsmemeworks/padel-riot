<!-- Made by `npm run design`. Change the screens in design/src/screens instead. -->

# Every screen

214 screens, 978 states and 89 journeys. [See them all live](https://itsmemeworks.github.io/padel-riot/design/#screens).

## Getting in and inviting

### First open

[`welcome`](https://itsmemeworks.github.io/padel-riot/design/#s/welcome)

The first thing you see is a court with four people on it, one line, and two clear choices. The feature list is gone. Press the court and it acts out each part instead.

States: [First open](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=first), [What it does: the night](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=night), [What it does: the draw](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=draw), [What it does: the chat](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=chat), [What it does: the table](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=table), [What it does: the Cup](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=cup), [No connection](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=offline).

**Everywhere.** One full page. Order on arrival: court lands (550 ms), headline rises, ball keeps bouncing until the first touch. Six beats, switched by hand and never automatically. Remember the beat for this visit only. “Start a squad” is the one filled button. Self-hosted servers show “Your own server” instead.

**Web.** Replaces the opening of Landing.tsx when somebody comes to use the app. The marketing site keeps its own page and links here. On desktop the beats are named buttons under the court. Left and right arrow keys move along when the group has focus.

**Movement.** Court lands, Ball bounce, Drop in, Headline rise.

### Opening the app

[`launch`](https://itsmemeworks.github.io/padel-riot/design/#s/launch)

A bouncing ball on a dark court replaces a blank wait. If it fails you get the saved night or a clear next step, never a spinner that goes nowhere.

States: [Finding your squad](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=finding), [Taking a while](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=slow), [No signal, saved night](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=offline), [Couldn’t open](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=broken).

**Everywhere.** Show nothing for the first 200 ms, then the ball. After 4 seconds add the “still looking” line and the saved-night button. After 12 seconds or an error, show the failed state. Keep any link that opened the app and carry on with it after a retry.

**Web.** boot.js paints the dark background and wordmark before React. Root.tsx and offline.ts supply the saved night.

**Movement.** Ball bounce.

### Before you start

[`door/options`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Foptions)

Everything that isn’t starting or joining lives behind one button. Appearance gains Automatic, which follows the phone and used to disappear the moment you pressed the switch.

States: [On Padel Riot Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Foptions?state=cloud), [On your own server](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Foptions?state=host).

**Everywhere.** Three-way appearance: match the device (default), day, night. Applies at once and is saved on the device.

**Web.** Theme.tsx and boot.js. On desktop Language, Appearance and Help are in the header, so this opens from Appearance.

### Language

[`door/language`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flanguage)

All ten languages fit on one sheet, in their own names. If one doesn’t download, choosing it again works.

States: [Choose](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flanguage?state=pick), [Download failed](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flanguage?state=failed).

**Everywhere.** Autonyms only, each marked with its own language for screen readers. Choosing one closes the sheet and leaves anything typed alone.

**Web.** language.tsx. Clear the failed import before trying again; today the second press does nothing until you reload.

### Choose a server

[`door/server`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver), iOS and Android only

Most people should never think about servers, so it starts from the one they’re on. Your own server is one more press, and it says what happens to your other squads.

States: [Two choices](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=pick), [Checking the address](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=typing), [Nothing there](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=failed), [Server too old](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=old), [Found it](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=found).

**Everywhere.** Accept an address, an invite or a setup link in the same field and take the address from it. HTTPS only. Keep the old server until the new one answers. Each server keeps its own sign-ins.

### Invite for another server

[`door/elsewhere`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Felsewhere), iOS and Android only

It shows where you are and where the invite is, side by side, before anything switches.

**Everywhere.** Never switch without the press. Hold the invite in memory until the switch finishes, then open it. If the server doesn’t answer, use the failed state in Choose a server.

### Start a squad

[`start`](https://itsmemeworks.github.io/padel-riot/design/#s/start)

Your squad, your name and what they shout. One button. The squad’s name is painted on the court as you type it and your coin lands in the corner, so the payoff comes before you press anything. The price is one plain line under the form.

States: [Empty](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=empty), [Names typed](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=typed), [A long name](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=long), [Starting](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=busy), [Couldn’t start it](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=failed), [On your own server](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=host).

**Everywhere.** Paint the name live: split it over the two halves, one word a line, sized to fit. Squad name 42 characters, your name 22, court name 6 letters, all one line. The court name copies your first name until you touch it. Send once; a retry must not make a second squad. Photo, venue and settings all come later.

**Web.** Setup.tsx. ClubPass becomes the court. Enter submits. Carry the proposed name privately to Cloud, put it in the field and keep the draft on refresh. Never pass a name to analytics. Keep older squad links working. The name is CSS matrix3d text, hidden from screen readers because the field already says it.

**Movement.** Paint the name, Drop in.

### Your squad, filling up

[`start/done`](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fdone)

A new squad is a court with three empty places, not an empty dashboard. Each person who joins drops on to it, and four of you makes a match.

States: [Just you](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fdone?state=one), [Second player](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fdone?state=two), [Enough for a match](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fdone?state=four).

**Everywhere.** Shown until there are four players or the organiser presses Later; Home takes over after that. Count people properly: 1 player, 2 players. Saving the private link stays in the list until it’s done.

**Web.** Replaces the step cards in Setup.tsx and Finish.tsx. Same live update from the squad feed.

**Movement.** Drop in.

### Save your way back in

[`start/key`](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey)

It says plainly why this matters, then does it in one press. The link itself is never on screen.

States: [Not saved yet](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=fresh), [Saved](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=saved), [Shown once already](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=gone), [For a player](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=player).

**Everywhere.** Keep the link in memory only. Never log it, show it or put it in analytics. Mark as saved once the share or download finishes. “Remind me tomorrow” sets one local reminder.

**Web.** SquadAccess.tsx. Download a small text file; copy is the second way.

**Movement.** Stamp.

### House rules

[`start/finish`](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish)

The leftover settings fit on one short page and nothing depends on them. Turning photos off says what gets deleted.

States: [Cloud squad](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish?state=cloud), [Own server, with a player limit](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish?state=host), [Turning photos off](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish?state=photos).

**Everywhere.** Venue up to 80 characters. Time zone starts from the phone. Player limit only on your own server. Save everything together, and keep what was typed if it fails.

**Web.** Finish.tsx and SettingsFields.tsx. TimeZone.tsx supplies the list.

### Your squads

[`squads`](https://itsmemeworks.github.io/padel-riot/design/#s/squads)

Each squad is its own big court in its own colour, with the next night on it. You can tell them apart before you’ve read the name.

States: [Two squads](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=several), [One still waiting](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=waiting), [One squad](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=one), [More on another server](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=elsewhere), [None on this device](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=none).

**Everywhere.** The next night on each court is new: save it on the device whenever that squad opens, and leave the line out when there’s nothing saved. Waiting requests sit with the squads, not below them. If this device has squads on another server, say how many and where, even when there are none here.

**Web.** Lobby.tsx. Three across on desktop. Each court is one link.

### Got a link

[`join/paste`](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste)

One box takes any kind of link, even with the whole message round it. Coming back has its own clear way in, so nobody ends up on the table twice.

States: [Empty](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=empty), [It’s a device link](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=device), [No link in that](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=bad), [I’ve played here before](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=before).

**Everywhere.** Find the link inside whatever was pasted, work out what it is, and go straight there. Clear the box as soon as it’s recognised. Never save it.

**Web.** Joining.tsx and Lobby.tsx. A paste into the box opens it at once; the button is for people who type.

### The invitation

[`join`](https://itsmemeworks.github.io/padel-riot/design/#s/join)

“Maya wants you in.” Their court, their faces, the day of the next match, and you standing at the gate. Two boxes, and the second fills itself in. Type your name and your coin turns up.

States: [Alba opens it](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=open), [Name typed](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=typing), [Photos off](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=plain), [Only the organiser so far](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=first), [Checking](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=checking), [A name too long to shout](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=short), [Court name’s too long](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=long), [Same full name](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=same), [Court name’s taken](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=taken), [Asking](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=busy), [Squad’s full](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=full), [Expired or replaced](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=expired), [Lost signal](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=offline), [Already in](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=already).

**Everywhere.** Show nothing about the squad until the invite checks out. Then: organiser, squad, player count and weekday only, never the time or place. Faces have no names and only show when photos are on. The invite survives a reload, a server switch and an install. Disable the button after one press. On Cloud, say the same price here as when you start a squad, and open “How passes work” at the price. Promise a free month only if this person gets one. On your own server, leave the money out. If the squad’s full, say so before they type anything.

**Web.** Joining.tsx. No 3D or video here: the court is one image of about 60 KB. Focus the name field on desktop only, so phones don’t open with the keyboard up.

**Movement.** Drop in, Knock.

### At the gate

[`join/waiting`](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting)

You can see where you are: outside the court, with everyone else on it. It always tells you how you’ll find out, whichever way alerts turn out.

States: [Just asked](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=asked), [Coin made](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=ready), [Phone asks about alerts](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=permission), [Alert on](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=on), [Alerts blocked](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=blocked), [Server has no alerts](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=none), [Check number](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=check), [Taking it back](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=withdraw).

**Everywhere.** Listen for the answer while it’s open and check on every return to the app. Approval plays You’re in at once. The number stays hidden until Show it, and hides again when the app goes to the background. One alert only, separate from match alerts.

**Web.** Waiting.tsx and browserAlerts.ts. On iPhone Safari, where web alerts need the home screen, the button opens the install guide.

**Movement.** Knock.

### Make your coin

[`door/coin`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin)

Your coin is you everywhere in the app, so making it gets the whole screen, in your colour. Photo or initial, sixteen colours, and a catchphrase that appears as you type it. Choosing your own colour is new.

States: [Starting with an initial](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=start), [Moving the photo](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=crop), [Photo, colour and phrase](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=done), [Phrase too long](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=long), [Squad has photos off](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=nophotos), [Photo wouldn’t load](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=failed), [Saved](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=saved).

**Everywhere.** The photo is cropped to a circle, square source, saved at 180 px. Drag and zoom stay inside the edges. Phrase: up to two words and ten characters. New data: a colour chosen by the player, held from the request and kept after approval, and refused if somebody else in the squad has it. Without it, hide the colour row and show the colour they’ll get.

**Web.** Photo.tsx, thumbnail.ts and Catchphrases.tsx share this one editor. Arrow keys move the photo, the slider zooms.

**Movement.** Colour splash.

### You’re in

[`join/in`](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin)

The best moment in the app for a new player. The gate opens, you hop on to the court, the screen turns your colour, and the first question is whether you’re in on Thursday.

States: [Let in while you watch](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin?state=live), [Let in while you were away](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin?state=later), [Nothing booked](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin?state=quiet).

**Everywhere.** Plays once per squad, about 3 seconds, skippable. Order: hold at the gate 900 ms, hop 1,050 ms, land, splash the player’s colour from the landing point, phrase pops up 850 ms later. Then the next match, if there is one. Reduced motion shows the last frame. Mark it seen when it lands, not when it’s closed.

**Web.** New step between Waiting.tsx and Home.tsx. Web Animations API; vibrate only where supported. Move focus to the headline when it lands.

**Movement.** Knock, Hop on, Colour splash, Phrase pop.

### Invite players

[`invite`](https://itsmemeworks.github.io/padel-riot/design/#s/invite)

The invite is a ticket that shows exactly what your friend will see. The rules are down to one line, because the ticket carries the rest.

States: [Invite ready](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=ready), [No invite yet](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=none), [Making one](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=busy), [Just made](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=fresh), [First invite, 1 player](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=first), [Copied](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=copied), [Squad’s full](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=full), [In the demo](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=demo).

**Everywhere.** One live invite per squad, 48 hours, organiser only. Making one and sending it are the same page. Everything on the ticket comes from the same preview the friend gets. Say 1 player, not 1 players.

**Web.** InviteTools.tsx. navigator.share on phones, copy first on desktop. The waiting list sits beside the ticket on wide screens.

**Movement.** Ticket lands.

### Send the invite

[`invite/send`](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Fsend)

You see the message and its picture as they’ll look in the chat, before you send them.

**Everywhere.** The public preview card never names the squad or anyone in it. The squad’s name is only in the message the organiser chooses to send.

**Web.** server/invite-card.ts serves the picture, public/invite-preview.png. It has no words, so one picture works in every language.

### Show a code (Proposed: don’t build it yet)

[`invite/qr`](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Fqr)

For the person standing next to you at the court. Hold up your phone, they scan it, you let them in.

**Everywhere.** New. It holds the same link as the ticket and stops working with it. Draw it on the device; never ask an outside service for it. Error correction H so the racket can sit in the middle.

**Web.** Small local encoder, loaded only on this page. Escape closes it.

### Swap for a new link

[`invite/replace`](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Freplace)

It says who it affects and who it doesn’t. The button names what stops.

**Everywhere.** Web has this today; add it to the apps. If the swap fails, the old link still works, so say that.

**Web.** InviteTools.tsx. Focus starts on Keep this one.

### Cancel the invite

[`invite/cancel`](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Fcancel)

Cancelling also throws out anyone waiting. Now it says who, by name, and offers to let you look at them first.

**Everywhere.** List up to three names, then a count. With nobody waiting, drop the middle button and shorten the text.

**Web.** InviteTools.tsx. The confirm button is orange, not lime.

### Who’s at the gate

[`requests`](https://itsmemeworks.github.io/padel-riot/design/#s/requests)

Maya sees people, not rows: they’re standing outside the court in the colour they’ll keep. Letting one in takes a single press.

States: [One waiting](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=one), [Two waiting](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=two), [Checking who it is](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=check), [Turning them away](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=decline), [Same name as a player](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=clash), [No room](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=full), [Ran out](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=gone), [Nobody](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=none).

**Everywhere.** Opens from the notification, the inbox and Home. Oldest first. Show the time left. The check number stays hidden until Show it. Two organiser devices can answer at once, so if it’s already been answered, say so and refresh.

**Web.** Organiser.tsx. On desktop it opens beside the squad.

**Movement.** Knock.

### They’re in (Proposed: don’t build it yet)

[`requests/in`](https://itsmemeworks.github.io/padel-riot/design/#s/requests%2Fin)

Maya gets the moment too. Press Let in and Alba hops the gate and lands on the court, at the same second Alba sees it.

States: [Alba’s in](https://itsmemeworks.github.io/padel-riot/design/#s/requests%2Fin?state=alba), [Indi’s in](https://itsmemeworks.github.io/padel-riot/design/#s/requests%2Fin?state=indi).

**Everywhere.** Starts only after the server says yes. If it says no, stay on the request and say why. Same timing as You’re in. The next person waiting is the next button.

**Web.** Overlay from Organiser.tsx. Escape or Skip ends it; focus goes to the headline.

**Movement.** Hop on, Colour splash, Phrase pop.

### How it works

[`tour`](https://itsmemeworks.github.io/padel-riot/design/#s/tour)

One night on one court, in seven goes. Each part changes the court instead of adding a paragraph. It never starts by itself.

States: [Say if you’re in.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p1), [Too many? One rests.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p2), [One draw. No re-rolls.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p3), [Guess the score.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p4), [Play. Then own up.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p5), [Watch the table move.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p6), [No pointless buzzing.](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p7).

**Everywhere.** Start paused. Play moves on every 6 seconds. Pause when the app loses focus or a screen reader is on. New to the apps, where today there’s only a row of icons.

**Web.** Replaces the stories in Welcome.tsx and stories.css. Left and right arrows, space to play or pause, Escape to leave.

**Movement.** Drop in, Headline rise.

### The demo

[`demo`](https://itsmemeworks.github.io/padel-riot/design/#s/demo)

The demo now opens on six things worth trying instead of leaving you to find them. One dark strip always says it’s a demo, who you are and how to leave.

States: [Look round](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=home), [Change who you are and how many](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=options), [Start again](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=reset), [Leaving](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=leave).

**Everywhere.** The strip stays at the top of every demo page. Everything runs on the device and nothing is sent. The full reply, scoring and approval flows must work in here; today the apps hide them.

**Web.** Demo.tsx. On desktop the options open as a side panel.

### Put it on your phone

[`install`](https://itsmemeworks.github.io/padel-riot/design/#s/install), web only

Three steps with the actual buttons drawn next to them, for the browser you’re in. An iPhone needs a device link afterwards, so it says that before you’re stuck.

States: [iPhone, Safari](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=iphone), [Android](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=android), [Chrome or Edge on a computer](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=desktop), [Safari on a Mac](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=mac), [Inside another app](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=inside), [Installed](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=done).

**Web.** InstallGuide.tsx and installPrompt.ts. Work out the browser and show only that guide. Use the browser’s own install prompt where there is one. Offer it once, after a first reply. When the apps are in the stores, phones should be offered those first.

**Movement.** Icon lands.

### Add this device

[`door/link`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink)

It shows the two devices and whose profile it is, and says what won’t happen: there won’t be two of you.

States: [Is this yours?](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=ask), [Without the name](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=plain), [Signing in](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=busy), [Used or run out](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=used), [Eight devices already](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=limit), [Done](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=done).

**Everywhere.** Showing the name and squad is new and needs the server to return them for a valid link. Until then use the plain version. Ten minutes, one use, eight devices. Works for one squad.

**Web.** PlayerLink.tsx and Devices.tsx. Take the link out of the address bar as soon as it’s read.

### Is this you?

[`recover`](https://itsmemeworks.github.io/padel-riot/design/#s/recover)

You see your own face and squad before anything happens, and the box says “This is my profile”. The iPhone asked players to confirm they owned the squad.

States: [A player](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=ask), [The organiser](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=organiser), [Checking](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=checking), [Old link](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=old), [Couldn’t check](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=offline), [Back in](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=done).

**Everywhere.** Check the link first and show the name and squad it returns. Say what gets signed out before the press. For the organiser, also say the invite and requests are cleared. Afterwards push saving the new link.

**Web.** SquadAccess.tsx. Keep today’s name and squad, change the words.

### Not signed in any more

[`door/ended`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended)

It says what happened as far as we know, what to do next, and which squads still work. An alert with only OK on it did none of that.

States: [Signed out](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended?state=out), [Request closed](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended?state=declined), [Request ran out](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended?state=expired).

**Everywhere.** Clear that squad’s saved data before showing this. The server doesn’t say who closed a request, so the words don’t guess. A joke would be wrong here.

**Web.** Root.tsx for a refused session, Waiting.tsx for requests.

### Your own server

[`host`](https://itsmemeworks.github.io/padel-riot/design/#s/host)

An empty court means it’s new. “Members only” means it isn’t. Both show the server’s address so you know where you are.

States: [New server](https://itsmemeworks.github.io/padel-riot/design/#s/host?state=fresh), [Already has a squad](https://itsmemeworks.github.io/padel-riot/design/#s/host?state=ready).

**Everywhere.** Pick the state from the server’s setup status. Never show the squad’s name to someone who hasn’t been let in.

**Web.** Hosting.tsx and Lobby.tsx on self-hosted builds.

**Movement.** Ball bounce.

### Setup code

[`host/code`](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode)

One hidden field and a sentence about where the code came from. Help for a lost code is split by how you installed it.

States: [Enter it](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=empty), [Wrong code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=wrong), [Lost the code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=lost), [Already used](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=used).

**Everywhere.** Hidden by default, with a Show it button. Never save it or put it in an address. Lost-code help is browser only.

**Web.** SetupCode.tsx.

### Server needs attention

[`host/trouble`](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble), web only

Each fault gets its own three steps. Players who land here are told it isn’t their job.

States: [No database](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=database), [Somebody else’s database](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=wrong), [Database not answering](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=unavailable), [No setup code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=missing).

**Web.** Hosting.tsx, from the server’s setup status. Never tell anyone to wipe a database. Check again re-reads the status without a full reload.

### Run it yourself

[`host/install`](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Finstall), web only

Two ways to do it, three steps each. You can practise the whole thing first.

States: [In the browser](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Finstall?state=browser), [On a computer](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Finstall?state=desktop).

**Web.** Hosting.tsx, HostUpdate.tsx and the installer page. The code is made in the browser, shown on press, and never sent anywhere. Warn before leaving if it hasn’t been saved. The website has its own page for this, at padelriot.app/#install: Cloud first, then your own server and Cloudflare side by side, four coached steps each. No court: that belongs to the squads we host. It lives in src/website/setup.

### Practice run

[`host/practice`](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice), web only

The practice uses the real screens with a strip saying it isn’t real, so there’s nothing new to learn when you do it properly.

States: [1. Name it](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=name), [2. Save the link](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=key), [3. Send an invite](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=invite), [4. Somebody asks](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=knock), [Let them in](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=in).

**Web.** Reuse the live components with made-up data. Nothing is saved or sent. The strip stays on every step.

**Movement.** Hop on.

### Who can see what

[`door/about`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fabout)

Three plain answers first: your squad, someone with an invite, everybody else. The full policy is one press away.

States: [Padel Riot Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fabout?state=cloud), [Your own server](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fabout?state=host).

**Everywhere.** These three lines are the promise, so they must match the server’s rules. On your own server, link to whoever runs it instead of our policies.

**Web.** Safety.tsx and the privacy page. Works without JavaScript.

### Help without signing in

[`door/help`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp)

Asking and reading the answer are on one page. The private code gets its own screen, because losing it means losing the answer.

States: [Ask something](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=new), [Sent](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=sent), [See the answer](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=look), [Code doesn’t work](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=bad), [The answer](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=reply).

**Everywhere.** Cloud only. No email address anywhere. The code stays hidden and copies in one press. Ask before leaving if it hasn’t been copied.

**Web.** The help page and server cases. Clear the code from the page when it’s closed.

### Delete my profile, from outside

[`door/delete`](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fdelete), web only

The quick way comes first, for people who can still get in. What goes and what stays is listed before you ask.

States: [Ask us](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fdelete?state=ask), [Asked](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fdelete?state=sent).

**Web.** The deletion page. It creates a help case with this topic and gives a private code. Sending it deletes nothing, and both screens say so. This is the address to give the app stores.

## Before the first match

### Who do you play with? (New)

[`first/mates`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates)

The first thing you do is about your mates, not a settings form. Their names land on your court as you type, in chalk, and everything after this uses them.

States: [Nobody yet](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates?state=empty), [Two names down](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates?state=typing), [That’s a four](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates?state=three), [Five of you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates?state=five).

**Everywhere.** Chalk names live on this device only, under this squad. Never send them, log them or turn them into profiles. Drop a chalk name when somebody whose court name or first name matches joins, ignoring case and accents; if none matches, take the next free place. Clear the rest after the first agreed result. Comes straight after the squad is created. Three names switch the button on; Skip goes to the invite.

**Web.** localStorage, keyed by squad. Enter moves to the next field.

**Movement.** Drop.

### A pretend night (New)

[`first/taste`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste)

You feel the whole app in about thirty seconds, with your own mates’ names, before a single one has joined. The last screen takes the colour back out of them, and that’s the reason to press invite.

States: [Four of you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=four), [Five of you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=five), [Somebody sits](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=rest), [The teams](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=teams), [You decide who wins](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=score), [You won](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=won), [You didn’t](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=lost), [What it does to the table](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=table), [None of that happened](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=end), [While you wait to be let in](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=guest).

**Everywhere.** On court, names are six letters at most, the same as a court name, so they always fit. All local. It never calls the server, the draw, stats or badges, and “Pretend” stays on screen throughout. The draw always puts you with the first name. Won and lost both lead to a table. Reuse the real parts, not copies: court, coins, ball rain, table row. A person waiting for approval sees only their own name, the organiser’s, and faces the invite already showed them; the other two are made up. Can be left at any moment and replayed from Home.

**Web.** Escape leaves. Focus moves to the headline on every step.

**Movement.** Drop, Ball rain.

### Get them in

[`first/send`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsend)

The hardest part of an invite is what to say with it. Pick a tone and it’s written.

States: [Cheeky](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsend?state=cheeky), [Straight](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsend?state=straight), [With a night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsend?state=night), [Did it go?](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsend?state=sent).

**Everywhere.** Makes the invite if there isn’t a live one, then opens the share sheet with the words and the link. Organiser only. We can’t know whether it was sent, so ask, and never claim that somebody has seen it. The link never appears on screen in full.

**Web.** navigator.share on phones, copy on desktop.

### Home, before the first match

[`first/home`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome)

There’s always one headline and one obvious button, and they change the moment something happens. The five steps underneath show how close you are. A new player gets the same page with their own job on it, not the organiser’s.

States: [Three in chalk](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=alone), [Skipped the names](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=blank), [Invite sent](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=sent), [A day later, nobody](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=stuck), [First one knocks](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=gate), [Two in](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=two), [Four in, no night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=four), [Waiting on answers](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=asking), [A night works](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=works), [It’s booked](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=booked), [First match day](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=tonight), [It’s finished](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=score), [Player: a match needs you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-on), [Player: pick your nights](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-poll), [Player: nothing booked](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-nothing), [Player: not four yet](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-short), [Player: joined an old squad](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-busy), [Player: in for Thursday](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-said).

**Everywhere.** Pick the state from real data, in this order: a finished match with no score, today’s match, a booking, a poll slot with four, an open poll, four or more players, someone waiting, an invite sent, nobody. Use it until this person has one agreed result, then the normal Home takes over. “Joined an old squad” is for someone new where others have results. Only the organiser sees invite buttons. Anyone can ask about nights or add a court. “A day later” shows 24 hours after an invite was made with nobody in; it’s a screen, not an alert. The five steps are worked out each time, not stored. No streaks, ranks or percentages for somebody who hasn’t played.

**Web.** Replaces FirstMatch in Home, Matches and Stats.

**Movement.** Drop.

### Book it at your club (New)

[`first/book`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbook)

We don’t book courts, and this is where people leave the app. So it says what to ask for, and it’s waiting with the right question when they come back.

States: [Before you go](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbook?state=how), [Back from booking](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbook?state=back), [Nothing was free](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbook?state=full).

**Everywhere.** Never suggest we book or pay. “Back from booking” appears once when the app returns to the front within an hour of pressing “Going to book it now”; keep that time on the device. Only read the clipboard when they press Paste. “Go for” offers the next best slot from the poll, and a slot still needs four free to become a booking from the poll, so with three the court is added as an ordinary booking.

### Matches, before the first

[`first/matches`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches)

An empty list becomes a chalk ticket with the gaps showing. You can see what a match needs, and fill any part first.

States: [Nothing yet](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches?state=none), [Nearly one](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches?state=asking), [Results](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches?state=results), [Player: needs your nights](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches?state=player).

**Everywhere.** Old scores can only be brought in by the organiser, or by anyone if the squad allows it, and need four people who’ve joined. Hide that row until then.

### The Cup, before there are four

[`first/cup`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fcup)

It says how many more you need, and lets you play a pretend one now.

States: [Organiser](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fcup?state=two), [Player](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fcup?state=member).

**Everywhere.** A Cup needs four players. From four, use the normal “before there is one” page. The count is four minus the people who’ve joined.

### Stats, before the first result

[`first/stats`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats)

The race is the best thing in Stats, so you get to watch one with your own names instead of a grid of A, B, C and D.

States: [All square](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=level), [A pretend season](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=pretend), [When it stops](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=after), [New in an old squad](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=mine), [Player](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=player).

**Everywhere.** The pretend season is seven fixed rows of numbers, stored in the app. Label it for as long as it’s on screen and put everybody back to level afterwards. Never mix it with real figures, sharing or export.

### Squad, before they join

[`first/squad`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad)

You can see who’s missing by name, which is a better nudge than a number.

States: [Only you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=alone), [Jay’s in](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=two), [Four of you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=four), [Player](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=player), [Player, two of you](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=short).

**Everywhere.** Chalk names live on this device only, under this squad. Never send them, log them or turn them into profiles. Drop a chalk name when somebody whose court name or first name matches joins, ignoring case and accents; if none matches, take the next free place. Clear the rest after the first agreed result.

### Badges, before the first

[`first/badges`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbadges)

It shows four you could win on your first night, not a wall of 70 locks.

**Everywhere.** These four all have a goal of one in badges.ts: First serve, Off the mark, Never say die and Daylight robbery. Only the first is certain.

### The first result (New)

[`first/result`](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fresult)

The first agreed score is the moment it becomes a real league. Chalk goes solid, you get a badge, and the biggest button is next week.

States: [You won](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fresult?state=won), [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fresult?state=lost).

**Everywhere.** Once per person, after the normal result screen, the first time an agreed result includes them. Others in the squad see the normal one. “Same time next week” copies the weekday and time, never the court or link. Don’t show it if old scores were brought in first.

**Movement.** Ball rain.

## Home

### Home

[`home`](https://itsmemeworks.github.io/padel-riot/design/#s/home)

Home is the next game, and the one button under it does the next thing. Everything else anyone is waiting on you for sits below in one list that always looks the same, and most of it can be answered without leaving the page.

States: [You haven’t replied](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=open), [Four are in](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=in), [Five for four places](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=five), [Teams are out](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=teams), [Match day](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=tonight), [It’s finished](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=score), [Agree the score](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=check), [You won](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=won), [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=lost), [Nothing booked](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=quiet), [Several things waiting](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=busy), [Somebody’s asking which nights](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=asking), [A night works for four](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=works), [The Cup’s been won](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=champion), [Nothing to do today](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=between), [No signal](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=offline), [Catching up](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=lag), [Demo](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=demo), [Large text](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=large), [Phone on its side](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=sideways).

**Everywhere.** Hero: pick one state from the match record, in this order: score to agree, score missing, match day, teams out, a Cup just won, more than four in, four in, no reply from you, a night four can do, a poll you haven’t answered, no match. A finished Cup leads for a week or until the next match is booked. While a draw’s still sealed for this person, say the teams are out and never who’s with who. Your turn list: one component on every platform. Sort by deadline first (score review, reserve offer), then things that block somebody else (join request), then replies and polls, newest first, then setup. Never show the hero’s own job twice. Replies are yes or no: the server has no maybe. League arrows compare two saved rankings, so say over how many matches. Between games, choose one true, level or lopsided pair from the head-to-head record and change it daily. No provisional rank (under 5 matches) and no zero counters in a new squad. Unread counts live on the bell; tab counts are only for things that need you.

**Web.** Home.tsx: one YourTurn component replaces the approval card, score strip, join banner and reply buttons. Desktop: sidebar, content in two columns, chat as a third pane from 1,180 px. Keys 1 to 5 change tab. Keep scroll position per tab in history state.

**Movement.** Drop in, Say yes, Paint the score.

## Finding a night

### Who’s next for a rest

[`nights/rotation`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Frotation)

The old list showed a count and left you to work it out. This one is in the order the draw will use, says who is next, and explains a tie in one sentence.

**Everywhere.** Same order as shared/rotation.ts: most matches since a rest first, then who rested longest ago, then most played. Mark who is in for the next match. A “can’t” is never a rest, and a match somebody missed doesn’t count, so never write it as “in a row”. When a Cup’s on, its equal turns come first. If that changes who rests, say so in one line, like “Alba joined after the Cup started”. Never “due a rest” for somebody on 0.

**Web.** Route-backed side sheet. Focus moves to the title and returns to the panel that opened it.

### Matches: coming up

[`matches`](https://itsmemeworks.github.io/padel-riot/design/#s/matches)

Every night is a ticket, and the colour says where it’s up to: orange looking for a date, lilac taking replies, pink too many of you, violet Cup, lime a score to agree. You can answer from the ticket.

States: [Four nights on the go](https://itsmemeworks.github.io/padel-riot/design/#s/matches?state=open), [One to settle](https://itsmemeworks.github.io/padel-riot/design/#s/matches?state=busy).

**Everywhere.** Order: scores to settle, then by date. One ticket component for a poll, a single question, a booking and a Cup night. Colour comes from status and always travels with words. Yes and no work from the ticket.

**Web.** Home.tsx CalendarPage: tickets on the left, the chosen night on the right from 1,180 px. Arrow keys move through tickets, Enter opens.

### Matches: results

[`matches/results`](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults)

Results start near the top instead of below four menus. Five fit on a phone screen, grouped by month, with the winners in bold and your own win or loss at the end of the line.

States: [Everything](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=all), [The ones you won](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=won), [One still to agree](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=review), [Nothing found](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=nothing), [Fetching more](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=older).

**Everywhere.** Chips cover the common questions. Everything else is in the filter sheet, with a count on its button. Months are headings that stick. Load the next 24 on scroll, with the button as the visible fallback. Come back to the same row and filters. Mark brought-in results in the detail, not the list.

**Web.** history.ts and Home.tsx. Filters go in the URL. / jumps to search, up and down move the selection, and the result opens beside the list.

### Find a match

[`nights/filter`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Ffilter)

Four dropdowns became one sheet, with faces for people and the number of matches on the button before you press it.

**Everywhere.** The count updates as you choose. Two or more people means matches with all of them. Clear puts everything back.

**Web.** Side sheet on wide screens. Same query parameters as the page.

### Find a night

[`poll/new`](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew)

Two presses from Home: Find a night, Ask everyone. Seven days are already chosen, and you can slide across the calendar for anything else.

States: [Next seven days](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=week), [With your times](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=mine), [Just today](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=today), [Somebody’s already asking](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=same), [Eight polls open](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=full), [Asked](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=sent).

**Everywhere.** Default tomorrow to seven days on. Range 1 to 31 days, never in the past. More than a week shows one week at a time in the grid below. Check for a duplicate range and the limit of eight open polls (range polls and single questions together) as the dates change, before anything is sent. Your own times are optional and sent with the poll. Two choices never cover the same dates. If they would, keep the first and leave the other out.

**Web.** NewPoll in FindGame.tsx. Arrow keys move, Shift with arrows extends the range.

**Movement.** Drop in.

### The poll

[`poll`](https://itsmemeworks.github.io/padel-riot/design/#s/poll)

Every time is a small court with four places, and your friends are already standing in theirs, so you can see that Tuesday needs one more before you’ve pressed anything. Slide your thumb and your face drops in. On a big screen the whole squad is on one grid and the piles rise over the net.

States: [When are you free?](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=paint), [You make it four](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=painted), [Sent](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=saved), [None of these work](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=none), [Best times](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=best), [Nobody at four yet](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=short), [Changed on another phone](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=stale), [Closed](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=closed).

**Everywhere.** Three different answers, never merged: no reply, some times, none of these work. Painting changes nothing on the server until Send, and the headline updates from your unsent times plus everyone’s saved ones, so say “send it”. First cell touched sets add or rub out for the whole sweep. Press a day or a part of the day for all of it. Rank by count, then times that include you, then date. A stale save is refused: show the newest answer and keep the page. The author is told once, when a time first reaches four.

**Web.** FindGame.tsx. Pointer events with touch-action none on the grid. From 1,100 px show the squad grid: role grid, one tab stop, arrows move, Space paints, Shift with an arrow sweeps, E evenings, W weekend. Below that, the phone grid with best times beside it from 760 px.

**Movement.** Drop in, Hop, Ball lands.

### The night that won

[`poll/book`](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook)

The day and the place are already filled in, so it’s one time and one press. If the time drifts out of the evening people voted for, it says so there and then.

States: [Ready to send](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=ready), [Not the evening](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=wrong), [Already added](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=clash), [Sending](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=sending).

**Everywhere.** Only the author or organiser. Only a time with four or more, on that date and in that part of the day. Suggest 09:00, 14:00 or 19:00, then the time last used at that venue. The tick is required. Saving closes the poll and asks for fresh replies.

**Web.** WindowBooking in Booking.tsx. Up and down change the time by 30 minutes.

### Close a poll

[`poll/close`](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fclose)

Says how many answers go with it, and that nothing gets booked.

**Everywhere.** Author or organiser only.

**Web.** Decision.tsx. Focus starts on Keep it open.

### Ask about one time

[`ask/new`](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fnew)

The question you’re about to send is the headline, and it changes as you pick.

**Everywhere.** One future time, no court. I can is off to start. If chosen, send a separate yes after creating the question. If the reply fails, keep the question and offer to retry just the reply. It closes itself at the start time. Counts towards the eight open polls.

**Web.** ask route in Booking.tsx.

### Who’s free?

[`ask`](https://itsmemeworks.github.io/padel-riot/design/#s/ask)

The people who can are standing on the court, and the gaps are the point. Same picture as a real match, so it’s obvious what’s missing.

States: [Zoe’s asking](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=open), [Four can](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=four), [You asked and can play](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=yours), [Asked without a reply](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=sent), [It passed](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=gone).

**Everywhere.** Yes or no, changeable until the start. Show who hasn’t said separately from who can’t. Only explicit replies count, including the author’s. The author and organiser can add a real booking with any number of replies. At four, We’ve booked it becomes the main action. Reaching four does not lock or book anything.

**Web.** Availability.tsx.

**Movement.** Drop in.

### Turn it into a booking

[`ask/book`](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fbook)

It keeps the day and time you asked about and only wants the court.

**Everywhere.** Author or organiser. The time can shift, but everyone is asked again whatever happens. Tick required.

**Web.** Booking.tsx with the question’s id.

### Close the question

[`ask/close`](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fclose)

Same dialog as a poll: what goes, and what doesn’t happen.

**Everywhere.** Author or organiser only. No booking and no change to rotation.

### Add a Cup night

[`nights/cup`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup)

Shows how many of their four each person has played, so the organiser can see why a line-up counts or doesn’t.

States: [A new one](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup?state=new), [Moving one](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup?state=move), [It can’t count](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup?state=friendly).

**Everywhere.** The organiser sees the shortcut. Book as usual on one court. It counts only when an eligible four is picked for the Cup. The organiser, booker or anyone who is in can do that. Only the organiser can move a Cup night. Moving it keeps its draw. Show confirmed appearances separately from places held by a draw. If a fair four is impossible, offer a friendly or a return to match replies. Only the player can change their own reply.

**Web.** CupDecisions.tsx and Booking.tsx.

### Same time next week

[`nights/again`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fagain)

One press from the result. The ticket shows what carries over and leaves the court blank, because it does.

**Everywhere.** From a confirmed result. Copies weekday, time, length and venue. Never the court, link, replies or teams. Runs the duplicate check.

**Web.** Booking.tsx from Match.tsx.

**Movement.** Ticket lands.

### Add a past result

[`nights/past`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fpast), web only

Put four people on a court instead of filling in four dropdowns.

States: [Who played](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fpast?state=who), [The score](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fpast?state=score).

**Everywhere.** Organiser, or anyone if the organiser allows it. Four different current players. It’s confirmed at once.

**Web.** MatchLineup.tsx and Booking.tsx. Reuse the score editor’s checks.

### Bring in old results

[`nights/import`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport), web only

Problems are fixed on the row they’re on. Before, one bad score meant editing the text and starting again.

States: [Start](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=start), [Two to fix](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=check), [Ready](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=ready), [Wrong kind of file](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=unreadable), [Passes missing](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=cover), [Done](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=done).

**Everywhere.** Up to 100 rows. Nothing is saved until the last button. A repeat is skipped and shown. Imports can affect the rest order, never past Cups. Show a coverage count only where supplied, never expose individual passes.

**Web.** HistoryPage in Booking.tsx, with shared/csv.ts. New: return every row error at once with its row number, and offer the closest nickname.

### After your first yes

[`nights/replied`](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Freplied), web only

One question at a time, once, straight after you’ve said yes. The browser only asks for permission if you press the button.

States: [Alerts](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Freplied?state=alerts), [A catchphrase](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Freplied?state=phrase), [Home screen on iPhone](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Freplied?state=iphone), [Home screen on Android](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Freplied?state=android).

**Everywhere.** Shown once per device after the first reply. Not now is remembered.

**Web.** AfterReply.tsx. Detect the browser and show only its steps. Use the install prompt on Android when Chrome offers it.

## The match and the draws

### Add a booking

[`match/new`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew)

Paste is the big button, not a folded panel. The words it understood light up, and each one lands on the ticket in the same colour, so checking takes a second. Two presses when the message is a good one.

States: [Start](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=start), [Read from a message](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=read), [The club isn’t named](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=guess), [The day doesn’t match](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=odd), [Only a link](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=link), [Typed in](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=typed), [Two courts](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=two), [Already added](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=clash), [It’s in the past](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=past), [Leaving halfway](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=leaving), [Everyone’s asked](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=saved).

**Everywhere.** Use shared/import.ts and return the matched ranges with the values, so the highlight is exact. New: compare the weekday with the date and ask when they disagree. Names in the text are crossed out and never become replies. A bare link only fills the link. Year is assumed to be the next one that fits. Duplicate means the same reference, or same start, place and court. At the same time and club, explain how to give each court a different name. If the first booking has no court, name that one first. A squad with room for eight can add two differently named courts early. Eight yeses are needed to pick teams. Friendlies only. Only mark what’s really in the message. Anything filled in from your usual place says “Our guess” and needs a yes before it’s sent. Never offer the same place and court twice.

**Web.** Booking.tsx. Cmd or Ctrl V anywhere on the page fills it. Firefox without clipboard access gets a focused text box.

**Movement.** Ticket lands.

### Read a screenshot

[`match/shot`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fshot), iOS and Android only

It shows what it found in your own picture, then says plainly which part it guessed.

States: [Reading](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fshot?state=reading), [Read](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fshot?state=read), [Couldn’t read it](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fshot?state=lost).

**Everywhere.** On the device only, and the picture isn’t kept. One clear time range or nothing. Year and place always need a check. The system photo picker comes first and needs no permission.

### A calendar file

[`match/file`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Ffile), web only

Each refusal says what was in the file and what to do instead.

States: [One booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Ffile?state=read), [Too many events](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Ffile?state=many), [Too big](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Ffile?state=big).

**Everywhere.** One event, up to 250 KB. A copy, never a subscription.

**Web.** Booking.tsx. Accept a drop anywhere on the page as well as the file button.

### Day and time

[`match/when`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fwhen)

The clock changes are explained in words somebody would use, with the two real choices.

States: [Pick](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fwhen?state=pick), [A time that doesn’t exist](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fwhen?state=gap), [A time that happens twice](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fwhen?state=twice).

**Everywhere.** Times are in the squad’s zone. Store the offset the person picked. Nothing earlier than now, except in a past result.

**Web.** TimeZone.tsx. Native date and time inputs stay underneath for keyboards and screen readers.

### Change a booking

[`match/edit`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit)

Moving a match wipes everyone’s replies. That used to be a surprise. Now you see the faces and the number before you press.

States: [Open](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=edit), [A new time](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=moved), [Court’s taken](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=clash), [Fixed time, editable details](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=locked).

**Everywhere.** Organiser or booker before the start. Locking the four fixes the start, but place, court and link can still change on a single booking. Only moving the start clears replies. A Cup move stays with the organiser and keeps its draw.

**Web.** Booking.tsx in edit mode.

### Cancel a match

[`match/cancel`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fcancel)

The dangerous button is red, not lime, and it says the court still needs cancelling with the club.

**Everywhere.** Organiser, or whoever added it before the four are picked and with no score. Cup nights: organiser only.

**Web.** Decision.tsx.

### The match

[`match`](https://itsmemeworks.github.io/padel-riot/design/#s/match)

The page is now the court with your friends on it, and it changes as the night does. Before, it was a list of closed drawers with no faces, so nobody could see who was playing without opening one.

States: [Five for four places](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=five), [Can you play?](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=open), [Four in](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=in), [Four picked, no teams yet](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=four), [Teams are out, not watched yet](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=sealed), [Teams are out](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=teams), [Teams, from the bench](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=bench), [Someone dropped out](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=vacancy), [A reserve stepped in](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=changed), [On court](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=playing), [Fewer than four said yes](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=forgot), [The day after](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=over), [Two courts](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=two), [Social eight](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=social), [No connection](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=offline), [Called off](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=gone).

**Everywhere.** One headline, one court, one button, all from the match’s stage: replies, picked, teams, start time, score. Order after that: last chat message, what’s riding on it, reactions. Stand the four abreast on the net until teams exist, so nobody reads sides into it. The lines about streaks, head to head, league gap and Cup come from the record already sent with the squad; leave out any that aren’t true tonight. “Sealed” shows once per person per draw, saved on the device. Phones have Court, Chat and Details. Put chat beside the court from 768 px on the web, from 768 pt on iPad and in the expanded Android width class. Use tabs in smaller windows and for accessibility sizes that need the space. A sealed draw stays sealed everywhere until this person’s watched it or skipped it: here, on Home, in the Cup, in chat, in the inbox and on the lock screen.

**Web.** Match.tsx. Split into Court, Thread and Details. The court is a picture with buttons on top, sized with container queries. The chat pane is an aside with its own scroll.

**Movement.** Hop, Drop in.

### Match details

[`match/details`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fdetails)

Who’s in, who’s out and who’s gone quiet, with faces. The number on the right is matches since a rest, so the sit-out never comes as a surprise.

States: [Before the pick](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fdetails?state=five), [Waiting on replies](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fdetails?state=open), [Teams are out](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fdetails?state=teams), [Someone dropped out](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fdetails?state=vacancy).

**Everywhere.** Order: in, out, quiet. Matches since a rest is the rotation count the draw already uses. Nudge appears for the organiser only. On tablets and computers this isn’t a tab, it’s a column under the court.

**Web.** Match.tsx, second column.

### More for this match

[`match/more`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fmore)

The rare jobs live in one menu, with the two that can’t be undone at the bottom.

States: [Organiser](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fmore?state=organiser), [Player](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fmore?state=player).

**Web.** Existing menu component in Match.tsx.

### Give up my place

[`match/leave`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fleave)

It says who gets the place, by name, and that coming back means the end of the queue. The browser has this now; both apps need it.

States: [First reserve goes straight in](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fleave?state=next), [Reserves get asked](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fleave?state=asked), [Nobody in reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fleave?state=nobody).

**Everywhere.** The wording follows the reserve rule locked with the four and whether anyone’s in reserve. An automatic replacement takes the same place. Timed reserves must opt in and accept before the cutoff. The other players stay where they are. Score calls are cleared.

**Web.** Match.tsx. Keep the route, change the words.

### Give them a nudge

[`match/nudge`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnudge)

You see exactly who it’s for and what it says before you send it. The app never messages them itself, and now says so.

States: [Ready to send](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnudge?state=ready), [Copied](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnudge?state=copied).

**Everywhere.** Names everyone with no reply. The message and link come from the server as now.

**Web.** navigator.share, with Copy as the fallback.

**Movement.** Toast.

### Where and when

[`match/booking`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fbooking)

Everything you need in the car park: time, court, who booked it, and the club’s own app one press away.

States: [One court](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fbooking?state=one), [Two courts](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fbooking?state=two).

**Everywhere.** Venue opens the maps app. The link opens only if the server accepted its address.

**Web.** The existing .ics download.

### Call off a match or remove a result

[`match/calloff`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fcalloff)

It names what disappears. For a result, that’s the table, streaks and badges being worked out again, which the old wording left out.

States: [A Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fcalloff?state=cup), [A friendly](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fcalloff?state=match), [A finished result](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fcalloff?state=result).

**Everywhere.** Organiser. Whoever booked it can also cancel before the four are picked. The nights section has the same dialog for a booking with no replies.

**Web.** Match.tsx and Decision.tsx. Red button, cancel gets focus.

### React to the match

[`match/react`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freact)

Reactions took up more of the screen than the match did. Now they’re one small row with faces, and the picker opens when you want it.

States: [Pick one](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freact?state=pick), [You already did](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freact?state=mine), [Who said what](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freact?state=who).

**Everywhere.** One per person per match. The squad’s own phrases sit next to the emoji. Names for match reactions are already sent to the browser; both apps only get a count, so add a player ID to each one (no new permission).

**Web.** ThreadTools.tsx. Names are a press, not a hover.

### Who sits out?

[`draw/pick`](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick)

You can see the reason before you press: one bar per match since a rest, and the longest one sits down. It’s one pick, and the button says who it rests.

States: [Fair turns](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=turns), [Random](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=random), [Sure about random?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=confirm), [Exactly four](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=four), [Social eight](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=social), [Two courts](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=two), [Just a friendly](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=friendly), [The Cup decides](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=cup), [It can’t count for the Cup](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=blocked), [Locking it](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=sending), [Someone got there first](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=beaten), [The signal dropped](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=unsure), [You’re not in, so you can’t pick](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=member).

**Everywhere.** Bars are the rotation count the server already uses. Show the actual number of people, places and courts everywhere: two courts say eight places and Social eight says 14 games, 7 each. Fair turns doesn’t need a second confirmation because the outcome is on the button. Random does. A Cup’s equal games come before turns. When that changes who rests, give the reason above the list. On success the draw starts from the server’s time. If someone else locked it first, say who and offer to watch theirs.

**Web.** MatchLineup.tsx. Side sheet from tablet up.

### If someone drops out

[`draw/rules`](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frules)

Two choices in plain words. The cut-off and the time limits only turn up if you pick the one that uses them.

States: [First reserve goes in](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frules?state=straight), [Ask in turn](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frules?state=ask).

**Everywhere.** Locks with the four. Cut-off is 0, 30 or 60 minutes. Turn length is 1 h, 30 min or 5 min by how much time is left, paused 22:00 to 08:00 UK time. Two courts always go straight in.

**Web.** MatchLineup.tsx.

### The sit-out draw

[`draw/rest`](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest)

The ring everyone likes stays. Safe people now fly onto a real court, with their run of matches on their name, so the room can see it’s fair while it’s happening. It ends on Liv with a proper face and a bench, and the other four stand in a line, because the teams aren’t picked yet.

States: [Plays through](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=live), [Three, two, one](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=count), [Four places left](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=ring), [Finn’s safe](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=safe), [Jay or Liv?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=last), [Liv sits out](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=end), [Paused](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=paused), [Opened partway through](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=joined), [Watching it later](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=later), [On Liv’s phone](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=liv), [Drawn at random](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=random), [Two courts, nine people](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=two), [Two courts, settled](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=two-end), [Reduced motion](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=still).

**Everywhere.** Total 7.65 s from the server’s draw time, 2.31 s of it the count. The build measured on an iPhone took 8.2 s from press to result with about 2.8 s of countdown; the difference is the request and the opening animation, so start the show underneath the request and don’t animate the controls in. CHOREOGRAPHY. 0 ms: lights at 20 percent, “3” scales 1.5 to 1 (380 ms, 0.2 0.9 0.3 1), heavy tap, low thud. Faces drop into the ring one by one, 0.08 s then 1.3 s shared between them. 770 ms: “2”, lights 45 percent, tap, thud. 1540 ms: “1”, lights 70 percent, tap, thud. 2310 ms: lights full, places left painted on court, a ring runs round the undecided every 113 ms, light tick each. 3300, 4140, 4960 ms: that person flies from the ring to the net (520 ms, 0.22 1 0.36 1, 90 px arc), medium tap, landing note, number on court drops by one. 5460 ms: court lifts, the last two grow side by side (360 ms), the ring flicks between them every 151 ms and then every 280 ms after 1.1 s. 6835 ms: ticks stop, half a second of nothing, a rising note. 7650 ms: the safe one flies to the line, the other drops onto the bench (520 ms), success haptic, two-note finish, the button appears. ORDER. Fair turns: shortest run lands first. Random: the server’s order, no numbers shown. Two courts: three, two, two, then the last. WHO SEES WHAT. Whoever locks it: straight into the show. Anyone with the match open: joins at the server’s clock, partway if they’re late. Anyone later: the match page says it’s done and offers Watch the draw or Just tell me, once. After that it’s in Pick history. CONTROLS. Close, sound, pause and skip work from the first frame. Skip goes to the result. A replay is the same draw. Sound is off until turned on. Reduced motion shows the result straight away, no count. Screen readers hear the start and the result, not every tick.

**Web.** Theatre.tsx. Keep the ring and the timings. Transforms only, on one requestAnimationFrame clock. sound.ts. navigator.vibrate where it exists.

**Movement.** Lights down, Sit-out draw.

### Who’s with who?

[`draw/pairs`](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs)

There are only ever three ways to split four people, so it shows all three. Picking your own means dragging a face onto a face, or pressing two. Close game shows its working in wins, not a hidden score.

States: [Draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=draw), [Sure?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=confirm), [Close game](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=close), [Close game, not enough form](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=new), [You pick](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=pick), [You pick, after a swap](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=swapped), [After a reserve steps in](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=again), [Not yours to pick](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=watching).

**Everywhere.** Anyone on court can do this, and the organiser. Close game: wins from everyone’s last ten, plus games together. If anyone has fewer than five, it goes to the pairs who’ve played together least and says so. The server decides; the numbers on screen must be the ones it saved with the pick.

**Web.** MatchLineup.tsx. Pointer events with a 6 px threshold, Enter or Space to pick up and swap.

### The team draw

[`draw/teams`](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams)

The net is the drama. The last two people jump back and forth across it, slower each time, hang there, and land. The answer is a place on court, and your side is always the near one.

States: [Plays through](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=live), [Three, two, one](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=count), [You’re in](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=first), [Finn or Zoe?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=swap), [Wait for it](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=hold), [You’re with Finn](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=end), [Watching it later](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=later), [On Liv’s phone](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=liv), [After Close game](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=close), [Reduced motion](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=still).

**Everywhere.** Total 7.05 s from the server’s draw time, 2.31 s of it the count. Measured today: 7.6 s from press to result. CHOREOGRAPHY. 0, 770, 1540 ms: the same three beats as the sit-out, over a clay court, with the four standing in the line they ended on. 3480 ms: the first person flies to the near left (480 ms, 0.22 1 0.36 1, 120 px arc), medium tap, landing note. 4730 ms: the second flies to the far side, tap, note. 4900 ms: the last two swap sides of the net, 150 ms apart at first and longer each time, a tick per swap, notes climbing. 6280 ms: both stop above the net and grow by a third, ticks stop, rising note, no haptic. 7050 ms: both drop together (480 ms, 130 px arc), heavy tap then success, two-note finish, the headline says who you’re with. WHO SEES WHAT. The viewer’s side is always near, so two phones side by side are mirrored but land people at the same moment. The reserve sees both pairs by name. Your first button is the chat, because that’s what everyone does next. You pick skips this show: there’s nothing to reveal. Controls, late joiners, replays, sound and reduced motion work as in the sit-out.

**Web.** Theatre.tsx. Transforms only.

**Movement.** Lights down, Team draw.

### Pick history

[`match/picks`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks)

If anyone thinks it was a fix, this is where they look. Who, how, when and why in a sentence, with the same bars as the pick, and the show one press away.

States: [What happened](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=list), [The sit-out record](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=record), [The team draw record](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=teams), [A Close game record](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=close), [After a reserve stepped in](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=replaced), [Checking the signature](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=checking), [Couldn’t check it](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=bad), [Sample squad](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=sample), [Nothing yet](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=empty).

**Everywhere.** Reads the saved pick, never works it out again. Say a signature shows whether a record was edited and nothing more. No button here draws anything.

**Web.** MatchAudit.tsx. The download stays in the browser only.

### In reserve

[`match/reserve`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve)

One question, one clock. Overnight it stops, and it says so, because losing a place in your sleep would be a rotten way to find out.

States: [Your turn](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=turn), [Your turn, overnight](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=paused), [Open to everyone in reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=shared), [You missed it](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=missed), [Someone else took it](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=filled), [Past the cut-off](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=late), [Want to be on call?](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=join), [You’re on call](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=joined), [The organiser’s view](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=watch), [Nobody in reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=none).

**Everywhere.** The clock counts to the server’s deadline. Turns are 1 h, 30 min or 5 min, stopped from 22:00 to 08:00. Saying no is final for that vacancy, missing a turn isn’t. Never show an offer to someone who’s already playing. Count in squad time. A shared offer or a cutoff before the clock restarts still ends at the real cutoff. This is one of the few things that sends a push.

**Web.** Reserve.tsx.

### Someone can’t play

[`match/swap`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap)

It’s used in a car park with one hand, so it’s three presses: who, why, ask. Nothing changes until the reserve says yes.

States: [Who and why](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=form), [Waiting for Liv](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=waiting), [On Liv’s phone](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=asked), [Liv didn’t answer](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=expired), [Everyone else’s view](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=others), [Liv’s on](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=done).

**Everywhere.** After the start, before the end, teams set, no score, one per match. The named reserve has ten minutes. The named reserve takes the same spot. The other players keep their places and the score calls are cleared.

**Web.** MatchLineup.tsx.

### Who played?

[`match/played`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fplayed)

Press faces onto a court instead of filling in four dropdowns. It’s orange because something’s missing.

States: [One still to find](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fplayed?state=three), [Four on court](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fplayed?state=full), [Sure?](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fplayed?state=sure).

**Everywhere.** Organiser only, after the start. With too few replies, record a friendly for four or eight. For a vacancy, retain the other players, any locked pairs and the Cup rules. Use existing members only. If the organiser is off court, a player adds the score.

**Web.** MatchLineup.tsx.

## Chat

### Match chat

[`match/chat`](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat)

It’s a chat now, not a form. One press from the match, the box is always at the bottom, and what you’ve typed is still there when you come back. The iPhone app used to bin it if you swiped the page away.

States: [Before the match](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=busy), [Just after the draw](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=teams), [Nobody’s said anything](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=empty), [Replying](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=reply), [Too long](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=long), [Your message is still here](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=draft), [It didn’t send](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=failed), [No connection](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=offline), [New ones below](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=scrolled), [The day after](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=excuse), [A quoted message has gone](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=removed), [Muted](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=muted), [Switched off, organiser](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=off), [Switched off, player](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=offMember), [You can’t post](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=paused).

**Everywhere.** Up to 60 messages, 300 characters, oldest first, opened at the first unread. Keep the draft per match on the device until it’s sent. A press on a message opens its actions; a swipe right replies. The seen coins sit under the last message each person has read. Reactions carry their owners’ faces. No typing dots, no online dots, no push. Announce new messages politely to screen readers (C4).

**Web.** MatchThread.tsx and ChatEntry.tsx. role="log", draft in localStorage by match. Beside the court from tablet up.

**Movement.** Drop in.

### Message actions

[`chat/actions`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions)

Reactions first, because that’s what nearly everyone wants. Taking something down is last and red.

States: [Someone else’s, you organise](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions?state=organiser), [Someone else’s, you play](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions?state=player), [You’ve reacted](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions?state=picked), [Your own](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions?state=mine), [An excuse](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions?state=excuse).

**Everywhere.** Pressing or holding a message opens it. Organisers see Remove, players see Report. The reaction row is the five quick ones, your squad’s phrases, then any emoji; the old text box for that is gone.

**Web.** ThreadTools.tsx. Menu beside the message with a mouse, sheet on a phone.

### Who reacted

[`chat/reacted`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Freacted)

On a phone browser you couldn’t find out who’d reacted, because it only showed on hover.

**Everywhere.** The player for each reaction is already in the message on every platform.

**Web.** ThreadTools.tsx. Press, not hover.

### Squad phrases (Proposed: don’t build it yet)

[`chat/phrases`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fphrases)

Everyone has a two-word phrase and hardly any way to use it. This drops one into the message.

**Everywhere.** Uses the phrases already on each profile. Sends as an ordinary message, so nothing changes on the server.

**Web.** Popover above the box.

### Excuse of the night

[`chat/excuse`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fexcuse)

You write it on the card it’ll be printed on. Six words, because the short ones are funnier.

States: [Go on then](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fexcuse?state=write), [Ready](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fexcuse?state=ready), [Too many words](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fexcuse?state=long), [Already used](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fexcuse?state=taken).

**Everywhere.** Losing side only, once the score’s agreed, one per match, six words and 48 characters.

**Web.** Excuses.tsx.

### Report a message

[`chat/report`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Freport)

It says who’ll see it. If it’s about the organiser it doesn’t go to the organiser.

States: [Sure?](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Freport?state=ask), [It’s about the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Freport?state=maya), [Reported](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Freport?state=sent).

**Everywhere.** Other people’s messages only. The server already refuses a report about the organiser; show the way to the host instead of an error.

**Web.** ThreadTools.tsx.

### Remove a message

[`chat/remove`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fremove)

Says what happens to the replies, which used to be a mystery.

States: [Someone else’s](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fremove?state=theirs), [Your own](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fremove?state=mine).

**Everywhere.** Author or organiser. A reply to a removed message keeps its own words and loses the quote.

**Web.** ThreadTools.tsx.

### Chat alerts

[`chat/mute`](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fmute)

People mute it because they think it buzzes. It never has, so it says that.

States: [On](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fmute?state=on), [Muted](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fmute?state=off).

**Everywhere.** One setting per squad, not per match. Muting takes chat out of the inbox.

**Web.** MatchThread.tsx.

## The score

### Add the score

[`score/add`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd)

You say who won the set, then how many the losers got. The app works out the rest, so an impossible score can’t be typed. It isn’t fewer taps than today’s one-tap list, but every key is thumb-sized, in the same place each time, and the only bright thing is the next press.

States: [Who won the first set?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=start), [Now the losers’ games](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=got), [Second set, winner remembered](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=second), [The decider](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=third), [Read it back and send](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=done), [Super tie-break](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=tie), [Ran out of time](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=timed), [Picked up where you left off](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=draft), [No signal](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=offline), [Did it send?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=unsure), [Somebody got there first](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=beaten), [Sending](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=busy).

**Everywhere.** Taps, honestly: today a listed set is one tap (3 for a three-setter, more if you scroll to find it). Here straight sets take 3, because the winner of set one is remembered for set two, and a three-setter takes 5 or 6. The gain is size and certainty: 14 same-looking score chips and 22 small keys become 2 pair keys and 7 numbers, 66 px high. Rules: losers’ games 0 to 4 make 6, 5 makes 7–5, 6 makes 7–6, so every finished set is covered by two presses. Remember the winner only from set one to set two; the decider always asks. Undo is the eighth key and steps back one press at a time. Tap any set on the board to redo it. After two sets to nil, or three sets, Send lights up; Send never sits where a number was. The headline reads each step aloud. Keep the draft on the device for 7 days, tied to match and score round. If a send times out, read the match again before offering another send.

**Web.** Replace the steppers in ScoreEditor.tsx; keep scoreDraft.ts. Route /match/:id/score. Left and right arrows pick the pair, 0 to 6 the games, Backspace undoes, Enter sends. With room, the two halves of the court are buttons too. Visible focus on every key.

**Movement.** Paint the score, Press.

### How did it end?

[`score/other`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fother)

The odd endings are in one place, each said the way you’d say it: a super tie-break, out of time, or stopped there. They’re one press away and out of the way the rest of the time.

**Everywhere.** One sheet with plain rows. A super tie-break is offered only at one set each. Out of time turns the last set into an unfinished one, 0 to 6 games a side, but not 0–0. Stopped there ends the match at the sets already in, and says if that makes it a draw. The choices rule each other out. First to 10, two clear, stored as points, and never added to games.

**Web.** Popover beside the pad on a wide screen, bottom sheet on a phone. Escape closes. ScoreEditor.tsx.

### Can’t add it yet

[`score/wait`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait)

When you can’t add a score yet, the page says why and gives you the way forward. Passes are counted out of four and nobody is ever named for not having one.

States: [Before the start](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=early), [No four chosen](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=lineup), [You weren’t playing](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=watching), [You’re covered, someone isn’t](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=passes), [You need one](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=yours), [All four ready](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=ready).

**Everywhere.** One page with one reason at a time, in this order: no four chosen, not started, not one of the four, passes. Pass states exist only when the server asks for passes; free Cloud and self-hosted never see them. Show four balls, filled for each one ready, and the viewer’s own status, never a list. This is the same page as pass/short; build it once. A failed pass check keeps the score that was typed.

**Web.** PassReady in MatchScore.tsx.

### Have a practice

[`score/practice`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpractice), iOS and Android only

The same pad with nothing at stake, for learning it on the sofa instead of at the net.

States: [Try the pad](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpractice?state=try), [That’s all there is to it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpractice?state=done).

**Everywhere.** The real pad component with a local result. It never touches the match list and never makes a draft.

### Waiting for the others

[`score/sent`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent)

Four coins, and each one is stamped as that person agrees. The clock says the time it counts by itself, so nobody has to do sums with twelve hours.

States: [Just sent](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=one), [One to go](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=three), [Last half hour](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=late), [All four agreed](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=all).

**Everywhere.** Votes come from the live match record. The poster counts as agreed. Stamp in for a vote that arrives while you’re watching: 320 ms, scale 1.6 to 1, light haptic. Votes already there are drawn, not played. Show the deadline as a local time (“Counts at 09:12 tomorrow”) with whole hours left, then minutes under an hour, never seconds or UTC. When all four agree go straight to the result. No reminder button: the 12 hours do that job.

**Web.** Review in MatchScore.tsx. Announce new votes with aria-live=polite.

**Movement.** Stamp, Paint the score.

### Is that right?

[`score/check`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck)

The score is the headline and the question, with two answers under your thumb. It says who added it and exactly when it counts if you do nothing.

States: [Your turn](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=yours), [You’ve agreed](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=agreed), [It changed while you looked](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=stale), [From the bench](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=bench).

**Everywhere.** Send the vote with the version of the score the person was looking at. If the server says it has moved on, show the change and don’t send anything. People on the bench see the votes and no buttons.

**Web.** Review in MatchScore.tsx. Enter agrees only when the button has focus.

**Movement.** Stamp.

### It was different

[`score/dispute`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute)

You start from the score that was sent and touch only the set that’s wrong. Before it goes, you see the old and new set side by side and what it does to the clock.

States: [Which set?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute?state=which), [Put it right](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute?state=fix), [Set three is the only difference](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute?state=ready).

**Everywhere.** Who played? opens the match to check the teams. The line-up cannot be changed once a score has been sent. Prefill from the current version. Same pad and rules as Add the score. Send is off until something is different, and the button says the new set. Sending pauses the 12 hours, starts a second version with your vote on it, and takes your vote off the first. Everybody else’s stays where it is, so nobody has to press twice. If somebody changes the second version, only the votes on that one are cleared.

**Web.** ScoreEditor.tsx from Review. The pad sits beside the court on a wide screen.

### Pick the right one

[`score/pick`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick)

Both versions sit side by side with the sets that match turned down and the one that differs made huge. Today both look the same and you have to find the difference yourself.

States: [Two versions](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=pick), [You’ve picked](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=waiting), [Two each](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=stuck), [From the bench](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=bench).

**Everywhere.** Compare set by set and light only the ones that differ. Each version shows who backs it. The clock is stopped and says so. If it’s still split, say that the organiser can settle it.

**Web.** Decision.tsx. A radiogroup with arrow keys, then one button.

### The organiser settles it

[`score/ruling`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling)

Maya sees who said what, picks one, and is told what it changes before it happens. It’s recorded as Maya’s decision and never dressed up as four people agreeing.

States: [A friendly they can’t agree on](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=friendly), [A Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=cup), [Are you sure?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=set), [Void it?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=void), [Void it after the Cup’s over](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=voidlast), [Settled](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=done).

**Everywhere.** Friendly: only once a second version exists, and only to set a score. Cup: at any time, set or void. Every ruling writes settledByOrganiser and, for a Cup, an entry in the decisions. Say so if the organiser played in the match. Native has no route for a friendly today; add it.

**Web.** Decision.tsx already does both. Same layout.

### Final score

[`score/final`](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal)

It says who won, in words. Today a finished match shows the numbers and leaves you to work it out. Under it, how it became final: four people, the clock, or the organiser.

States: [All four agreed](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=agreed), [Twelve hours passed](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=time), [Settled by Maya](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=ruled), [Won on a super tie-break](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=tie), [A draw](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=draw), [Before the app](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=old).

**Everywhere.** Headline from the viewer’s side for the four, by pair names for everyone else. Provenance is one of agreed, time, ruled or imported. A super tie-break reads as points and says so. No voting controls. The one button is a rematch with the same four.

**Web.** Finish.tsx. Keep the rematch it already has.

### You won

[`result/won`](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fwon)

The best four seconds in the app. The score is painted on the turf, balls come down, you go past Jay in the table, and tonight’s ball lands on your run.

States: [And you’re top](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fwon?state=top), [Won, and nobody moved](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fwon?state=steady), [With a badge](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fwon?state=badge), [Another result waiting](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fwon?state=more).

**Everywhere.** Order and timing, from the moment the page is on screen. Everything can be cut short with one tap anywhere.
0 ms: lime floods in with the page. “You won.” rises out of its mask, 420 ms, ease-out (0.2, 0.8, 0.2, 1). Sound: riot_win at 0 ms, or the squad’s own win clip if one is set. Never both.
420 ms: the four coins hop onto the court, 70 ms apart, winners first, 380 ms spring with one bounce. Light tick as each pair lands.
900 ms: 2 and 1 are painted on the turf (opacity 0 to 1, scale 1.15 to 1, 260 ms). One firm haptic. Ball rain starts with it: 26 balls on a phone, 44 on anything bigger, falling 1.6 to 2.6 s behind the text, never over the names or the score. It runs once.
2300 ms: your row changes places in the table, 700 ms, spring (0.3, 1.35, 0.4, 1). The percentage changes as it passes. One light tick.
3100 ms: tonight’s ball lands at the end of your run, 500 ms, and 7 becomes 8. One light tick. Still from here.
Reduced motion: the final picture at once, cross-faded over 200 ms. No rain, no movement, one haptic, sound still follows the sound setting. VoiceOver and TalkBack read “You won, 6–4, 3–6, 7–5. First in the table, up one. Eight in a row.” as one line.
Sounds follow the app’s sound setting and the phone’s silent switch. Haptics follow the system setting. Only the four who played get it, once each, and only when the score is final. If several are waiting show the latest and count the rest. Badges get one panel, with the rest behind “See them”. Today’s table change comes from the league before and after this match; if nobody moved, the row stays put and only the number changes.

**Web.** ScoreCard.tsx result view. CSS keyframes on transform and opacity only, prefers-reduced-motion respected. Sound only if the page has already been pressed. navigator.vibrate where it exists.

**Movement.** Ball rain, Paint the score, Hop, Overtake.

### You lost

[`result/lost`](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost)

Straight about it, then on your side: how close it was, what you’ve still got, and a rematch as the main button. The losers get one excuse, and it goes in the chat.

States: [The run’s over](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=run), [Excuse of the night](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=excuse), [Excuse accepted](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=said), [Down a place](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=fell).

**Everywhere.** Same page, shorter and quieter. 0 ms “You lost.” rises, 420 ms. 700 ms the score is painted, one soft haptic. 1300 ms the table moves if it has to. No rain, no win sound, no buzz. Reduced motion shows the final picture. The line under the score is the kindest true thing: closest margin, then a set won, then a rivalry still ahead, then “Same time next week”. Never a joke about how someone played. Excuse: losers only, one a match, six words and 48 characters at most, only once it’s final.

**Web.** ScoreCard.tsx. Dialog for the excuse.

**Movement.** Paint the score, Hop.

### A draw

[`result/draw`](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fdraw)

Out of time at a set each is a real result here, so it gets its own page. It says what a draw does: a Cup point each, and the end of a run.

**Everywhere.** Shown when sets are level. Same timing as a loss. A draw ends a streak and is worth one Cup point; say both only when they apply.

**Web.** ScoreCard.tsx.

**Movement.** Paint the score.

### Send the proof

[`share/result`](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult)

Three pictures you’d actually post: the court with the score on the turf, the score as big as it goes, and a back page that takes your side. What you see is the picture that gets sent, and it says what’s in it and what never is.

States: [Court](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=court), [Big score](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=numbers), [Back page](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=page), [At night](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=night), [Tall, for a story](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=tall), [Names off](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=hidden), [After a loss](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=lost), [After a draw](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=draw), [Making it](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=making), [The picture failed](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=failed), [Copied as text](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=copied), [Back from the share sheet](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=back).

**Everywhere.** One renderer draws the preview and the export, at 1080 by 1080 or 1080 by 1920, so they can’t differ. Never include the venue, start time, chat, booking, squad name or a link. Always offer the text version. The headline follows the result: a close win is “nick it”, straight sets “no trouble”, a loss “We were robbed”. Remember the last look on this device. Names wrap or shrink before they’re cut. A player without a photo gets their letter on their colour, and one without a match gets no numbers.

**Web.** MatchCard and ImageActions in ScoreCard.tsx with CardStyle.tsx. Draw to a canvas; wait for the fonts first.

### Make it yours

[`share/style`](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fstyle)

Colours, shape, a few words and whether names and faces are on, with the picture changing above as you press. With more room these sit beside the picture and there’s no sheet at all.

**Everywhere.** Club colours or Night. Square or tall. A caption from a short list or none: no free text, so nobody can put words in somebody’s mouth. Names and faces off swaps every name for us and them, including in the headline and the text version.

**Web.** CardStyle.tsx. A side panel from 900 px, a bottom sheet below.

### Off it goes

[`share/handover`](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fhandover)

This is the phone’s own sheet, so we don’t draw over it. When you come back we say it’s still here if you want it, because we can’t know if you sent it.

**Everywhere.** Never say sent or delivered. Closing the sheet returns to the same picture with the same choices.

**Web.** navigator.share with files where it works. If not, download, plus copy with ClipboardItem. Say which one happened.

## The Cup

### The Cup

[`cup`](https://itsmemeworks.github.io/padel-riot/design/#s/cup)

The tab tells you where you stand and what the next match does to it. On a tablet or a computer it’s a broadcast table: standings, title race and matches together, with three buttons that play out Thursday across all of it.

States: [Three played, five to go](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=now), [What if you win on Thursday?](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=if), [You’ve finished yours](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=after), [Before there is one](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=before), [Before, not the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=member), [Three of you](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=few), [Started, none played](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=zero), [Try a Cup, in the demo](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=demo), [Ended early](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=closed), [An old season](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=old).

**Everywhere.** The headline comes from the table: leading, chasing, finished, out or not started. The balls are matches played out of the total. Each row shows its matches as marks: tall for a win, low for a loss, middle for a draw, a ring for still to play. Someone who hasn’t played has a dash and no rank. “Out” is written, not only faded, when the most they can reach is below the leader. If the locked pairs rule them out, explain why instead. A row that changes place slides there, 600 ms, spring; reduced motion swaps it at once. Before launch, show the trophy and one button, and three rules in plain words. Members get the pretend Cup, not a button that won’t work. The score that settles it goes straight into the ceremony for whoever’s there. Everyone gets one alert, and it names the champion.

**Web.** Cups.tsx with Race and WhatIf from CupStory.tsx. Three columns from 1180 px. A real table element with row headers. Routes /cup and /cup/:id.

**Movement.** Overtake.

### Which Cup?

[`cup/seasons`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fseasons)

Every Cup with who won it, so you’re choosing by memory and not by date.

**Everywhere.** Newest first. The current one is ticked. Old seasons are read-only and never offer move, settle or end, except the organiser’s right to settle a finished one.

**Web.** Cups.tsx. A listbox under the name. Arrow keys and Escape.

### A pretend Cup

[`cup/preview`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview)

You learn the Cup by playing one: press, a match is played with your names, and the rows move. It’s marked not real on the table itself, so nobody screenshots it as news.

States: [Two matches in](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=two), [Nothing played](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=start), [A Full one](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=full), [Somebody wins](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=end), [For a member](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=member).

**Everywhere.** Local only, never written. One button plays a match; the table animates from the standing before to the one after. Today it cuts straight to a re-sorted table. Replay starts from nought. Members end on “Tell Maya you want one”.

**Web.** CupPreview.tsx.

**Movement.** Overtake.

### Start a Cup

[`cup/start`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart)

One real choice, asked as a person would ask it: how long have you got? The rules are three numbers, and the thing you can’t undo is said before you press.

States: [Mini](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart?state=mini), [Full](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart?state=full), [Start it?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart?state=sure), [Starting](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart?state=busy).

**Everywhere.** Mini is one match for each person in the squad, four each. Full is three times that, twelve each. Work out the length from how often this squad has played in the last eight weeks; leave it out if there’s no history. Title is optional, 42 characters. The confirmation names the people count, the matches and that the list of players is fixed. One Cup at a time.

**Web.** CupForm in Cups.tsx. Add the confirmation: today it starts straight away.

### The table

[`cup/table`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftable)

Points and matches first, the tie-break numbers one press away. If it comes down to a set, the headline says so.

States: [Matches](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftable?state=results), [Tie-breaks](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftable?state=ties), [Settled on sets](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftable?state=tied).

**Everywhere.** Order: points, set difference, game difference, then share the place. Show played, won, drawn and lost as numbers when the table is wider than 600. Screen readers get “Second, Ruby, six points, two won, two to play”.

**Web.** Cups.tsx. One table with every column from 600 px, the switch below that.

### What if?

[`cup/whatif`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif)

Press a result and the table plays it out, with one sentence on what it means for you. It’s the argument people have in the car, settled.

States: [Pick a result](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif?state=none), [You win](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif?state=win), [A draw](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif?state=draw), [They win](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif?state=lose).

**Everywhere.** Three samples only: 6–4 6–4, 6–4 4–6 out of time, 4–6 4–6, with the real teams if they’re out. Tag the table “Not real”. Pressing the same one again puts the real table back. Keep it apart from predictions: nothing is stored.

**Web.** WhatIf in CupStory.tsx. aria-pressed buttons, the sentence in a polite live region.

**Movement.** Overtake.

### Who can still win it

[`cup/race`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Frace)

Your coin is on your points and the line runs to the most you can still get. If the line stops short of the leader, you’re out, and it says so.

States: [Six still in it](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Frace?state=now), [Two left](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Frace?state=after).

**Everywhere.** Most points is points plus three for each match left. Use “Out” when that is below the leader’s points. A tie on points is possible unless the locked teams make it impossible. In that case say “Out with these teams”. Never call it a chance or a percentage.

**Web.** Race in CupStory.tsx.

**Movement.** Overtake.

### Cup predictions

[`cup/calls`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls)

Something to win for whoever’s sitting out. Your own calls are listed with what happened, and tonight’s stays hidden until it starts.

States: [Everyone](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls?state=all), [Only when resting](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls?state=bench), [Nobody yet](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls?state=none), [Nobody from the bench](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls?state=nobench).

**Everywhere.** Three for the winner, two more for the exact sets. Order by points, exact, then fewer calls. Cup matches only. The two empty versions are different sentences.

**Web.** Picks.tsx.

### Every match

[`cup/fixtures`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures)

What’s next is a ticket in the colour of where it’s up to. It also answers the question everyone asks: why a match in the first week didn’t count.

States: [Teams are out](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures?state=now), [One open, one being agreed](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures?state=later), [None yet](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures?state=first).

**Everywhere.** Status in words: one place open, four in, teams are out, being agreed, final. Matches locked before the start and people who joined later are listed under “Not in this Cup” with the reason. Load ten at a time in a Full Cup.

**Web.** Cups.tsx.

### Move a Cup match

[`cup/move`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove)

You see the old time, the new time and what stays the same. Cancelling says plainly that the court itself is still booked.

States: [A new time](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=move), [The clocks go back](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=clock), [That’s already gone](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=past), [Cancel it?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=cancel), [Moved](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=done).

**Everywhere.** The four and the teams stay. Drop old standby offers. A new time has to be in the future. Ask which one when the clock repeats an hour. Cancelling gives all four their Cup match back. It appears in the squad alerts. Only show it as a cancellation in Decisions when the match record is available.

**Web.** CupDecisions.tsx. Native date and time inputs in a side panel.

### Change a Cup score

[`cup/settle`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle)

Same pad as adding a score, with the old one kept in view. Voiding says who loses points and what comes back, before you do it.

States: [A final score](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=pick), [Something’s changed](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=new), [Change it?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=sure), [Void it?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=void), [Void it after the end](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=last).

**Everywhere.** Organiser only, Cup only. Show was and now. Voiding in a running Cup returns the match to the pool; in a finished Cup it closes it with no champion and can’t be undone. Always attributed.

**Web.** CupDecisions.tsx and Decision.tsx.

### Decisions

[`cup/decisions`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fdecisions)

If the table changed and nobody played, this is why. Old score crossed out, new one beside it, who did it and when.

States: [One so far](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fdecisions?state=one), [A voided result](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fdecisions?state=void), [A cancelled match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fdecisions?state=cancelled), [None](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fdecisions?state=none).

**Everywhere.** Newest first. Keep the previous score, the suggested one, the person, the time, and whether they played in it where the match record is still available. A cancelled match reads as not played, never as a result.

**Web.** CupDecisions.tsx.

### End the Cup early

[`cup/end`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fend)

It tells you exactly what goes and what stays before you do it. There’s no champion, and that’s on the button.

States: [End it?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fend?state=ask), [Not the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fend?state=member).

**Everywhere.** Only the website can do this today. Add it to both apps so an organiser on a phone isn’t stuck. Unscored Cup matches become friendlies. Posted scores still need agreement. Confirmed results still count in stats. Use the closing date without naming the organiser unless the decision records who closed it.

**Web.** Cups.tsx.

### Champions

[`cup/champions`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions)

Two months of Thursdays end here, so it gets the whole screen. The Cup lands on the court, the lights come up and the champion is sitting in it. Today it’s a small blue banner with no face, and the confetti covers the name.

States: [Maya, by one set](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions?state=solo), [Before the lights come up](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions?state=dark), [Two champions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions?state=joint).

**Everywhere.** Order and timing. Skip is always on screen and goes to the finished picture.
0 ms: lights down. Night page, empty clay court, “The Winter Cup goes to…” rises from its mask, 420 ms. Sound: riot_tick once, quiet.
700 ms: the Cup drops from above the screen onto the net line, 520 ms, ease-in then one 60 ms squash and a 180 ms settle. Its shadow grows under it. Heavy haptic on contact with riot_lock.
1300 ms: the floodlights come on. The page turns from night to violet, 350 ms, ease-out. No haptic, so the next one counts.
1900 ms: the champion’s coin pops up out of the Cup, 700 ms, overshoots by a fifth, settles with chin on the rim. The headline becomes “Maya. By one set.” Success haptic and riot_win. Second and third drop onto the court either side, 80 ms apart. Joint champions share the Cup, side by side, same moment.
3000 ms: balls rain once, 34 on a phone and 60 on bigger screens, always behind the coin and the name.
3900 ms: the wooden spoon tips in from the right with the last-placed coin, 450 ms. One light tick, no sound.
Reduced motion: no dark page. The finished picture fades in over 200 ms with one success haptic. No rain on any platform.
It plays once for each player and Cup, the first time they open it. After that it opens finished, with “Watch it again” under the top three.
Sounds follow the app’s sound setting and the phone’s silent switch. Haptics follow the system setting.

**Web.** Ceremony in CupStory.tsx. Route /cup/:id/champions. Sound only after a press.

**Movement.** Lights up, Trophy lands, Ball rain, Stamp.

### The awards

[`cup/awards`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards)

One award a page, each its own colour, with a face, a number and a line. Whoever’s last gets the spoon and the best joke, and it’s about turning up.

States: [Champion](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=champion), [Runner-up](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=second), [Best pair](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=pair), [Top predictor](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=calls), [Most dominant](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=margin), [Most improved](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=rise), [Spoke too soon](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=bottle), [The wooden spoon](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=spoon), [All eight](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=list).

**Everywhere.** Six seconds each, with play, pause, back and next always on screen. Any press stops it. Tap the left or right third to step. Give an award only when it was earned; the top predictor needs at least two people predicting. Ties show everyone. Reduced motion: no autoplay, opens paused.

**Web.** Ceremony in CupStory.tsx and Prizes.tsx. Arrow keys step, Space pauses, Escape closes. The list sits beside it from 900 px.

**Movement.** Mask reveal.

### All-time winners

[`cup/titles`](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftitles)

A shelf of cups for each person, which is what a title count is for.

States: [So far](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftitles?state=now), [After the Winter Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftitles?state=after).

**Everywhere.** A shared Cup counts as one for each of them. Cups ended early don’t appear. People who’ve left keep theirs, with “Former player” if they’ve deleted their account.

**Web.** Cups.tsx.

### Share the table

[`share/cup`](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup)

A headline and a table, in the same style as the match cards. Mid-season it says how many have been played, and an ended Cup never looks like a win.

States: [Mid-season](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=now), [The final table](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=final), [Tall, everyone](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=tall), [One award](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=award), [Ended early](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=closed), [Nothing played](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=none), [The phone’s share sheet](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=hand).

**Everywhere.** Same renderer as the result card. Square has the top five, tall has everyone. No link, squad name or fixtures. Closing goes back to the same season and the same scroll position.

**Web.** CardStyle.tsx and CupStory.tsx.

## Stats

### Who’s top?

[`stats`](https://itsmemeworks.github.io/padel-riot/design/#s/stats)

One leaderboard, not three. Everybody has a lane, the coin sits at their win rate, and the strip underneath runs the whole season back so you can see who overtook whom. Under it, the other five questions are already answered.

States: [All season](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=now), [Run back to June](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=back), [After Thursday](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=after), [Counting a score in review](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=review), [As a table](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=table), [Somebody’s last five](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=form), [Pick a period](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=period), [Fewer than five played](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=early), [Nothing this year](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=none).

**Everywhere.** Lanes are plain rows sorted by the season engine (rate, wins, set difference, game difference). The replay is one index into the table after each match. Keep that index in one mutable place and advance it from the current value, never from a captured one: that’s what makes a replay stick. 110 ms a match, 400 ms with reduced motion. Hatched trail and ‘n played’ under five matches. Saved per squad: period and Race or Table.

**Web.** Stats.tsx, StatsCharts.tsx, Replay.tsx and RankPlot.tsx become one component. Lanes move by transform only. Native range input over the strip. From 1024 px the second column follows the selected person; on phones a lane opens the player.

**Movement.** Overtake, Push.

### Who owns who?

[`stats/rivals`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals)

A rivalry you can count: one ball for every match, stacked on the winner’s side of the net, in the order they were played. Pick anybody on the left or in the list and the court follows.

States: [You and Finn](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=you), [Jay and Nico](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=owned), [Going back through meetings](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=back), [Everybody at once](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=grid), [Never met](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=never).

**Everywhere.** Balls come from the head-to-head list, oldest first, in triangular rows. Same slider and play button as the leaderboard. Under five meetings say ‘Early days’ and make no claim. At 70% and five meetings the headline says ‘owns’. Never met is its own state, not 0–0.

**Web.** Rivalries.tsx, website/stats/Grid.tsx. Absolutely placed images, CSS keyframes for the drop. Arrow keys move around the grid. From 1024 px: everybody on the left, the court and the grid on the right.

**Movement.** Ball bounce.

### Pair against pair

[`stats/teams`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fteams)

The same court for two real pairs. It leads with the line-up that has met most, always with your pair on the left.

States: [Most played](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fteams?state=most), [Closest](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fteams?state=close).

**Everywhere.** Group confirmed matches by the two unordered pairs. Orders: most played, closest, latest. ‘Swap sides’ flips every figure and the court. Draws, where a squad allows them, sit on the net line.

**Web.** Rivalries.tsx. List left, court right from 768 px; replaces the long index.

**Movement.** Ball bounce.

### Who’s better together?

[`stats/pairs`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpairs)

The win-rate grid stays, because it works. Every cell now carries its match count, one legend explains it, and on a big screen pressing a cell changes the report beside it instead of below the fold.

**Everywhere.** Symmetric grid, 8 by 8. Five colour steps shared with the rivals grid and with the empty state. The number is always printed, so colour is never the only clue. Above ten people, page the columns and keep the row coins fixed.

**Web.** website/stats/Grid.tsx and Pair.tsx. A table for screen readers with the same data; arrow keys move between cells.

### The two of you

[`stats/pair`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair)

The answer to ‘how are we together?’ on one court: your two coins, and the score painted on the floor. Pick an opposing pair and they walk on and the score changes.

States: [You and Finn](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair?state=finn), [Against one pair](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair?state=foe), [Too soon](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair?state=few).

**Everywhere.** Chips are the opposing pairs, most played first. The lift chart shows each person’s rate apart (ring) and together (coin) on one 0 to 100 scale. Meetings can show all, same side or opposite.

**Web.** website/stats/Pair.tsx, website/features/Pairs.tsx. From 768 px the partner picker and the top pairs sit beside the court.

**Movement.** Drop in.

### Who’s carrying who?

[`stats/carry`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fcarry)

The funniest number in the app now opens with the verdict and a picture of it. The method moves to a short note at the bottom. The rules haven’t changed.

States: [The biggest lift](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fcarry?state=top), [Just you](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fcarry?state=you), [Too close to call](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fcarry?state=close).

**Everywhere.** Same thresholds: three together, three each apart, a lift of ten points or more, and ten or more between the two lifts. The bigger gainer’s partner gets the credit. Percentages are rounded before they’re compared, as today. ‘Too close’ and ‘not enough’ are folded away, never hidden.

**Web.** StatsCharts.tsx or wherever CarryLeague ends up. Bars are divs with a role of img and the sentence as their label. Two columns from 768 px.

**Movement.** Coins stack.

### What’s happened?

[`stats/records`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frecords)

Runs come first because they’re the only record still moving. The record book credits everybody who shares a record, and the odd matches open to the scorecards that prove them.

States: [All season](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frecords?state=all), [The longest matches](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frecords?state=open).

**Everywhere.** Runs hang either side of a net line, one block a match, with the number written. Ties list every holder. Set scores exclude match tie-breaks.

**Web.** Records.tsx. Two columns from 768 px; details and summary for the opened rows.

**Movement.** Coins stack.

### Who’s the best guesser?

[`stats/guess`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess)

Points are drawn the way they were earned: solid for exact scores, striped for the right winner. Press anybody to see their calls and their run.

States: [Everybody](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess?state=all), [Only when sitting out](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess?state=bench), [No calls yet](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess?state=none).

**Everywhere.** Three points for the winner, two more for the exact sets. Skipped matches keep a run alive. ‘Sitting out’ counts only calls made while rested. Nobody’s call on an open match appears here, only the closing time. Nobody’s top until somebody has a point.

**Web.** Picks.tsx. Table semantics with the bar as decoration; second column from 768 px.

### Month by month

[`stats/months`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fmonths)

Ten small tables side by side. Follow somebody and their line climbs and falls through the year.

States: [Following you](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fmonths?state=you), [Following Jay in June](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fmonths?state=jay).

**Everywhere.** One column a month, newest on the right, scrolled to the end when there are more than ten. Ranked by that month’s win rate; the month’s matches played are always beside it. Years are separated by a gap and a label.

**Web.** Season.tsx. SVG line over buttons; detail in the second column from 768 px.

### More in Stats

[`stats/more`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fmore)

The things you use twice a year leave the top of the page: months, pair against pair, the spreadsheet, and how it all works.

**Everywhere.** Four destinations, nothing hidden that isn’t also reachable from a question.

**Web.** Menu button with arrow keys and Escape.

**Movement.** Sheet.

### Export results

[`stats/export`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport)

Says exactly what’s in the file before you make it, and what it isn’t: a backup.

States: [Ready](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=ready), [Saved](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=saved), [Didn’t save](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=failed), [Nothing to export](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=none).

**Everywhere.** Shows two real rows and the count for each period. UTF-8 with a byte-order mark so accents survive Excel. A period with no results can’t be exported. Failure keeps the choice you made.

**Web.** Stats.tsx. Blob download; the saved state names the file.

**Movement.** Sheet.

### Share a picture

[`stats/share`](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare)

Every screen shares its own answer, as a poster in the squad’s colours. What you see is the picture that goes.

States: [The league](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=table), [A rivalry](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=rivals), [A pair](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=pair), [Who’s carrying who](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=carry), [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=player), [A badge](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=badge), [A record](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=record), [Best guesser](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=guess), [Best excuses](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=excuses), [Names and faces off](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=private), [Didn’t save](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=failed).

**Everywhere.** 4:5, exported at 1080 by 1350. Names off gives numbers, faces off gives colours. The words are shown before they’re copied. No link is attached. Provisional results print ‘in review’ on the poster. No photo: the letter on their colour. No matches yet: their name, colour and phrase, and no zeros.

**Web.** StatCard.tsx. Canvas or SVG to PNG; Web Share with files where it exists, otherwise download.

**Movement.** Sheet.

## Players and predictions

### Call the score

[`predict`](https://itsmemeworks.github.io/padel-riot/design/#s/predict)

Pick a score and it’s painted on the court, then sealed. You can see who’s called it but never what, so nobody copies Liv.

States: [Not called yet](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=open), [Sealed](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=called), [Other scores](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=more), [From the bench](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=bench), [Wiped by a new line-up](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=wiped), [Opened at the start](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=revealed), [Who got it right](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=settled), [Nobody called it](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=missed).

**Everywhere.** Saves on press, changeable until the start. Before then the server sends names only; keep it that way. Three points for the winner, two more for the score. Any change of line-up wipes every call. The person sitting out is told it’s their job; the four on court never are.

**Web.** Picks.tsx.

**Movement.** Paint the score, Stamp.

### A player

[`player`](https://itsmemeworks.github.io/padel-riot/design/#s/player)

Everybody gets a card in their own colour, with their phrase on it. A mate’s page opens with the one number you came for: how you do against them. The data sheet is split into Form, People, Scores and Badges.

States: [Jay](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=jay), [You](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=you), [Partners](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=people), [Rivals](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=foes), [Scorelines, one opened](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=scores), [Nothing this year](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=none), [Hasn’t played yet](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=new), [More](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=menu).

**Everywhere.** Colour, photo, phrase, league place (after five matches), rate and record on the card. Photo is a 180 px thumbnail, so never larger than 160 pt. Turnout: tall square won, half square lost, ring sat out, dot unavailable, with the totals written. ‘Hours booked’, never ‘played’. Newcomers get their own page with one useful action.

**Web.** PlayerPage.tsx. Three columns from 1024 px, and the address keeps the person and the period.

**Movement.** Push.

## Badges and Wrapped

### The badge wall

[`badges`](https://itsmemeworks.github.io/padel-riot/design/#s/badges)

A wall of medals. Shape is the family, colour and dots are how many of you have it, and the ones you haven’t got are outlines filling up, never gold.

States: [All 70](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=all), [Earned](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=got), [Still to get](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=want), [One family](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=fam), [Nothing left in a family](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=empty), [Somebody else’s](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=max), [New target pinned](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=pin).

**Everywhere.** 70 badges, 7 families. Rarity is counted from this squad’s holders. In each family: rarest earned first, then closest to earned. All-time, confirmed results only. One pinned target, shown on Home. The medals keep today’s names and meanings and are redrawn flat, as vectors.

**Web.** Achievements.tsx. Inline SVG with pathLength 100. Detail stays beside the wall from 768 px.

### One badge

[`badge`](https://itsmemeworks.github.io/padel-riot/design/#s/badge)

What it is, how far off you are in plain words, who got there first, and the match that did it.

States: [The one you’re chasing](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=chase), [Earned](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=got), [Not pinned yet](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=want), [Nobody’s got it](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=nobody), [Somebody else’s](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=theirs).

**Everywhere.** Unearned medals never appear in full colour here or on Home. ‘Chase this one’ replaces the current pin and can be undone. On someone else’s badge there’s no pin, only a way to see your own progress. A badge’s moment plays once, on the screen where it was earned. It’s never shown over support, safety, money, signing out or anything half-typed. It waits for Home.

**Web.** Achievements.tsx. Sheet on phones, side column with room. Focus returns to the medal you pressed.

**Movement.** Sheet.

### A new badge

[`badges/earned`](https://itsmemeworks.github.io/padel-riot/design/#s/badges%2Fearned)

A moment of its own after the score has had one. The medal spins in like a coin, lands, and tells you why.

States: [One new badge](https://itsmemeworks.github.io/padel-riot/design/#s/badges%2Fearned?state=one), [Several at once](https://itsmemeworks.github.io/padel-riot/design/#s/badges%2Fearned?state=more).

**Everywhere.** Only once the result is final. Shown after the result screen, never over it. Several badges share one moment and lead with the rarest. Closes with a button, Escape or swipe down, and isn’t shown twice. Reduced motion: no spin, no turning rays. Sound follows the squad setting.

**Web.** Achievements.tsx. CSS animation on the medal; a dialog with a focus trap.

**Movement.** Badge earned.

### Wrapped

[`wrapped`](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped)

The year is the poster and it has one job: play. Months are underneath, each in its own colour. The best excuses get the credit they deserve.

States: [Yours](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped?state=you), [Everybody’s](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped?state=club), [Nothing in January](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped?state=empty).

**Everywhere.** Yours or everybody’s. A month with no confirmed match can’t be played and says when it could be. Excuses: top three by reactions, for the same year, kept apart from the story.

**Web.** Wrapped.tsx. Play is a real button with the year in its name.

**Movement.** Push.

### Wrapped, playing

[`wrapped/play`](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay)

Same facts, same order, same conditions. Each now has its own sky and a picture built from the real matches: 96 balls for 96 matches, a tower for the run, every hour as a square. It behaves like the stories people already know, and you can share from any frame.

States: [1. Matches](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=matches), [2. Most wins](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=wins), [3. Longest run](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=streak), [4. Top pair](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=pair), [5. Comebacks](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=back), [6. Rivals](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=rivals), [7. Longest match](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=long), [8. Best guesser](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=guess), [9. Hours booked](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=hours), [10. Cups](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=cup), [11. The end](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=end), [Yours: win rate](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=you-rate), [Yours: new badges](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=you-badges), [Yours: your Cup](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=you-cup), [Your December](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=dec), [Paused](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=held), [Reduced motion](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=calm).

**Everywhere.** 4.5 seconds a frame. Tap right to go on, left third to go back, hold to stay, swipe sideways, pull down to leave. A visible pause button too, and arrow keys, space and Escape on keyboards. Never auto-advances with reduced motion or a screen reader on: Next and Back appear instead. Frames that don’t qualify are not made. The end is a list of every frame, with Share and Again.

**Web.** Wrapped.tsx. Pointer events, clip-path circle. On desktop the figure is on the left and the picture on the right.

**Movement.** Wrapped.

### Share Wrapped

[`wrapped/share`](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fshare)

Share the whole year or one frame of it, starting from the frame you were looking at.

States: [All of it](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fshare?state=all), [One fact](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fshare?state=one), [Names and faces off](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fshare?state=private).

**Everywhere.** Poster of the frame in its own colour, or a list of the year. Same names and faces switches as every other poster. Excuses have a separate poster showing reaction totals only. The quotes stay in the squad.

**Web.** Wrapped.tsx with StatCard.tsx.

**Movement.** Sheet.

## The squad, you and your devices

### Squad

[`squad`](https://itsmemeworks.github.io/padel-riot/design/#s/squad)

The squad is a team photo now, not a member list. Everyone stands on the court with their name and last five results, and pressing someone tells you what they’re like. Running the club is one row, so it stops pushing the people down the page.

States: [You run it](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=organiser), [You’re a player](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=member), [Ten people](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=ten), [Twenty-four people](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=crowd).

**Everywhere.** Place coins from the court’s anchor table, up to ten on court. With more than ten, show the ten who played most recently, then everyone else under the photo, latest to play first, eight at a time on a phone. The five bars are the last five results: tall is a win, short is a loss, so it never depends on colour. The line about each person comes from a fixed list picked by what’s true (leads the table, longest run, best pair, hasn’t replied, due a rest, no matches yet). It’s worked out on the client. Never let anyone type one about somebody else. Hide the bars and the “next to sit out” row before there’s a match. A squad of one says “Just you”.

**Web.** Replace Squad in Controls.tsx. Arrow keys move between people, Enter opens.

**Movement.** Drop in.

### What someone’s like

[`squad/person`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson)

One person, in their own colour, with their phrase, their form and the three people who matter: best with, likes playing, would rather not play. It’s the bit you’d show somebody.

States: [Jay](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=jay), [Liv](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=liv), [You](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=maya), [Hasn’t played yet](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=new), [Somebody you blocked](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=blocked).

**Everywhere.** Phone: bottom sheet filled with the person’s colour. Tablet and desktop: the second pane, and choosing someone else swaps it in place. Best with needs three matches together. The other two need five against. Leave a line out when there isn’t enough. Under five matches in total, mark the numbers as early.

**Web.** Keep it in the address as /squad/:player so Back works.

### Your account

[`account`](https://itsmemeworks.github.io/padel-riot/design/#s/account)

Today it’s one long scroll where storage sits between sound and support, and “Delete squad” is a line of red text. Now it’s five short groups, each row says its current value, and leaving is last.

States: [You run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=organiser), [You’re a player](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=member), [On your own server](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=selfhost), [In the demo](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=demo).

**Everywhere.** Groups in this order: You, This squad, This device, Help, Leaving. Show the value on the row so most visits end here. Hide what a person can’t use; never grey it out. Your pass is Cloud only. “Ask your host” replaces Support on a self-hosted squad. Tablet and desktop: the settings list stays on the left (272 to 312 wide) and this page opens on its right. Phone: a pushed page with its button docked at the bottom. On a big screen the first page shown is your card.

**Web.** Split the account route in Controls.tsx into /account and /account/:page.

### What do they shout? (New)

[`account/court-name`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name)

Everybody already in a squad has a name but no court name. We work one out so nothing looks broken, then ask once. It’s filled in already, so most people press one button.

States: [A short name](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name?state=easy), [A long name](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name?state=long), [Somebody’s got it](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name?state=taken).

**Everywhere.** Show it once per squad, the first time they open the app after the update, and never over a match in progress or a link they’ve just opened. Until they answer, use the suggested name everywhere: the first name if it’s six letters or fewer, otherwise the first suggestion that’s free, otherwise add a number. The server works that out, so everybody sees the same one. Closing the app counts as “not yet”, so ask next time, three times at most, then keep the suggestion.

**Web.** Its own address. Focus the court name box, with what’s in it selected.

### Your card

[`account/profile`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile)

You edit yourself while looking at yourself: your coin on court, saying your phrase, in your colour. The form is three things under it.

States: [Editing](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=edit), [Court name’s taken](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=taken), [Saving](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=saving), [Changed on another device](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=changed), [Photos are off](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=nophotos), [Posting is paused](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=restricted).

**Everywhere.** The picture updates as you type, before saving. Name and court name save together. Keep what they typed when it’s taken, put the error under the field and move focus there. If the server has a newer card, keep what they typed and let them pick: save theirs, or keep the newer one. Picking never means typing it again.

**Web.** Profile form in Controls.tsx, with Photo.tsx and Catchphrases.tsx.

### Your photo

[`account/photo`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto)

You see the round crop at all three sizes before anyone else does, and going by your initial is a real choice and not a failure.

States: [Choose](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=choose), [Line it up](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=crop), [Someone picked one for you](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=starter), [File won’t open](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=failed).

**Everywhere.** System photo picker only, no camera needed. Cancelling the picker changes nothing. Say who can see it before the choice. The crop is new on every platform: square source, circle guide, saved at today’s 180 px.

**Web.** Photo.tsx and thumbnail.ts. Arrow keys move the crop, + and − change its size.

### Your colour (Proposed: don’t build it yet)

[`account/colour`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcolour)

Colour is how people find themselves in every chart, so let them pick it. Taken ones show whose they are.

**Everywhere.** PROPOSED. Colours are given out by the server today and can’t be chosen. It needs one new field on the profile save, one per person, checked by the server, from the sixteen already in shared/avatars.ts. Until then hide the row.

### Things you say

[`account/phrases`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases)

Each phrase counts itself, says what’s wrong in the line it’s wrong in, and suggests a shorter one where it can.

States: [Four of them](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases?state=four), [Too long](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases?state=long), [Said it already](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases?state=same), [All eight](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases?state=full).

**Everywhere.** First one is the card. Up to seven more. Two words, ten characters, no repeats. Focus goes to a new line when it’s added, and to the one above when a line is removed. The shorter suggestion is optional.

**Web.** Catchphrases.tsx.

### Light, dark and movement

[`account/look`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flook)

Three pictures of the same court: yours, day and night. Today the switch is called “Light mode” on phones and “Dark mode” on the web, and there’s no way back to following the phone.

States: [Same as the phone](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flook?state=system), [Less movement](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flook?state=still), [The device asks for less](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flook?state=forced).

**Everywhere.** Three values: system, light, dark. Store on the device only. Changing it must not lose a half-written score or message. When the system asks for less movement, show the switch on, locked, with the reason.

**Web.** Theme.tsx.

### Language

[`account/language`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flanguage)

Every language is written in its own language first. If one doesn’t download, you’re told which and can try again.

States: [Ten languages](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flanguage?state=list), [Fetching one](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flanguage?state=loading), [Didn’t download](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flanguage?state=failed).

**Everywhere.** Keep the return place and any draft when it changes.

**Web.** language.tsx. After a failed download, choosing the same language again does nothing until reload today: clear the failed request so the retry works.

### Sound

[`account/sound`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound)

One switch for the app’s sounds, one for the squad’s, and you can hear each clip first. It says where alerts are, because people look for them here.

States: [On](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=on), [Off](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=off), [Fetching the clips](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=loading), [Clips didn’t load](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=failed), [No squad sounds](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=none).

**Everywhere.** Squad sounds need the first switch on. When clips fail, play the normal sounds and offer a retry. Playing one here is local.

**Web.** sound.ts and useVoices.ts. Start audio from the press.

### Carry on in a browser

[`account/web`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb), iOS and Android only

It names the jobs that need a browser before it sends you there. Today it’s a grey button under a sentence that also lists Cup seasons, which phones can already start.

States: [Ready](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb?state=ready), [Opening](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb?state=busy), [Couldn’t open](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb?state=failed).

**Everywhere.** List only what this version really can’t do. Drop Cup seasons from the text. Take a job off the list as each one ships on phones. Keep the private address out of screenshots and the app switcher.

### Demo lab

[`account/demo`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdemo)

All the demo’s tricks in one place, away from the real settings. On phones the size control sits at the top of Squad today, above the people.

States: [How many of you](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdemo?state=lab), [Start again](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdemo?state=confirm).

**Everywhere.** Four to sixteen. Say that it starts again before it does. Real squads are never touched.

**Web.** Demo.tsx.

### Ten years of results

[`account/decade`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdecade), web only

It’s a demo toy, so it lives with the demo and not in a big blue box on the organiser’s page.

States: [Before](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdecade?state=offer), [Adding them](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdecade?state=adding), [Added](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdecade?state=done).

**Web.** The ten-year sample from Hosting.tsx. The years open Stats with that year chosen.

### About Padel Riot

[`account/about`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fabout)

Version, host, source and privacy, out of the main list.

States: [On Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fabout?state=cloud), [On your own server](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fabout?state=selfhost).

**Everywhere.** Links open outside the app and say so with the arrow. Changing server stays on phones only.

### Posting is paused (Proposed: don’t build it yet)

[`squad/restricted`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Frestricted)

Someone who’s been paused is told what still works. Today the chat box and phrase fields just aren’t there.

**Everywhere.** The restricted flag already arrives with the player. New page only, no new data. Reached from your card and from chat. Never show it to anyone else.

### Where you’re signed in

[`account/devices`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices)

This device is on its own at the top, so you can’t sign out the wrong one. The others say when they were last used.

States: [Three devices](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=three), [Sign that one out?](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=revoke), [Signed out](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=gone), [Didn’t work](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=failed), [Only this one](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=one), [In the demo](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=demo).

**Everywhere.** Ask before signing out another device on every platform: phones do it on the first press today. Use “Sign it out” for another device and “Sign out here” for this one. Last used comes from the session record; leave it out if the server doesn’t send it.

**Web.** Devices.tsx.

### Add another device

[`account/device-add`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add)

Three steps, then a clock. It says twice that this isn’t an invite, because that’s the mistake that lets somebody be you.

States: [Before](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=how), [Link ready](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=ready), [Ran out](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=expired), [Eight already](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=full).

**Everywhere.** Ten minutes, once, and a new one replaces it. Never show the link. At eight devices, go to the list.

**Web.** Devices.tsx.

### A way back in

[`account/recovery`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery)

It explains why this matters in one line: there’s no password and no email. Replacing it says the old one dies.

States: [Not saved](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=none), [Save it now](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=made), [Saved](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=saved), [Replace it?](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=replace), [Not made](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=failed).

**Everywhere.** Never show or log the value. “I’ve saved it” clears the reminder on Home. Only the organiser sees the line about invites. The date comes from when it was made; leave it out if the server doesn’t send it.

**Web.** Devices.tsx and Hosting.tsx become one page.

### Sign out here

[`account/sign-out`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out)

It checks whether you can get back in, and changes the big button if you can’t.

States: [Signed in elsewhere](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out?state=safe), [The only way in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out?state=only), [End the demo](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out?state=demo).

**Everywhere.** Look at other sessions and saved recovery first. With neither, lead with saving a way back. Offline: say the device is still signed in on the server. Only say that if a sign-out was really tried and didn’t get through, never as a warning before.

**Web.** Devices.tsx.

### Delete your profile

[`account/delete`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete)

What goes and what stays, side by side, before you type anything.

States: [Before](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=read), [Name typed](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=typed), [Sure?](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=sure), [Deleting](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=busy), [Didn’t work](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=failed), [You run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=boss).

**Everywhere.** Type the exact name, then confirm. Organisers are sent to hand over. Results stay as “Former player”. A pass isn’t cancelled by this.

**Web.** Controls.tsx.

### You can’t open this squad

[`account/ended`](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended)

It names the squad, says what happened as far as we know, and opens your other squad.

States: [Not in it any more](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=removed), [Signed out from elsewhere](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=signedout), [Squad deleted](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=squad), [You deleted your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=deleted).

**Everywhere.** Clear that squad’s saved data first, then show this. The server only says access ended, so “removed” is the default; use the others only when the app knows. Lead to another squad when there is one, or to the start.

**Web.** Routes.tsx.

## Squad style

### Squad style

[`squad/style`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle)

You style the squad’s own court and watch it change: turf, badge, greeting and four of you on it, by day and by night. Today the preview is a stock ball on a blue card.

States: [Riot](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=look), [Electric](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=electric), [Clay](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=clay), [Mint](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=mint), [Violet](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=violet), [Banter](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=banter), [A line’s too long](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=long), [Sounds](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=sounds), [No sounds yet](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=nosound), [Pack](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=pack), [Not a pack](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=badfile), [Looking at a pack](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=imported), [Pack doesn’t fit](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=misfit), [Changed somewhere else](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=conflict), [Reset?](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=reset), [Saved](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=saved), [In the demo](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=demo).

**Everywhere.** The palette paints four things: the squad’s turf, its badge, its greeting and its share cards. It never paints buttons, the colour that says where a night is up to, the Cup, warnings, the app icon or the Padel Riot mark. Turf: Riot and Electric blue (Riot’s goes pink at night on the Squad tab, like every court in the app), Clay clay by night and brick by day, Mint mint, Violet violet. Use the palette values already in design.ts. Shuffling greetings saves nothing. Save against the version that was loaded, and show the clash instead of overwriting.

**Web.** SquadStyle.tsx and squad-style.css. Preview stays in view beside the tabs.

### Starter photos

[`squad/style/starters`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fstarters)

It says what a starter photo is for, that the person can refuse it, and that it doesn’t let them in.

States: [Two of them](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fstarters?state=some), [Photos are off](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fstarters?state=off).

**Everywhere.** Up to 16. Match by name, ignoring case. If photos are off, the button turns them on.

**Web.** SquadStyle.tsx.

### Find the good bit

[`squad/style/clip`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip)

You drag the ends round the bit you want and hear it. Today you get a length slider and no way to see where the laugh is.

States: [Trimming](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=trim), [No room for it](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=full), [Won’t open](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=failed), [When it plays](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=events).

**Everywhere.** Three seconds a clip, 24 in total, 16 clips. Dragging and the plus and minus buttons do the same thing. The original stays on the device. Ask for a moment before it can be added. Mark any moment this version of the app doesn’t play.

**Web.** VoiceEditor.tsx and recording.ts. Arrow keys move the focused end.

## Running the squad

### Reports

[`organiser/reports`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports)

Each report shows the thing that was reported, who sent it and what you can do. Looking at it and acting on it are separate buttons.

States: [Two waiting](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports?state=two), [One looked at](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports?state=done), [None](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports?state=none).

**Everywhere.** Show the photo or the quoted message in the card. “Mark as looked at” removes the report only. Reports go after 30 days.

**Web.** Reports in Safety.tsx, moved out of the organiser scroll.

### Run the squad

[`organiser`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser)

People waiting come first, then a list with everything in it. Today it’s one page nearly 4,000 pixels long on a phone, and phones only get half of it.

States: [Two things to do](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=organiser), [On your own server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=selfhost), [Just started](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=fresh), [You’re not the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=notyou).

**Everywhere.** What needs you, then People, The club, Behind the scenes, Stepping back. Every page works on every platform: anything a phone can’t do yet shows “Opens in a browser” on the row. If a player opens the address directly, show “This bit’s Maya’s” and nothing else. Tablet and desktop: the settings list stays on the left (272 to 312 wide) and this page opens on its right. Phone: a pushed page with its button docked at the bottom.

**Web.** Split Organiser.tsx into /organiser and /organiser/:page.

### Name, court and time

[`organiser/setup`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup)

The three things every new match starts with, together. The squad’s name moves here from Squad style on phones, where nobody looks for it.

States: [On Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=cloud), [On your own server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=selfhost), [Too few places](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=small), [Changed on another device](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=changed), [Saved](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=saved).

**Everywhere.** Name 42 characters, court 80. Cloud has no limit on people, so say so and show no number. Self-hosted: four to sixteen, never below the people already in. If it changed somewhere else while they were typing, keep what they typed and let them pick, the same as your card.

**Web.** SettingsFields.tsx and useSaveSettings.ts.

### What time is it on court?

[`organiser/zone`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone)

You type the town you play in and see the time there. Today the phones show about 400 codes in a menu, in alphabetical order, starting a long way from yours.

States: [Near you first](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=start), [Typing a town](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=search), [No such town](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=none), [Use it?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=check).

**Everywhere.** Rows are town, country, difference from now and the clock there. Search towns and countries in the person’s language, ignoring accents, and match towns that aren’t zone names (Málaga uses Madrid) from a small list shipped with the app. Current zone and the device’s zone first. The question says that booked matches don’t move.

**Web.** ZoneField in TimeZone.tsx has search already: add countries, clocks and the town list.

### Chat, photos and old results

[`organiser/rules`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules)

Turning chat off deletes every message, so it asks at the switch, by itself, with the count. Today three switches share one Save and the warning comes at the end.

States: [As they are](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=on), [Turn chat off?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=chat), [Turn photos off?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=photos), [Changed somewhere else](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=stale).

**Everywhere.** Each switch saves by itself. Off for chat or photos asks first, and the switch goes back if you cancel. If the settings changed meanwhile, reload them and ask again. Never delete on an old answer. Counts come from the server.

**Web.** SettingsFields.tsx. Red for the deleting button, not lime.

### Who rests first?

[`organiser/order`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Forder)

It says what the list is for, and when it stops mattering, before you spend five minutes on it.

States: [As it is](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Forder?state=list), [Moved, not saved](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Forder?state=moved).

**Everywhere.** Arrows always work. Dragging is an extra. Announce “Jay is second of eight”. Never changes a saved draw.

**Web.** Organiser.tsx.

### Match history

[`organiser/history`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhistory)

A year at a glance, and the spreadsheet says what it isn’t.

States: [96 matches](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhistory?state=some), [Nothing yet](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhistory?state=none).

**Everywhere.** Counts per month come from the season data already sent. Saving a spreadsheet isn’t a backup and frees no space.

**Web.** history.ts and csv export.

### Members

[`organiser/members`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers)

You pick a face, then what to do. Today it’s a dropdown already set to Finn, with “Remove Finn” under it.

States: [Everyone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers?state=list), [Nico chosen](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers?state=one), [Just you](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers?state=alone).

**Everywhere.** Nobody is chosen for you on a phone. The name and face stay beside every action and on every question after it.

**Web.** MemberControls.tsx. On a wide screen the actions sit beside the list.

### Get someone back in

[`organiser/reconnect`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect)

It says what happens to the other person’s devices before the link exists, and who to send it to after.

States: [Before](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=make), [Link ready](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=ready), [Copied](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=copied), [Not made](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=failed).

**Everywhere.** Works once, 24 hours. Never show the link itself. Name the person and the squad on every step, and say “This is my profile” on the other end, not “I own this squad”.

**Web.** MemberControls.tsx.

### Hand over the squad

[`organiser/handover`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover)

Finn gets a page that says what running a squad means, instead of a strip on Home with a button so narrow that “Accept” breaks in two.

States: [Choose someone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=choose), [Offer it?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=confirm), [Waiting for Finn](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=waiting), [Finn’s offer](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=offer), [Offer’s gone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=gone), [Finn runs it now](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=took).

**Everywhere.** The offer lasts 24 hours and the sender stays in charge until it’s accepted. After accepting, the next thing is saving a way back in. An offer that’s gone says nothing changed.

**Web.** MemberControls.tsx, and the offer from Home.tsx.

### Remove someone

[`organiser/remove`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove)

What goes, what stays, and a smaller step if that’s what you meant. When it can’t be done yet, it says why and takes you there.

States: [Before (no Cup running)](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=ask), [Sure?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=sure), [Removed](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=done), [In the Cup](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=cup), [Score not agreed](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=score).

**Everywhere.** Blocked while they’re in the current Cup or in a score that isn’t agreed: check before showing the button. Winter Cup is on, so the real app would show “In the Cup” today. Results keep the person’s name.

**Web.** MemberControls.tsx.

### Storage

[`organiser/storage`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage)

It opens with whether you need to do anything. When you do, there’s one thing to press, and it shows exactly which chats go before any do.

States: [Plenty of room · self-hosted](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=fine), [Keep chat · Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=retention), [Confirm chat retention · Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=preview), [Chat retention saved · Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=updated), [Over 80%](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=warn), [Over 90%](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=full), [How long to keep chat](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=choose), [72 chats would go](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=review), [Nothing would go](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=year), [Count’s out of date](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=stale), [Deleted](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=done), [No limit](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=host).

**Everywhere.** Only self-hosted squads with a limit see a meter. Show the configured amount. Cloud organisers choose chat retention from chat rules, with counts and confirmations only. Never show a storage target on Cloud. On a server with a limit, warn at 80%. Past 90%, photos, chat, old results and style stop, and matches and scores don’t. Draw the 90% line on the bar. Choosing a time only asks the server for a count. Delete against the version that was counted: if it moved, show “out of date” and count again. Say when nothing would go. A spreadsheet or removing someone frees nothing.

**Web.** Hosting.tsx.

### Your server

[`organiser/hosting`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting)

One line says whether to do anything. It never looks as if this app can install an update, because it can’t.

States: [Up to date](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=now), [Checking](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=checking), [A newer one](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=newer), [Needs newer apps](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=match), [Couldn’t check](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=unavailable), [Nothing released](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=none).

**Everywhere.** Self-hosted only. Checks when pressed, never by itself. List exactly what the usage counts send, beside the switch, off unless turned on.

**Web.** HostUpdate.tsx and Hosting.tsx.

### Delete the squad

[`organiser/delete`](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete)

The way out that keeps everyone’s results comes first. Then exactly what goes, with the numbers.

States: [Before](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=read), [Name typed](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=typed), [Sure?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=sure), [Deleting](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=busy), [Didn’t work](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=failed).

**Everywhere.** The button works only when the name matches exactly. Say that passes aren’t cancelled. If it fails, say nothing was deleted.

**Web.** Hosting.tsx.

## Safety

### Block or report

[`squad/safety`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety)

Its own calm page, with who gets told on every row. Today it’s a folded list with no icons where “Block this player” and “Pause posting” look like the same kind of thing.

States: [You’re a player](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=player), [Block?](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=block), [Blocked](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=blocked), [It’s the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=boss), [You run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=organiser), [Remove the photo?](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=photo), [Pause posting?](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=pause), [Posting is paused](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=paused).

**Everywhere.** Neutral colours here whatever the squad’s style. Never tell the other person. Pausing clears the photo and phrases: say it before, and say they don’t come back. Players see block and report. Organisers see block, pause and remove. For the organiser’s own profile, reports go to support or the host.

**Web.** Safety.tsx.

### Report someone

[`squad/report`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport)

You see what’s being sent, who gets it and whether they’ll know it was you, before you send it.

States: [A person](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=person), [Their photo](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=photo), [Sending](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=sending), [Not sent](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=failed), [Sent](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=sent), [Eight already open](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=full).

**Everywhere.** The organiser sees who reported today, so say so plainly. Photo reports need a photo. The limit is eight open reports each. No mark ever shows on the other person’s profile. An open report counts as something for the organiser to do, on the bell and in Run the squad, until it’s dealt with.

**Web.** Safety.tsx.

### Report the organiser

[`squad/report-organiser`](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport-organiser)

It never goes to the person it’s about, and on a private server it says honestly that we can’t help.

States: [On Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport-organiser?state=cloud), [On somebody’s server](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport-organiser?state=host).

**Everywhere.** Cloud: opens support with the squad and person filled in. Self-hosted: contact advice only.

## Alerts, help and odd moments

### Inbox

[`inbox`](https://itsmemeworks.github.io/padel-riot/design/#s/inbox)

One ticket for each night, newest news first, with the one thing it needs from you. Today every reply, score and device is its own card, so what needs doing is buried under what doesn’t.

States: [Two things need you](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=new), [Up to date](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=quiet), [A new squad](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=empty), [It was about a cancelled match](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=gone).

**Everywhere.** Group the last 90 notices by match id. One ticket per match, coloured by where that night is up to, with its latest line, a count of the rest and a single action worked out from the match state (not from the notice). Notices with no match go under “The squad”. Join requests keep one-press approval, with the four-digit check behind “Not sure it’s Indi?”. Opening a ticket marks that night’s notices read. A notice whose match has gone shows the toast and stays on the inbox. An open report is something for the organiser to do, so it counts too. A sealed draw never gives away the teams here, in an alert or in chat.

**Web.** Controls.tsx. Route /inbox, list left and detail right from 1000 px, arrow keys move between nights, Enter opens. Unread is a dot and a hidden word, never colour alone.

**Movement.** Drop in.

### Alert settings

[`alerts`](https://itsmemeworks.github.io/padel-riot/design/#s/alerts)

It says what this device can really do on this host, shows the actual lock-screen wording, and lists what never sends an alert. Today the app promises chat alerts the server doesn’t send.

States: [Can be turned on](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=ask), [On for this device](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=on), [Blocked in settings](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=blocked), [This host can’t send them](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=host).

**Everywhere.** Pick the state from three facts, in this order: can this host and build send, has the system allowed it, is this squad’s subscription on. Chat isn’t in the push filter (server/push.ts, needsAlert), so remove “and chat” from every string. Mute chat only hides chat notices in the inbox, across devices. Say that. Lock-screen bodies stay generic: no names, scores or venues. All bodies need the ten languages; the native sender still has English literals. No native test button until there is a delivery check. Self-hosted native never offers push.

**Web.** browserAlerts.ts and the alerts part of Controls.tsx. “Host” here means no sender keys are configured. Send a test appears only once this browser is subscribed.

### Asking for permission

[`alerts/ask`](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask)

We ask straight after a yes, when “are the teams out?” is a real question, and show the exact alert you’d get. The system prompt only appears if you’ve already said you want it, because it can only be asked once.

States: [After your first yes](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=yes), [While you wait to be let in](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=waiting), [The system’s own question](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=system), [They said no](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=declined).

**Everywhere.** Show once per squad after the first saved “I’m in”, or once on the waiting screen. Never at launch. “Not now” is remembered and never asked again here. The grey dashed sheet marks where the system draws its own prompt. Build nothing there. After a refusal go back to where they were with the toast.

**Web.** AfterReply.tsx and Waiting.tsx. requestPermission must run inside the click.

### Test or repair an alert

[`alerts/test`](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest), web only

“Sent” isn’t “arrived”, so it asks. If nothing came, one button sets it up again and tests, with the usual causes above it in the order worth trying.

States: [Ready to try](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=ready), [Sending](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=sending), [Sent, not proven](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=sent), [It arrived](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=here), [It didn’t arrive](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=repair).

**Everywhere.** Browser only. Add to native when the service can confirm delivery.

**Web.** browserAlerts.ts and Controls.tsx. Repair unsubscribes, subscribes again and sends a test in one press, replacing today’s “turn alerts off and on again”. Name the operating system’s own setting from the user agent. One test at a time, with the server’s limit shown as “try again in a minute”.

### Alerts on an iPhone browser

[`alerts/install`](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Finstall), web only

An iPhone browser can’t send alerts until the site is on the Home Screen, so the steps come before the switch, not after it fails.

**Web.** InstallGuide.tsx. Show only on iOS browsers that aren’t running from the Home Screen. Warn that the installed copy may need linking again.

### Private support

[`support`](https://itsmemeworks.github.io/padel-riot/design/#s/support)

It reads like a conversation, with where it’s up to at the top and who can see it in one line. An uncertain send asks you to check first, so support doesn’t get it twice.

States: [First message](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=new), [We replied](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=thread), [It may not have sent](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=unsure), [Sorted](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=solved), [Private link found](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=blocked).

**Everywhere.** Cloud only. 1,000 characters, last 50 messages, deleted after 90 quiet days. Status words: Waiting for us, We replied, Sorted. After a dropped send, re-read the thread before offering to send again. Refuse text that looks like an invite, recovery or device link and keep it in the box. Keep unsent text on the device.

**Web.** The support view reached from Hosting.tsx and Controls.tsx. Facts sit in a side pane from 1000 px. Status changes are announced once.

### Help and privacy

[`help`](https://itsmemeworks.github.io/padel-riot/design/#s/help)

The first thing it settles is who can help you: us, or the person who runs your server. Everything else is a short list.

States: [Cloud](https://itsmemeworks.github.io/padel-riot/design/#s/help?state=cloud), [Self-hosted](https://itsmemeworks.github.io/padel-riot/design/#s/help?state=self), [Not signed in](https://itsmemeworks.github.io/padel-riot/design/#s/help?state=guest).

**Everywhere.** Choose the version from the server edition, not a setting. External pages open in the browser and say so. The self-hosted page never links to Cloud support or passes. The address shown is the current host.

**Web.** Controls.tsx and Lobby.tsx. The guest version keeps the private support code flow.

### A new version is ready

[`system/update`](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fupdate), web only

One line above the page, not a panel that pushes the match down. It waits if you’re halfway through a score.

States: [Ready](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fupdate?state=ready), [Waiting for you to finish](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fupdate?state=busy).

**Web.** HostUpdate.tsx. One 52 px strip under the top bar. Hold the reload while a form is dirty or a write is in flight, then return to the same route and scroll position. Show it once per version. This loads the browser app only; it doesn’t update a self-hosted server.

### No signal

[`offline`](https://itsmemeworks.github.io/padel-riot/design/#s/offline)

You need the court, the time and who’s coming, so that’s what’s there. The colour drains out of the court and the time it was saved is in the first line, so it can’t be mistaken for live.

States: [Opened with no signal](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=saved), [Lost it while inside](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=lost), [A score that hasn’t sent](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=draft), [Nothing saved](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=empty).

**Everywhere.** Read only, up to four upcoming matches for this squad. The saved time is always visible. No queued replies, draws, chat or scores. An unsent score uses the existing seven-day draft and is labelled as only on this device. Reconnecting brings the colour back over 400 ms. A lost action says what the saved value still is.

**Web.** OfflineSchedule.tsx, offline.ts and scoreDraft.ts. Match the wording to native.

**Movement.** Lights down.

### You can’t open this

[`unavailable`](https://itsmemeworks.github.io/padel-riot/design/#s/unavailable)

Five different problems used to share one “Unavailable”. Each now says what happened, as far as we’re allowed to say, and gives the next step for that one.

States: [Missing or private](https://itsmemeworks.github.io/padel-riot/design/#s/unavailable?state=missing), [A cancelled match](https://itsmemeworks.github.io/padel-riot/design/#s/unavailable?state=cancelled), [No longer in the squad](https://itsmemeworks.github.io/padel-riot/design/#s/unavailable?state=removed), [An old invite](https://itsmemeworks.github.io/padel-riot/design/#s/unavailable?state=invite), [The server isn’t answering](https://itsmemeworks.github.io/padel-riot/design/#s/unavailable?state=host).

**Everywhere.** Unknown path and no permission must look identical, so the page never confirms that something exists. Only a member of the squad sees who cancelled and when. Removed is an access refusal, not a network failure. Old invites offer to message the sender through the share sheet; we don’t know who they are.

**Web.** Club.tsx, Lobby.tsx and Routes.tsx. Return the right status code and move focus to the headline.

### Opening the app

[`system/loading`](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Floading)

The court is there from the first frame and people drop onto it when they load. Nothing on screen suggests an empty squad.

**Everywhere.** Use the last known squad name and colour. Show bones only after 200 ms, and saved data instead of bones when there is any. No shimmer with reduced motion. Same sizes as the real content, so nothing jumps.

**Web.** Root.tsx. aria-busy on the region, one status message.

**Movement.** Drop in.

### Slow, broken, not yours

[`system/trouble`](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ftrouble)

Shared pages for every section to point to, so the same problem always looks and reads the same.

States: [Slow connection](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ftrouble?state=slow), [Server error](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ftrouble?state=error), [Not allowed](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ftrouble?state=denied), [Nothing found](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ftrouble?state=search), [Signed out](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ftrouble?state=out).

**Everywhere.** Slow shows after 4 seconds and keeps what’s on screen. Error is for 5xx only. Not allowed names the role, never the rule. Nothing found names the filters that are on and clears them. Signed out never says the profile is gone.

**Web.** ui.tsx. Move focus to the headline when a page replaces the content.

## Passes

### Your pass

[`pass`](https://itsmemeworks.github.io/padel-riot/design/#s/pass)

It leads with your own date, on a ticket with your name on it. What’s free either way sits beside what the pass pays for, so nobody has to work out whether the squad is about to stop.

States: [Free month](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=free), [Free month over, passes not on sale](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=notyet), [Looking it up](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=looking), [Active](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=active), [Cancelled, still covered](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=ending), [Ended](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=ended), [Bought in another store](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=elsewhere), [Self-hosted squad](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=self).

**Everywhere.** Every new squad gets its first month free, before and after passes go on sale. The invite, Start a squad and this page all say so, and all mean the same month.

**Movement.** Drop in.

### Subscribe monthly

[`pass/buy`](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy), iOS and Android only

One price, what it covers, when it renews and how to stop, before the button. The button names where you’re going next.

States: [The offer](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy?state=offer), [No price from the store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy?state=noprice), [Sales paused](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy?state=paused).

### Paying in the store

[`pass/store`](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore), iOS and Android only

The store’s sheet is the store’s. We design the minute either side of it: never “covered” until our server agrees, and never “try again” when you might have paid.

States: [The store takes over](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=sheet), [Checking](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=checking), [You’re covered](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=done), [They closed it](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=cancelled), [Waiting for approval](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=waiting), [We can’t tell](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=unsure).

**Movement.** Drop in.

### Link a pass

[`pass/link`](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink)

It asks the question people actually have, “where do you pay already?”, and shows both of you side by side before joining them.

States: [Choose the squad](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=pick), [No other squad here](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=none), [No active pass there](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=empty), [Is this you?](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=confirm), [Already linked](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=conflict), [Linked](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=linked).

**Everywhere.** Say what really happened: no pass there, a pass that covers somebody else, or no connection. Never one message for all three.

### Restore a pass

[`pass/restore`](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore), iOS and Android only

Restoring always ends in a clear answer. Finding nothing suggests the two likely reasons instead of offering to sell you another.

States: [Looking](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore?state=looking), [Found](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore?state=found), [Nothing there](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore?state=none), [Bought in the other store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore?state=other).

### Short of four passes

[`pass/short`](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort)

Four balls, a count and never a name. Your score stays put, and you only see something to buy if you’re the one who can fix it.

States: [You’re covered, someone isn’t](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=three), [You need one](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=you), [All four ready](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=ready), [The score’s waiting on Home](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=left).

**Movement.** Drop in.

### Paying in the browser

[`pass/web`](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb), web only

The renewal sits next to the price, and every way the payment can end has its own page. Today cancelling looks the same as never starting.

States: [How to pay](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=choose), [The provider takes over](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=card), [They closed it](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=cancelled), [Checking](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=checking), [Check first](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=unsure), [You’re covered](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=done), [Sales paused](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=paused), [Payment page won’t load](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=down).

### Did that go through?

[`system/unsure`](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure)

Four different problems, four different answers. Not knowing says check. A clash shows both versions. A draw that’s already happened is replayed, never repeated.

States: [We don’t know if it sent](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure?state=unknown), [Someone changed it first](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure?state=changed), [The draw’s already done](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure?state=drawn), [Saved, page still catching up](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure?state=saved).

**Everywhere.** Scope the message to the action that failed. Never re-send a draw, score, booking, message or payment without reading the item first. Keep the person’s text or score. A clash shows the accepted value beside theirs and needs a deliberate choice. If fields don’t overlap offer both.

**Web.** Club.tsx and api.ts.

### Toast, undo and leaving

[`system/feedback`](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ffeedback)

Toasts sit above the tab bar where your thumb already is, and never cover the title. “Undo” only appears where it really undoes. A failure says what the saved value still is.

States: [It worked](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ffeedback?state=saved), [Undo](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ffeedback?state=undo), [It didn’t](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ffeedback?state=failed), [Leaving with changes](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ffeedback?state=leave), [Kept as a draft](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Ffeedback?state=kept).

**Everywhere.** One toast at a time, 4 seconds, 8 with a button, paused while focused. Announce once. Never the only place an error is shown. Undo a reply by sending the earlier one, and only while the line-up isn’t locked: once it is, a change voids predictions and needs a confirmation instead. Ask before leaving only if something changed and can’t be kept.

**Web.** ui.tsx and Decision.tsx. Undo reachable by keyboard; Escape keeps you editing.

**Movement.** Toast.

### This server won’t work here

[`system/version`](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fversion), iOS and Android only

Says which side is out of date and who can fix it. Today a system alert says “Update this server” to someone who can’t.

States: [Server too old](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fversion?state=old), [App too old](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fversion?state=app), [Not one of ours](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Fversion?state=unknown).

**Everywhere.** Split the version check into server older, app older and not recognised. Players get a note to send to the host. Never suggest touching the database. The current squad stays selected until a new server passes.
