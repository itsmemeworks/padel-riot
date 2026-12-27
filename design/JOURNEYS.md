<!-- Made by `npm run design`. Change the screens in design/src/screens instead. -->

# Every journey

[Walk through them live](https://itsmemeworks.github.io/padel-riot/design/#journeys).

## Set a squad up

Maya, starting The Thursday Club. A named squad, a way back in and an invite.

1. Opens the app. The court lands, the ball bounces. Presses Start a squad. [First open](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=first)
2. Types the squad’s name and watches it get painted. [Start a squad](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=empty)
3. Adds a name and a court name, sees the coin land, and starts the squad. [Start a squad](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=typed)
4. One player, three empty places. Presses Put your mates on it. [Your squad, filling up](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fdone?state=one)
5. Checks the ticket and sends it to the group chat. [Invite players](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=first)
6. Sees the message as it’ll look, then picks where to send it. [Send the invite](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Fsend)
7. Saves the private link when reminded. [Save your way back in](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=fresh)
8. Sets the usual court and the house rules. [House rules](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish?state=cloud)

When it doesn’t go to plan:

- **It doesn’t go through.** Nothing was made. Both names are still there to try again. [Start a squad](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=failed)
- **Maya’s offline.** The demo still works. Starting a squad waits for a connection. [First open](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=offline)
- **Maya closes the private link before saving it.** It can’t be shown again, so they make a new one. [Save your way back in](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=gone)
- **Maya turns photos off.** It says everybody’s photo will be deleted before it happens. [House rules](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish?state=photos)

## Join from an invite

Alba, sent a link by Maya. Get in, look like themselves, and answer for Thursday.

1. Opens the link from the group chat. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=checking)
2. Sees who’s asking, the squad and the faces. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=open)
3. Types “Alba”. Their coin turns up at the gate. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=typing)
4. Waits outside the court. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=asked)
5. Adds a photo and moves it into place. [Make your coin](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=crop)
6. Chooses sand and “Tranquila.” [Make your coin](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fcoin?state=done)
7. Asks to be told, and allows it. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=permission)
8. Puts the phone away. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=on)
9. Hops on to the court. Says yes to Thursday. [You’re in](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin?state=live)
10. Has a look at how it all works. [How it works](https://itsmemeworks.github.io/padel-riot/design/#s/tour?state=p1)

When it doesn’t go to plan:

- **There’s already a Finn.** Choose another name, or say you’re that Finn and add this device. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=taken)
- **The squad’s full.** It says so before they type anything, and who can fix it. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=full)
- **The invite’s run out or been swapped.** Paste a new one, or come back as an existing player. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=expired)
- **Signal drops.** Nothing was sent. Try again keeps the invite. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=offline)
- **Alba’s already in this squad.** Straight through, no form. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=already)
- **Alba says no to alerts.** It says how to change that, and that opening the app works too. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=blocked)
- **The server can’t send alerts.** It says to come back and that they’ll go straight in. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=none)
- **Photos are off.** The court has the squad’s name and no faces. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=plain)
- **Maya never answers.** After a day it says so and offers to ask again. [Not signed in any more](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended?state=expired)
- **Maya says no.** It says the request is closed without guessing why. [Not signed in any more](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended?state=declined)
- **Alba changes their mind.** Takes the request back. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=withdraw)
- **Let in while the app was closed.** A shorter arrival plays on the next open. [You’re in](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin?state=later)

## Let somebody in

Maya, the organiser. Let in the right people and nobody else.

1. Opens the notification. Two people are at the gate. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=two)
2. Lets Alba in and watches them land. [They’re in](https://itsmemeworks.github.io/padel-riot/design/#s/requests%2Fin?state=alba)
3. Isn’t sure about Indi. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=one)
4. Messages Indi and compares the number. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=check)
5. It matches. Indi’s in. [They’re in](https://itsmemeworks.github.io/padel-riot/design/#s/requests%2Fin?state=indi)

When it doesn’t go to plan:

- **Maya doesn’t know them.** Turns them away, and is told they can ask again while the link works. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=decline)
- **There’s already an Indi.** Letting in is blocked, with what to ask for. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=clash)
- **The squad’s full.** Make room first. Indi stays in the queue. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=full)
- **Maya leaves it more than a day.** The request has run out. The same link still works. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=gone)
- **Nobody’s asked.** Send the invite again. [Who’s at the gate](https://itsmemeworks.github.io/padel-riot/design/#s/requests?state=none)

## Look after the invite

Maya, the organiser. Control who can ask to join.

1. Makes an invite. [Invite players](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=none)
2. The ticket lands. [Invite players](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=fresh)
3. Shows the code to somebody at the court. [Show a code](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Fqr)
4. It got forwarded too far, so swaps it. [Swap for a new link](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Freplace)
5. Everybody’s in. Cancels it. [Cancel the invite](https://itsmemeworks.github.io/padel-riot/design/#s/invite%2Fcancel)

When it doesn’t go to plan:

- **The squad’s full.** Make more room first. [Invite players](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=full)
- **It’s the demo.** Invites need a real squad, so it offers to start one. [Invite players](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=demo)
- **Finn, who isn’t the organiser, wants to invite someone.** Finn doesn’t get this page. The Squad tab tells them to ask Maya. [Invite players](https://itsmemeworks.github.io/padel-riot/design/#s/invite?state=none)

## Two squads, one phone

Maya, also in Lunch Smashers. Open the right one.

1. Opens the app. [Opening the app](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=finding)
2. Presses the squad name, then picks a court. [Your squads](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=several)

When it doesn’t go to plan:

- **One request is still open.** It’s in the list with who has to answer. [Your squads](https://itsmemeworks.github.io/padel-riot/design/#s/squads?state=waiting)
- **No signal.** Thursday’s details are still there. [Opening the app](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=offline)
- **The server doesn’t answer.** Try again, or open another squad. [Opening the app](https://itsmemeworks.github.io/padel-riot/design/#s/launch?state=broken)

## Come back on a new phone

Ruby, whose old phone went in the sea. Be Ruby again, not a second Ruby.

1. Says they’ve played here before. [Got a link](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=before)
2. Pastes the private link they saved. [Got a link](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=empty)
3. Sees their own coin and squad. Ticks “This is my profile”. [Is this you?](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=ask)
4. Back in, and signed out everywhere else. [Is this you?](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=done)
5. Saves the new link. [Save your way back in](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Fkey?state=player)

When it doesn’t go to plan:

- **The link’s an old one.** Paste a newer one, or ask Maya to reconnect them. [Is this you?](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=old)
- **It’s Maya, the organiser.** It also says the invite and requests will be cleared. [Is this you?](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=organiser)
- **No signal.** Nothing’s changed. The link still works. [Is this you?](https://itsmemeworks.github.io/padel-riot/design/#s/recover?state=offline)
- **Ruby never saved a link.** Asks for help without signing in. [Help without signing in](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=new)

## Add a laptop

Nico, already in on a phone. Use both.

1. Pastes the link made on the phone. [Got a link](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fpaste?state=device)
2. Checks the name and squad. [Add this device](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=ask)
3. Signed in on both. [Add this device](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=done)

When it doesn’t go to plan:

- **More than ten minutes have passed.** Make another on the phone. [Add this device](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=used)
- **Eight devices already.** Sign one out first. [Add this device](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=limit)
- **The server can’t say whose link it is.** It says it’s for one player in one squad, and to stop if they didn’t make it. [Add this device](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=plain)
- **This device gets signed out later.** What happened, how to get back, and what still works. [Not signed in any more](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fended?state=out)

## Look round first

Liv, not convinced yet. Try it without asking anyone.

1. Presses through what it does. [First open](https://itsmemeworks.github.io/padel-riot/design/#s/welcome?state=table)
2. Borrows eight mates and tries the draw. [The demo](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=home)
3. Plays as Finn, with twelve people. [The demo](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=options)
4. Has seen enough and starts a squad. [The demo](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=leave)

When it doesn’t go to plan:

- **Liv’s made a mess of it.** It goes back to how it was. Real squads aren’t touched. [The demo](https://itsmemeworks.github.io/padel-riot/design/#s/demo?state=reset)

## Run it on your own server

Max, who would rather. A working server with a squad on it.

1. Practises first. [Practice run](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=name)
2. Lets a pretend Finn in. [Practice run](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fpractice?state=knock)
3. Follows three steps. [Run it yourself](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Finstall?state=browser)
4. Opens the new address. [Your own server](https://itsmemeworks.github.io/padel-riot/design/#s/host?state=fresh)
5. Enters the setup code. [Setup code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=empty)
6. Names the squad. [Start a squad](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=host)
7. Sets how many can join. [House rules](https://itsmemeworks.github.io/padel-riot/design/#s/start%2Ffinish?state=host)

When it doesn’t go to plan:

- **No database connected.** Three steps to connect one. [Server needs attention](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=database)
- **Wrong database.** Nothing was changed in it. Use an empty one. [Server needs attention](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=wrong)
- **The database is down.** Wait, then check again. [Server needs attention](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=unavailable)
- **No code was set.** Add one and deploy. [Server needs attention](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Ftrouble?state=missing)
- **Max lost the code.** Replace it, depending on how it was installed. [Setup code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=lost)
- **The code’s wrong.** It says so and keeps what was typed. [Setup code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=wrong)
- **Somebody set it up already.** Get back in with a link instead. [Setup code](https://itsmemeworks.github.io/padel-riot/design/#s/host%2Fcode?state=used)

## Switch server in the app

Zoe, joining Max’s server. Open an invite from another server.

1. Opens the invite. It’s for a different server. [Invite for another server](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Felsewhere)
2. Checks the address. [Choose a server](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=found)
3. The invite’s still there. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=open)

When it doesn’t go to plan:

- **Nothing answers.** Still on the old server. Nothing lost. [Choose a server](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=failed)
- **The server’s too old.** Its website still works. [Choose a server](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fserver?state=old)
- **The server already has a squad and Zoe has no invite.** They’ll need a link. [Your own server](https://itsmemeworks.github.io/padel-riot/design/#s/host?state=ready)

## Put the website on a phone

Finn, on an iPhone. An icon, and alerts that work.

1. Follows the three drawn steps. [Put it on your phone](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=iphone)
2. Opens it from the icon and links it. [Add this device](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flink?state=ask)
3. Closes the tab. [Put it on your phone](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=done)

When it doesn’t go to plan:

- **Finn opened it inside a chat app.** Copy the link and open it in Safari. [Put it on your phone](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=inside)
- **It’s Android.** One press. [Put it on your phone](https://itsmemeworks.github.io/padel-riot/design/#s/install?state=android)

## Read it in your own language

Alba, who’d rather have Español. Change language and appearance before signing in.

1. Opens the corner button and chooses night. [Before you start](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Foptions?state=cloud)
2. Chooses Español. [Language](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flanguage?state=pick)

When it doesn’t go to plan:

- **The language doesn’t download.** Stays in English. Choosing it again tries again. [Language](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Flanguage?state=failed)

## Get help or be deleted without signing in

Jay, who left last year. Remove their profile without the app.

1. Reads who can see what. [Who can see what](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fabout?state=cloud)
2. Says which squad and which name. [Delete my profile, from outside](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fdelete?state=ask)
3. Copies the private code. [Delete my profile, from outside](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fdelete?state=sent)
4. Comes back later with the code. [Help without signing in](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=look)
5. Reads the answer. [Help without signing in](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=reply)

When it doesn’t go to plan:

- **The code doesn’t work.** Check it’s all there. Quiet conversations go after 90 days. [Help without signing in](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=bad)
- **It’s not about deleting.** Write to a person. [Help without signing in](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fhelp?state=new)
- **The squad’s on its own server.** Whoever runs it holds the data, so ask them. [Who can see what](https://itsmemeworks.github.io/padel-riot/design/#s/door%2Fabout?state=host)

## From nobody to a first match

Maya, who’s just started a squad. Four people, one night, one agreed score.

1. Names the squad. [Start a squad](https://itsmemeworks.github.io/padel-riot/design/#s/start?state=typed)
2. Is asked who they play with. [Who do you play with?](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates?state=empty)
3. Puts three mates on the court in chalk. [Who do you play with?](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmates?state=three)
4. Presses to draw the teams. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=four)
5. Gets Jay. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=teams)
6. Decides who wins. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=score)
7. Enjoys it far too much. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=won)
8. Finds out none of it’s real yet. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=end)
9. Sends the message. [Get them in](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsend?state=cheeky)
10. Uses the wait to ask about nights. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=sent)
11. Lets Jay in. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=gate)
12. Watches the chalk go solid. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=two)
13. Has four and needs a night. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=four)
14. Sees Thursday works. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=works)
15. Finds out what to ask the club for. [Book it at your club](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbook?state=how)
16. Pastes the booking. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=read)
17. Knows what happens on the night. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=booked)
18. Draws the teams at the court. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=tonight)
19. Adds the score. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=score)
20. Gets a league, a badge and next week. [The first result](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fresult?state=won)

When it doesn’t go to plan:

- **Skips the names.** Home still works, with question marks. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=blank)
- **There are five of them.** The pretend night includes the sit-out. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=five)
- **Nobody joins for a day.** A better message, with a night in it. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=stuck)
- **The club’s full.** The next best night. [Book it at your club](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbook?state=full)
- **They’ve played for years.** Bring the old scores in. [Matches, before the first](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches?state=results)
- **They lose the first one.** A badge anyway. [The first result](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fresult?state=lost)

## Invited, and playing by Thursday

Zoe, sent a link by Maya. In the squad and in a match.

1. Opens the link. [The invitation](https://itsmemeworks.github.io/padel-riot/design/#s/join?state=open)
2. Waits to be let in. [At the gate](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fwaiting?state=asked)
3. Plays a pretend night while waiting. [A pretend night](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Ftaste?state=guest)
4. Gets let in. [You’re in](https://itsmemeworks.github.io/padel-riot/design/#s/join%2Fin?state=live)
5. Picks the nights they can do. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-poll)
6. Says yes and makes it four. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-on)
7. Loses, gets a badge, books a rematch. [The first result](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fresult?state=lost)

When it doesn’t go to plan:

- **Nothing’s booked.** Anyone can start one. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-nothing)
- **There aren’t four yet.** Says when they’re free. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-short)
- **The squad’s been going for months.** A clean record, and who to watch. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=p-busy)
- **They open Stats first.** A chalk place at the bottom of the table. [Stats, before the first result](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=mine)

## A nose round an empty app

Maya, pressing everything. See what each part is for.

1. Starts here. [Home, before the first match](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fhome?state=alone)
2. Sees what a match needs. [Matches, before the first](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fmatches?state=none)
3. Finds out how a Cup works. [The Cup, before there are four](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fcup?state=two)
4. Runs a pretend season. [Stats, before the first result](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=level)
5. Goes back to level. [Stats, before the first result](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fstats?state=after)
6. Sees who’s missing. [Squad, before they join](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=alone)
7. Picks out a first badge. [Badges, before the first](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fbadges)

## Say yes to Thursday

Maya. Reply, and clear whatever else is waiting.

1. Presses I’m in under the court. Maya drops into the gap. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=open)
2. Sees that’s four. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=in)
3. On a busier day, answers Zoe with one tick and moves on. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=busy)

When it doesn’t go to plan:

- **There’s no signal.** Saved nights can be read. Replying waits until the squad’s reachable, and nothing is queued. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=offline)
- **The connection’s slow.** The page stays up with the time it was last right. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=lag)
- **The time moves afterwards.** The reply is cleared and Home asks again. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=open)

## Find a night that works

Finn. Four people on the same evening next week.

1. Presses Find a night. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=quiet)
2. Leaves the dates alone and presses Ask everyone. [Find a night](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=week)
3. Drops the link in the group chat. [Find a night](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=sent)
4. Comes back to five free on Tuesday. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=best)
5. Books with the club, sets the time and tells everyone. [The night that won](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=ready)
6. Everyone’s asked for a real reply. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=saved)

When it doesn’t go to plan:

- **Somebody’s already asking about those dates.** Opens that poll instead. [Find a night](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=same)
- **Eight polls are open.** Shows them, with the ones Finn can close. [Find a night](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fnew?state=full)
- **No time gets to four.** Shows the closest and who hasn’t said. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=short)
- **The club only had 16:00.** Refuses, because nobody voted for the afternoon. [The night that won](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=wrong)
- **Somebody added the same court first.** Opens the one that’s there. [The night that won](https://itsmemeworks.github.io/padel-riot/design/#s/poll%2Fbook?state=clash)

## Answer a poll with one thumb

Maya. Say when you’re free in under ten seconds.

1. Presses Pick times next to Finn. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=open)
2. Sees Tuesday has three and sweeps down the evenings. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=paint)
3. Watches a ball land on Tuesday, then presses Send. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=painted)
4. Gets a quiet confirmation. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=saved)

When it doesn’t go to plan:

- **Nothing works.** Says so, which isn’t the same as not answering. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=none)
- **You answered on another phone.** Shows the newest answer and asks you to send again. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=stale)
- **It closed while you were choosing.** Goes to the match it turned into. [The poll](https://itsmemeworks.github.io/padel-riot/design/#s/poll?state=closed)

## Ask about Sunday morning

Zoe. A quick yes or no for one time.

1. Picks Sunday at ten and asks. [Ask about one time](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fnew)
2. Shares it. [Who’s free?](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=yours)
3. Four can. [Who’s free?](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=four)
4. Adds the court and tells everyone. [Turn it into a booking](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fbook)

When it doesn’t go to plan:

- **Zoe changes plans.** Closes it. Nothing’s booked. [Close the question](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fclose)
- **Sunday arrives with two.** It closes itself and offers another night. [Who’s free?](https://itsmemeworks.github.io/padel-riot/design/#s/ask?state=gone)

## Add a court from a message

Maya. Get a booking in without typing.

1. Presses Got a court. [Matches: coming up](https://itsmemeworks.github.io/padel-riot/design/#s/matches?state=open)
2. Presses Paste the message. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=start)
3. Checks the ticket against the colours. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=read)
4. Everyone’s asked. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=saved)

When it doesn’t go to plan:

- **The weekday and the date disagree.** Asks which one. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=odd)
- **It’s only a link.** Keeps the link and asks when. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=link)
- **It’s a screenshot.** Reads it on the phone and flags the guess. [Read a screenshot](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fshot?state=read)
- **The picture has two times in it.** Asks for a crop, or type it in. [Read a screenshot](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fshot?state=lost)
- **It’s a whole calendar.** Asks for a single event. [A calendar file](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Ffile?state=many)
- **Finn already added it.** Opens Finn’s. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=clash)
- **It’s already happened.** Offers to add the score. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=past)
- **You leave halfway.** Asks first. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=leaving)

## All eight turn up

Maya. Two courts, one evening.

1. Turns on Two courts. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=typed)
2. Picks the second court and sends. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=two)
3. One question goes to everybody. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=saved)

When it doesn’t go to plan:

- **Both courts have the same number.** The first court isn’t offered as the second. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=two)

## The club moved your court

Maya. Change the time without surprising anyone.

1. Opens More, then Change the booking. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match)
2. Picks Friday at eight. [Change a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=edit)
3. Sees five replies will go, and presses Move it and ask again. [Change a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=moved)

When it doesn’t go to plan:

- **That court’s taken.** Says who has it. [Change a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=clash)
- **The four’s already picked.** Locks the time and keeps all replies while the place, court or link changes. [Change a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fedit?state=locked)
- **It’s off altogether.** Names what’s lost, and that the club still needs telling. [Cancel a match](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fcancel)

## Add a Cup night

Maya. A court for the Winter Cup.

1. Checks who has places left and adds the court. It counts when the four are picked. [Add a Cup night](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup?state=new)
2. Everyone’s asked. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=saved)

When it doesn’t go to plan:

- **The club moves it.** The teams stay as drawn. [Add a Cup night](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup?state=move)
- **The four would play too many.** Play a friendly or check who’s in. Players change their own replies. [Add a Cup night](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fcup?state=friendly)

## Same time next week

Finn. Next week sorted before leaving the club.

1. Presses Same time next week. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=lost)
2. Checks the ticket and tells everyone. [Same time next week](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fagain)
3. Everyone’s asked. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew?state=saved)

When it doesn’t go to plan:

- **There’s no court yet.** Asks who’s free first. [Ask about one time](https://itsmemeworks.github.io/padel-riot/design/#s/ask%2Fnew)

## Settle an argument about last year

Jay. Find one old match.

1. Scans December. [Matches: results](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=all)
2. Picks two faces. [Find a match](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Ffilter)
3. Finds it. [Matches: results](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=won)

When it doesn’t go to plan:

- **Nothing matches.** Clears the search in one press. [Matches: results](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=nothing)
- **It’s further back.** Loads the next month and keeps the place. [Matches: results](https://itsmemeworks.github.io/padel-riot/design/#s/matches%2Fresults?state=older)

## Bring in the old spreadsheet

Maya. Six months of results before the app.

1. Drops the file in. [Bring in old results](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=start)
2. Fixes two rows where they are. [Bring in old results](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=check)
3. Brings in six. [Bring in old results](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=ready)
4. Sees the new total. [Bring in old results](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=done)

When it doesn’t go to plan:

- **It’s a PDF.** Says what to save it as. [Bring in old results](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=unreadable)
- **Somebody in it needs a pass.** Shows six of eight, never who. [Bring in old results](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fimport?state=cover)
- **There’s only one.** Four faces on a court and a score. [Add a past result](https://itsmemeworks.github.io/padel-riot/design/#s/nights%2Fpast?state=who)

## From five yeses to two teams

Maya, organiser. Pick the four and the teams without a row.

1. Sees five faces and four places. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=five)
2. Sees Liv has played six since a rest, and rests Liv. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=turns)
3. Watches it with everyone else. [The sit-out draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=live)
4. Chooses a straight draw. [Who’s with who?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=draw)
5. Gets Finn. [The team draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=live)
6. Tells Jay to bring a towel. [Match chat](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=teams)

When it doesn’t go to plan:

- **Finn presses it first.** Maya watches Finn’s draw. There’s only one. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=beaten)
- **The signal drops while it’s sending.** Check before trying again. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=unsure)
- **Exactly four said yes.** Nobody sits out, so there’s no show. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=four)
- **The Cup says someone else rests.** It gives the reason, and the button names them. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=cup)
- **The Cup line-up breaks the equal count.** Play it as a friendly. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=blocked)
- **Motion is turned down.** Straight to the result. [The sit-out draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=still)

## Missing the draw

Finn, stuck at work. See the draw without having it spoiled.

1. Opens the match at ten and isn’t told. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=sealed)
2. Watches the same draw. [The team draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fteams?state=later)
3. Checks how Liv ended up resting. [Pick history](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=list)
4. Reads the reason and moves on. [Pick history](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=record)

When it doesn’t go to plan:

- **Finn opens it while it’s running.** Joins at the same moment as everyone else. [The sit-out draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=joined)
- **The signature won’t check.** Says so and who to ask. [Pick history](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fpicks?state=bad)

## Resting, and making the best of it

Liv, sitting out. Stay part of the night.

1. Finds out, with a bench. [The sit-out draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=liv)
2. Goes on call. [In reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=join)
3. Sees the teams. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=bench)
4. Calls it 2–1 to Maya and Finn. [Call the score](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=bench)
5. Sees everyone’s calls at seven. [Call the score](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=revealed)
6. Takes all five points. [Call the score](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=settled)

When it doesn’t go to plan:

- **The line-up changes.** Every call goes, so Liv makes it again. [Call the score](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=wiped)
- **Nobody calls it.** Closed. No points. [Call the score](https://itsmemeworks.github.io/padel-riot/design/#s/predict?state=missed)

## Zoe drops out the day before

Zoe, then Liv. Keep the match on.

1. Zoe gives up the place. [Give up my place](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fleave?state=asked)
2. Liv has an hour to answer, and does. [In reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=turn)
3. Everyone sees Liv in Zoe’s place. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=changed)
4. Maya draws new teams. [Who’s with who?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpairs?state=again)

When it doesn’t go to plan:

- **It’s twenty to ten at night.** The clock stops at ten and starts again at eight. [In reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=paused)
- **Liv doesn’t answer.** Nico’s asked, then it opens to all. [In reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=missed)
- **There’s nobody in reserve.** Maya nudges whoever hasn’t replied. [In reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=none)
- **It’s past the cut-off.** No more offers. [In reserve](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Freserve?state=late)

## Zoe’s hurt ten minutes in

Maya and Liv, at the club. Get Liv on court.

1. Maya presses Someone can’t play. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=playing)
2. Zoe, hurt, ask Liv. [Someone can’t play](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=form)
3. Liv says yes from the bench. [Someone can’t play](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=asked)
4. Liv takes Zoe’s spot. The other players keep their places and score calls are cleared. [Someone can’t play](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=done)

When it doesn’t go to plan:

- **Liv doesn’t see it.** Nothing changes. Ask someone else. [Someone can’t play](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fswap?state=expired)
- **Only three ever said yes.** Maya puts the real four on court afterwards. [Who played?](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fplayed?state=three)

## A bit of chat

Jay. Have the last word.

1. Presses the last message. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=teams)
2. Swipes a message to reply. [Match chat](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=reply)
3. Laughs at Finn. [Message actions](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Factions?state=picked)
4. Loses, and blames the wind. [Excuse of the night](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Fexcuse?state=ready)
5. Sees it land on a card. [Match chat](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=excuse)

When it doesn’t go to plan:

- **It doesn’t send.** It stays put. Press to try again. [Match chat](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=failed)
- **Jay wanders off mid-sentence.** The words are still there. [Match chat](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=draft)
- **Someone goes too far.** Maya sees it, Jay isn’t told. [Report a message](https://itsmemeworks.github.io/padel-riot/design/#s/chat%2Freport?state=ask)
- **Chat’s been switched off.** Says who can turn it back on. [Match chat](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fchat?state=offMember)

## Nine people, two courts

Maya. Get nearly everyone a game.

1. Sees nine people and eight places. [The match](https://itsmemeworks.github.io/padel-riot/design/#s/match?state=two)
2. Fills both courts. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=two)
3. Watches eight people land. [The sit-out draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest?state=two)

When it doesn’t go to plan:

- **There’s only one court for eight.** Social eight: 14 short games, seven each. [Who sits out?](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Fpick?state=social)

## From the last point to “You won”

Maya. Get the score in before anyone leaves the court.

1. Sees “So, who won?” and presses Add the score. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=score)
2. Presses Maya and Finn for set one. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=start)
3. Presses 4. The board says 6–4. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=got)
4. Presses Jay and Zoe, then 3, because it went the other way. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=second)
5. Presses Maya and Finn, then 5. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=third)
6. Reads it back and sends it. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=done)
7. Watches the first stamp land. [Waiting for the others](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=one)
8. Three agreed. Just Zoe. [Waiting for the others](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=three)
9. The last stamp lands. [Waiting for the others](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=all)
10. Goes top. [You won](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fwon?state=top)
11. Sends the proof. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=court)

When it doesn’t go to plan:

- **No signal at the court.** The score stays on the phone and the send button waits. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=offline)
- **The send times out.** Checks the match first, so it can’t be added twice. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=unsure)
- **Jay sent one while Maya was typing.** Shows Jay’s and asks if it’s right. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=beaten)
- **The phone went in the bag halfway.** Picks up from set two. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=draft)
- **It’s not seven o’clock yet.** Says when it opens. [Can’t add it yet](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=early)
- **Nobody chose the four.** Sends you to choose them. [Can’t add it yet](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=lineup)
- **You weren’t playing.** Says who can add it. [Can’t add it yet](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=watching)
- **The server asks for passes.** Counts them out of four and names nobody. [Can’t add it yet](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fwait?state=passes)

## The court ran out

Nico. Record a score that isn’t a tidy one.

1. A set each, and the lights are going off. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=third)
2. Presses Out of time. [How did it end?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fother?state=pick)
3. Puts in 4–3 for the last set. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=timed)
4. Sends it. [Waiting for the others](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent?state=one)

When it doesn’t go to plan:

- **They played a super tie-break.** Types the points the losers got. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=tie)
- **They stopped at a set each.** It’s a draw, and a Cup point each. [A draw](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Fdraw)

## Agree a score

Zoe. Say yes and get on with the evening.

1. Opens the score from home or a notification. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=check)
2. Reads it and presses That’s right. [Is that right?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=yours)
3. Gets a stamp. [Is that right?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=agreed)
4. Finds out it’s final. [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=run)

When it doesn’t go to plan:

- **Someone changed it while Zoe was looking.** Nothing is sent. Zoe sees the new one. [Is that right?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=stale)
- **Zoe does nothing.** It counts at 09:12. [Final score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=time)
- **Liv looks from the bench.** Sees the votes and has no buttons. [Is that right?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=bench)

## It was 7–6

Zoe. Put the third set right without a row.

1. Presses No, it wasn’t. [Is that right?](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fcheck?state=yours)
2. Picks set three. [It was different](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute?state=which)
3. Presses 6. [It was different](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute?state=fix)
4. Sees old and new, and sends it. [It was different](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fdispute?state=ready)
5. Waits. The clock has stopped. [Pick the right one](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=waiting)
6. All four picked the same one. [Final score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=agreed)

When it doesn’t go to plan:

- **It’s two against two.** Says that Maya can settle it. [Pick the right one](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=stuck)
- **Maya settles it.** Picks one, and it’s recorded as Maya’s call. [The organiser settles it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=friendly)
- **Liv looks from the bench.** Can compare, can’t pick. [Pick the right one](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=bench)

## Settle an argument

Maya. End a stuck score fairly.

1. Two each, and nobody’s budging. [Pick the right one](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fpick?state=stuck)
2. Compares them and picks one. [The organiser settles it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=friendly)
3. Is told what it does and confirms. [The organiser settles it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=set)
4. It’s final. [The organiser settles it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=done)
5. The record says Maya settled it. [Final score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Ffinal?state=ruled)

When it doesn’t go to plan:

- **It’s a Cup match and should never have counted.** All four get the match back. [The organiser settles it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=void)
- **The Cup’s already over.** Warned that it leaves no champion. [The organiser settles it](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fruling?state=voidlast)

## Lose, and come back

Finn. Get an excuse in and get a rematch.

1. Sees it was one game. [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=run)
2. Picks “Jay’s net cord” [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=excuse)
3. It’s on the court and in the chat. [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=said)
4. Books next Thursday. [Add a booking](https://itsmemeworks.github.io/padel-riot/design/#s/match%2Fnew)

When it doesn’t go to plan:

- **Finn dropped a place.** Says how close it is. [You lost](https://itsmemeworks.github.io/padel-riot/design/#s/result%2Flost?state=fell)
- **Finn wants to own up.** “We were robbed.” [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=lost)

## Post it

Jay. Put a win in the other group chat.

1. Sees the picture already made. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=court)
2. Switches to the back page. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=page)
3. Goes for Night and “Mine.” [Make it yours](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fstyle?state=style)
4. Picks the chat. [Off it goes](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fhandover?state=sheet)
5. Comes back to where Jay was. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=back)

When it doesn’t go to plan:

- **The picture fails.** Offers the words. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=failed)
- **Zoe doesn’t want to be in it.** Names and faces off. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=hidden)
- **It’s for a story.** Tall version. [Send the proof](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fresult?state=tall)

## Start a Cup

Maya. Give the squad something to play for.

1. Opens the Cup for the first time. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=before)
2. Plays a pretend one. [A pretend Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=two)
3. Somebody wins it. [A pretend Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fpreview?state=end)
4. Goes for Mini and names it. [Start a Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart?state=mini)
5. Confirms. [Start a Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fstart?state=sure)
6. Books the first match. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=zero)

When it doesn’t go to plan:

- **There are only three of you.** Invite one more. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=few)
- **You’re not the organiser.** Play a pretend one, then tell Maya. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=member)
- **You’re in the demo.** Play a whole season, nothing’s kept. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=demo)

## Work out what Thursday means

Ruby. Know who to cheer for.

1. Checks the table. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=now)
2. Opens What if. [What if?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif?state=none)
3. If Maya loses, it’s wide open. [What if?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fwhatif?state=lose)
4. Sees who can still win. [Who can still win it](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Frace?state=now)
5. Checks the predictions and makes one. [Cup predictions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls?state=bench)
6. Looks for a night to play. [Every match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures?state=now)

When it doesn’t go to plan:

- **Level on points.** Sets, then games. [The table](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftable?state=ties)
- **Nobody’s made a prediction.** Be first. [Cup predictions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fcalls?state=none)
- **A match didn’t count.** It’s listed with the reason. [Every match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures?state=now)

## Keep the Cup straight

Maya. Move a match and fix a score.

1. Finds Thursday. [Every match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ffixtures?state=now)
2. Moves it to Saturday. [Move a Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=move)
3. Everyone’s told. [Move a Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=done)
4. Opens a score that went in wrong. [Change a Cup score](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=pick)
5. Checks the change. [Change a Cup score](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fsettle?state=sure)
6. It’s there for everyone to read. [Decisions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fdecisions?state=one)

When it doesn’t go to plan:

- **The new time has gone.** Asks for another. [Move a Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=past)
- **The clocks go back.** Asks which 01:30. [Move a Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=clock)
- **It’s off.** All four keep their Cup match. [Move a Cup match](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fmove?state=cancel)
- **Nobody can finish it.** Ends it with no champion. [End the Cup early](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fend?state=ask)
- **You’re not the organiser.** Says who can. [End the Cup early](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fend?state=member)

## Win the Cup

Maya. Enjoy it.

1. Finds out on Home, and presses Watch it. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=champion)
2. The lights go down. [Champions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions?state=dark)
3. The Cup lands, and it’s Maya. [Champions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions?state=solo)
4. The awards start. [The awards](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=champion)
5. Liv gets the spoon. [The awards](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=spoon)
6. Sends the table. [Share the table](https://itsmemeworks.github.io/padel-riot/design/#s/share%2Fcup?state=final)
7. Two each with Jay. [All-time winners](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Ftitles?state=after)

When it doesn’t go to plan:

- **It’s a dead heat.** They share it. [Champions](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fchampions?state=joint)
- **You’d rather read than watch.** All eight on one page. [The awards](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fawards?state=list)
- **You want last season.** Every Cup, with who won it. [Which Cup?](https://itsmemeworks.github.io/padel-riot/design/#s/cup%2Fseasons?state=list)
- **It ended early.** No champion, and it says why. [The Cup](https://itsmemeworks.github.io/padel-riot/design/#s/cup?state=closed)

## Settle who’s top

Maya. See who’s ahead, and since when.

1. Opens Stats. Jay’s top, by 0.3 points. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=now)
2. Drags the ball back to June and finds the day it was theirs. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=back)
3. Checks the sums as a table. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=table)
4. Presses Jay’s form to see the last five. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=form)
5. Shares the table anyway. [Share a picture](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=table)

When it doesn’t go to plan:

- **It’s a new year and nothing’s been played.** One press goes back to all time. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=none)
- **Somebody has played under five.** The trail is striped and there’s no claim. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=early)
- **A score is still in review.** It’s counted only if you ask, and marked. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=review)

## Go top on Thursday

Maya. Watch it happen.

1. The result is agreed and the coins swap over. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=after)
2. Last word, for four deciding sets in a row. [A new badge](https://itsmemeworks.github.io/padel-riot/design/#s/badges%2Fearned?state=one)
3. Finds it on the wall. [The badge wall](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=all)
4. Shows it off. [Share a picture](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=badge)

When it doesn’t go to plan:

- **Two of four have agreed.** You can look, but it says ‘if it stands’. [Who’s top?](https://itsmemeworks.github.io/padel-riot/design/#s/stats?state=review)
- **Several badges arrive together.** One moment, then the rest. [A new badge](https://itsmemeworks.github.io/padel-riot/design/#s/badges%2Fearned?state=more)

## Prove who owns who

Jay. Win the argument in the car park.

1. Opens Maya’s card. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=you)
2. Counts the balls. [Who owns who?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=you)
3. Goes back to the match that started it. [Who owns who?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=back)
4. Sends the poster. [Share a picture](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=rivals)

When it doesn’t go to plan:

- **The two have never met.** It says so, and offers all time. [Who owns who?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Frivals?state=never)
- **It’s about pairs, not people.** Opens pair against pair. [Pair against pair](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fteams?state=most)

## Find out if you’re any good together

Finn. Decide who to ask for.

1. Looks along their row. [Who’s better together?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpairs?state=all)
2. Opens Finn and Maya. [The two of you](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair?state=finn)
3. Picks the pair they always lose to. [The two of you](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair?state=foe)
4. Discovers they’re being carried. [Who’s carrying who?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fcarry?state=top)

When it doesn’t go to plan:

- **Only two matches together.** Too soon, and what it needs. [The two of you](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fpair?state=few)
- **Nobody’s lifting anybody.** Too close to call, with both figures. [Who’s carrying who?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fcarry?state=close)

## Look somebody up

Zoe. Know what to expect on Thursday.

1. Sees their record against Jay first. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=jay)
2. Checks who Nico hates seeing. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=foes)
3. Opens Finn’s comebacks. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=scores)
4. Finds share and safety in one place. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=menu)

When it doesn’t go to plan:

- **They joined this week.** No history, and a way to find them a night. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=new)
- **They haven’t played in this period.** Not a zero, just nothing to count. [A player](https://itsmemeworks.github.io/padel-riot/design/#s/player?state=none)

## Win from the bench

Liv. Beat people without playing.

1. Checks who’s best when sitting out. [Who’s the best guesser?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess?state=bench)
2. Compares with everybody. [Who’s the best guesser?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess?state=all)
3. Sends it to the four who were playing. [Share a picture](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fshare?state=guess)

When it doesn’t go to plan:

- **No calls in this period.** Goes to Thursday’s match before it closes. [Who’s the best guesser?](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fguess?state=none)

## Chase a badge

Nico. Have something to play for.

1. Shows only what’s left. [The badge wall](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=want)
2. Reads what Night shift needs. [One badge](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=want)
3. Pins it to Home. [The badge wall](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=pin)
4. Watches it fill up. [One badge](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=chase)

When it doesn’t go to plan:

- **Everything in a family is earned.** Says so and shows all 70. [The badge wall](https://itsmemeworks.github.io/padel-riot/design/#s/badges?state=empty)
- **It’s somebody else’s badge.** No pin, only your own progress. [One badge](https://itsmemeworks.github.io/padel-riot/design/#s/badge?state=theirs)

## Play the year

Ruby. A minute of glory, with sound on.

1. Picks everybody’s 2026. [Wrapped](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped?state=club)
2. 96 balls fall in. [Wrapped, playing](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=matches)
3. Holds to argue about the pair. [Wrapped, playing](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=held)
4. Goes back to a favourite. [Wrapped, playing](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=end)
5. Shares one frame. [Share Wrapped](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fshare?state=one)

When it doesn’t go to plan:

- **It’s January and nobody’s played.** Says when it’ll work, and offers 2026. [Wrapped](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped?state=empty)
- **Reduced motion is on.** No timer. Next and Back instead. [Wrapped, playing](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fplay?state=calm)
- **They don’t want names on it.** Names and faces go. [Share Wrapped](https://itsmemeworks.github.io/padel-riot/design/#s/wrapped%2Fshare?state=private)

## Take the results away

Maya. Settle it in a spreadsheet.

1. Opens More. [More in Stats](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fmore?state=open)
2. Checks what’s in the file. [Export results](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=ready)
3. Saves it. [Export results](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=saved)

When it doesn’t go to plan:

- **There’s no space.** Nothing’s lost. Try again. [Export results](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=failed)
- **Nothing to export.** The button waits for a period with results. [Export results](https://itsmemeworks.github.io/padel-riot/design/#s/stats%2Fexport?state=none)

## See what everyone’s like

Finn. Find out why Jay’s so smug.

1. Opens Squad and sees all eight on court. [Squad](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=member)
2. Presses Jay and gets the phrase, the form and who Jay would rather not play. [What someone’s like](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=jay)
3. Presses Liv and finds out they’re due a rest. [What someone’s like](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=liv)

When it doesn’t go to plan:

- **Ten in the squad.** All ten fit. More than that and the rest go in a row underneath. [Squad](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=ten)
- **Nobody else has joined.** The missing ones in chalk and one button, to invite. [Squad, before they join](https://itsmemeworks.github.io/padel-riot/design/#s/first%2Fsquad?state=alone)
- **They haven’t played.** No numbers yet, and it says when they start. [What someone’s like](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=new)
- **Finn’s blocked them.** No photo or phrase, and a way to unblock. [What someone’s like](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fperson?state=blocked)

## Change your card

Maya. A new photo and a better phrase.

1. Presses their card. [Your account](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=organiser)
2. Sees themself on court. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=edit)
3. Presses Photo. [Your photo](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=choose)
4. Lines it up and checks it small. [Your photo](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=crop)
5. Looks at which colours are left. [Your colour](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcolour?state=colour)
6. Adds “Again?” [Things you say](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases?state=four)
7. Saves, and it changes everywhere. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=saving)

When it doesn’t go to plan:

- **Court name’s taken.** What they typed stays, with ones that fit under it. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=taken)
- **Photo won’t open.** The old one’s still there. [Your photo](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=failed)
- **Somebody picked one for you.** Keep it, change it or go by your initial. [Your photo](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphoto?state=starter)
- **A phrase is too long.** Says by how much and offers a shorter one. [Things you say](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fphrases?state=long)
- **Changed on another device.** Shows the newer one before anything’s saved. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=changed)
- **The organiser turned photos off.** Shows your initial and says why. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=nophotos)
- **Posting’s paused.** Everything’s locked, with what still works. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=restricted)

## Get a court name

Max, who’s been in since March. A name that fits over a coin.

1. Opens the app after the update and sees their coin, already called Maxim. [What do they shout?](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name?state=long)
2. Changes it, or just presses the button. [What do they shout?](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name?state=easy)
3. Back to Thursday. It never asks again. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=open)

When it doesn’t go to plan:

- **Somebody’s got it.** Two or three that are free, one press each. [What do they shout?](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fcourt-name?state=taken)
- **Changes their mind.** It’s on their card, any time. [Your card](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fprofile?state=edit)

## Set up this device

Finn. Dark, in Spanish, with sound.

1. Goes to This device. [Your account](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=member)
2. Picks Dark from the three pictures. [Light, dark and movement](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flook?state=system)
3. Picks Español. [Language](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flanguage?state=list)
4. Turns on sounds and plays the Zoe laugh. [Sound](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=on)

When it doesn’t go to plan:

- **Language doesn’t download.** Stays in English with Try again. [Language](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flanguage?state=failed)
- **The phone already asks for less movement.** The switch is on and says where to change it. [Light, dark and movement](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Flook?state=forced)
- **Clips don’t load.** Normal sounds play instead. [Sound](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=failed)
- **Nobody’s recorded anything.** Says who can. [Sound](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsound?state=none)

## Carry on in a browser

Maya. Bring in old results.

1. Presses Carry on in a browser. [Your account](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=organiser)
2. Sees what’s waiting there. [Carry on in a browser](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb?state=ready)
3. The browser opens, already signed in. [Carry on in a browser](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb?state=busy)

When it doesn’t go to plan:

- **No signal.** Nothing opened, and nothing was used up. [Carry on in a browser](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fweb?state=failed)

## Finish setting up

Maya. Matches that start in the right place at the right time.

1. Three jobs, one already ticked. [Run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=fresh)
2. Types the court. [Name, court and time](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=cloud)
3. Opens the time. [What time is it on court?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=start)
4. Types “mal” and sees Málaga with its clock. [What time is it on court?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=search)
5. Reads that booked matches won’t move, and says yes. [What time is it on court?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=check)
6. Saved for everyone. [Name, court and time](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=saved)

When it doesn’t go to plan:

- **Town isn’t listed.** Suggests the nearest big one. [What time is it on court?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fzone?state=none)
- **Fewer places than people.** Says why, and Save waits. [Name, court and time](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fsetup?state=small)
- **Not the organiser.** Says whose it is. [Run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=notyou)

## Turn chat off

Maya. No more chat in the app.

1. Opens Chat, photos and old results. [Run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=organiser)
2. Presses the chat switch. [Chat, photos and old results](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=on)
3. Reads that every message goes, and decides. [Chat, photos and old results](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=chat)

When it doesn’t go to plan:

- **Changed on another device.** Shows how things are now. Nothing’s deleted. [Chat, photos and old results](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=stale)
- **It’s photos instead.** Same question, with how many photos. [Chat, photos and old results](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Frules?state=photos)

## Make some room on your own server

Maya. Get under 80% without losing a result.

1. Sees 84% and one button. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=warn)
2. Picks 90 days. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=choose)
3. Sees that 72 chats go and 24 stay. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=review)
4. Down to 58%. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=done)

When it doesn’t go to plan:

- **A year frees nothing.** Says so before you choose it. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=year)
- **Someone posts meanwhile.** Counts again before deleting anything. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=stale)
- **Already over 90%.** Chat and photos stop. Scores don’t. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=full)
- **On your own server.** Shows the size and no limit. [Storage](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fstorage?state=host)

## Decide who rests first

Maya. Settle it before the first draw.

1. Reads that it’s only for ties. [Who rests first?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Forder?state=list)
2. Moves Jay up and saves. [Who rests first?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Forder?state=moved)

When it doesn’t go to plan:

- **Changes their mind.** Put it back returns the saved order. [Who rests first?](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Forder?state=moved)

## Save the results

Maya. A spreadsheet for the argument.

1. Opens Match history. [Run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=organiser)
2. Saves 96 matches as a spreadsheet. [Match history](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhistory?state=some)

When it doesn’t go to plan:

- **Nothing played.** Offers to add old results. [Match history](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhistory?state=none)

## Get Nico back in

Maya. Nico has a new phone and no saved link.

1. Finds Nico. [Members](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers?state=list)
2. Picks Get Nico back in. [Members](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers?state=one)
3. Reads what happens to Nico’s other devices. [Get someone back in](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=make)
4. Sends it to Nico only. [Get someone back in](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=ready)
5. Or copies it. [Get someone back in](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=copied)

When it doesn’t go to plan:

- **No signal.** No link made, and Nico’s devices stay signed in. [Get someone back in](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freconnect?state=failed)

## Hand over the squad

Maya, then Finn. Finn runs it from now on.

1. Maya picks Finn. [Hand over the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=choose)
2. Reads what Finn will be able to do. [Hand over the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=confirm)
3. Still in charge until Finn answers. [Hand over the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=waiting)
4. Finn reads what they’d take on. [Hand over the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=offer)
5. Finn runs it. [Hand over the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=took)
6. Finn saves a way back in first. [A way back in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=none)

When it doesn’t go to plan:

- **24 hours pass, or Maya takes it back.** Nothing changed. [Hand over the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhandover?state=gone)

## Remove someone

Maya. Nico’s moved away.

1. Chooses Nico, then Remove. [Members](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fmembers?state=one)
2. Reads what goes and what stays. [Remove someone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=ask)
3. Confirms with Nico’s name. [Remove someone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=sure)
4. Old results still say Nico. [Remove someone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=done)

When it doesn’t go to plan:

- **Nico’s in the Cup.** Can’t be done yet, with a way to the Cup. [Remove someone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=cup)
- **A score isn’t agreed.** Settle it first. [Remove someone](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fremove?state=score)
- **It’s only the messages.** Pause posting instead. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=pause)

## Block or report someone

Zoe. Stop seeing Nico’s messages, and tell Maya.

1. Opens Block or report from Nico’s card. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=player)
2. Reads what blocking does. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=block)
3. It’s done and Nico isn’t told. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=blocked)
4. Checks what Maya will see. [Report someone](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=person)
5. Sent. [Report someone](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=sent)

When it doesn’t go to plan:

- **No signal.** Says Maya hasn’t seen it. [Report someone](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=failed)
- **Eight reports open.** A private way to reach support. [Report someone](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport?state=full)
- **It’s about Maya.** Goes to Padel Riot, never to Maya. [Report the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport-organiser?state=cloud)
- **It’s about whoever runs the server.** Says honestly that we can’t step in. [Report the organiser](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Freport-organiser?state=host)

## Deal with a report

Maya. Sort it out calmly.

1. Two reports to look at. [Run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=organiser)
2. Reads what was said and who sent it. [Reports](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports?state=two)
3. Pauses posting. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=pause)
4. They can still play. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=paused)
5. Marks it as looked at. [Reports](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports?state=done)
6. The other person sees what still works. [Posting is paused](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Frestricted?state=restricted)

When it doesn’t go to plan:

- **It’s just the photo.** Removes it, and they can add another. [Block or report](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fsafety?state=photo)
- **No reports.** Says so. [Reports](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Freports?state=none)

## Make it look like yours

Maya. A clay court and better insults.

1. Sees the squad’s own court. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=look)
2. Presses Clay and the turf changes. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=clay)
3. Adds a greeting. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=banter)
4. Picks a face for Alba. [Starter photos](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fstarters?state=some)
5. Saves for all eight. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=saved)

When it doesn’t go to plan:

- **A line’s too long.** Marks the line, and Save waits. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=long)
- **Someone else saved first.** Choose yours or theirs. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=conflict)
- **Photos are off.** A button to turn them on. [Starter photos](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fstarters?state=off)
- **It was better before.** Names what goes and what stays. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=reset)
- **It’s the demo.** Play with it, nothing’s saved. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=demo)

## Load a friend’s pack

Maya. Try Sunday Smash’s look.

1. Chooses Load a pack. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=pack)
2. Looks through all four tabs. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=imported)
3. Saves it for everyone. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=saved)

When it doesn’t go to plan:

- **Not a pack.** Nothing’s changed. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=badfile)
- **It has photos and yours are off.** Take them out in one press. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=misfit)

## Add the Zoe laugh

Maya. Two seconds of it, on the team draw.

1. Chooses a recording. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=nosound)
2. Drags the ends round the laugh. [Find the good bit](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=trim)
3. Picks when it plays. [Find the good bit](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=events)
4. It’s in the list. [Squad style](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle?state=sounds)

When it doesn’t go to plan:

- **Won’t open.** Says which files work. [Find the good bit](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=failed)
- **No seconds left.** Says how much is left. [Find the good bit](https://itsmemeworks.github.io/padel-riot/design/#s/squad%2Fstyle%2Fclip?state=full)

## Use it on another device

Finn. The same Finn on an iPad.

1. Sees where they’re signed in. [Where you’re signed in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=three)
2. Reads the three steps. [Add another device](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=how)
3. Has under ten minutes to open it. [Add another device](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=ready)

When it doesn’t go to plan:

- **Ten minutes pass.** Make another. [Add another device](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=expired)
- **Eight already.** Shows the ones used least. [Add another device](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevice-add?state=full)
- **An old one to get rid of.** Asks first, by name. [Where you’re signed in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=revoke)
- **That fails.** Says it’s still signed in. [Where you’re signed in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdevices?state=failed)

## Save a way back in

Maya. Never lose the squad.

1. Reads why it matters. [A way back in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=none)
2. Saves it to a password manager. [A way back in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=made)
3. The reminder on Home goes. [A way back in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=saved)

When it doesn’t go to plan:

- **Can’t find it.** The old one stops working. [A way back in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=replace)
- **No signal.** No link was made. [A way back in](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Frecovery?state=failed)

## Sign out here

Finn. Leave a borrowed iPad.

1. Sees they’re signed in elsewhere. [Sign out here](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out?state=safe)

When it doesn’t go to plan:

- **It’s the only device and nothing’s saved.** Saving a way back comes first. [Sign out here](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out?state=only)
- **It’s the demo.** Ends the demo. [Sign out here](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fsign-out?state=demo)

## Delete your profile

Finn. Leave for good.

1. Reads what goes and what stays. [Delete your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=read)
2. Types Finn. [Delete your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=typed)
3. Confirms. [Delete your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=sure)
4. Waits. [Delete your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=busy)
5. It’s gone, and Lunch Smashers isn’t. [You can’t open this squad](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=deleted)

When it doesn’t go to plan:

- **You run the squad.** Hand it over first. [Delete your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=boss)
- **No signal.** Nothing was deleted. [Delete your profile](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdelete?state=failed)

## Delete the squad

Maya. It’s over.

1. Offered a hand over first. [Delete the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=read)
2. Types the name. [Delete the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=typed)
3. Confirms. [Delete the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=sure)
4. Waits. [Delete the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=busy)
5. Everyone sees this. [You can’t open this squad](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=squad)

When it doesn’t go to plan:

- **No signal.** The squad’s still there. [Delete the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fdelete?state=failed)

## Find out you’re not in it any more

Nico. Understand what happened.

1. Opens the app and is told, by squad name. [You can’t open this squad](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=removed)
2. Carries on in their other squad. [Squad](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=member)

When it doesn’t go to plan:

- **Signed out from another device.** Get back in with a saved link. [You can’t open this squad](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fended?state=signedout)

## Check the server

Maya. Is there a new version?

1. Opens Your server. [Run the squad](https://itsmemeworks.github.io/padel-riot/design/#s/organiser?state=selfhost)
2. Presses Check. [Your server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=now)
3. The server asks GitHub. [Your server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=checking)
4. Reads what to do first. [Your server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=newer)

When it doesn’t go to plan:

- **Apps are too old for it.** Update the apps first. [Your server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=match)
- **Can’t reach GitHub.** It’s still running fine. [Your server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=unavailable)
- **No release yet.** Says so. [Your server](https://itsmemeworks.github.io/padel-riot/design/#s/organiser%2Fhosting?state=none)

## Play with the demo

Alba. See it with twelve.

1. Opens the demo lab. [Your account](https://itsmemeworks.github.io/padel-riot/design/#s/account?state=demo)
2. Goes up to twelve. [Demo lab](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdemo?state=lab)
3. It starts again. [Demo lab](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdemo?state=confirm)
4. Meets the squad. [Squad](https://itsmemeworks.github.io/padel-riot/design/#s/squad?state=organiser)

When it doesn’t go to plan:

- **Wants ten years of it, on the web.** Pick a year and look back. [Ten years of results](https://itsmemeworks.github.io/padel-riot/design/#s/account%2Fdecade?state=done)

## From the bell to the next thing

Maya. Clear what needs her in under a minute.

1. Sees a 2 on the bell and opens it. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=five)
2. Reads one ticket for Thursday and lets Indi in. [Inbox](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=new)
3. Presses “Pick who sits out” and goes straight to the draw. [The sit-out draw](https://itsmemeworks.github.io/padel-riot/design/#s/draw%2Frest)
4. Comes back to nothing waiting. [Inbox](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=quiet)

When it doesn’t go to plan:

- **The match was cancelled since.** A toast says so and she stays in the inbox. [Inbox](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=gone)
- **A brand-new squad.** It points at finding a night. [Inbox](https://itsmemeworks.github.io/padel-riot/design/#s/inbox?state=empty)
- **Finn drew the teams first.** She watches the same draw. It isn’t run again. [Did that go through?](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure?state=drawn)

## Turning on alerts

Finn. Hear when the teams are out.

1. Says he’s in. [Home](https://itsmemeworks.github.io/padel-riot/design/#s/home?state=open)
2. Reads the alert he’d get and presses “Tell me” [Asking for permission](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=yes)
3. Answers the phone’s own question. [Asking for permission](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=system)
4. Sees it’s on for this squad, on this phone. [Alert settings](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=on)

When it doesn’t go to plan:

- **He says no.** He carries on. We don’t ask again here. [Asking for permission](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Fask?state=declined)
- **It’s blocked in settings.** One button opens the right settings page. [Alert settings](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=blocked)
- **The squad is self-hosted and he’s in the app.** It says why, and hands him to his browser. [Alert settings](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=host)
- **He’s using an iPhone browser.** Home Screen first, then alerts. [Alerts on an iPhone browser](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Finstall)

## The alert that never came

Zoe. Find out why her laptop is quiet.

1. Presses “Send a test” [Alert settings](https://itsmemeworks.github.io/padel-riot/design/#s/alerts?state=on)
2. Nothing appears, so she says so. [Test or repair an alert](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=sent)
3. Checks Do Not Disturb, then sets it up again. [Test or repair an alert](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=repair)
4. It arrives. [Test or repair an alert](https://itsmemeworks.github.io/padel-riot/design/#s/alerts%2Ftest?state=here)

When it doesn’t go to plan:

- **Still nothing.** She writes to support. [Private support](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=new)

## Getting help in private

Maya. Get her iPad showing Thursday.

1. Opens Help and presses “Write to support” [Help and privacy](https://itsmemeworks.github.io/padel-riot/design/#s/help?state=cloud)
2. Says what’s wrong. [Private support](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=new)
3. Reads the reply next morning. [Private support](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=thread)
4. It’s marked sorted. [Private support](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=solved)

When it doesn’t go to plan:

- **The message may not have sent.** Checking comes before sending again. [Private support](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=unsure)
- **She pastes an invite link.** It asks her to take it out and keeps the rest. [Private support](https://itsmemeworks.github.io/padel-riot/design/#s/support?state=blocked)
- **The squad is self-hosted.** It sends her to the host instead. [Help and privacy](https://itsmemeworks.github.io/padel-riot/design/#s/help?state=self)

## No signal at the court

Jay. Find Court 2, then get the score in.

1. Opens the app in the car park and reads the court and time. [No signal](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=saved)
2. Types the score after the match. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=done)
3. It’s kept on his phone, marked not sent. [No signal](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=draft)
4. Sends it from home. [Waiting for the others](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fsent)

When it doesn’t go to plan:

- **He’s never opened the match.** It says nothing’s saved, not that nothing’s booked. [No signal](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=empty)
- **It drops while he’s inside.** The page stays, drained of colour, with the time it’s from. [No signal](https://itsmemeworks.github.io/padel-riot/design/#s/offline?state=lost)
- **It drops halfway through sending.** He checks the match before sending again. [Did that go through?](https://itsmemeworks.github.io/padel-riot/design/#s/system%2Funsure?state=unknown)

## The free month, start to finish

Maya. Know where she stands before it matters.

1. Opens her pass from Account. [Your account](https://itsmemeworks.github.io/padel-riot/design/#s/account)
2. Sees 18 January and turns on the reminder. [Your pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=free)
3. If passes aren’t on sale by then, it says scores still save. [Your pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=notyet)

When it doesn’t go to plan:

- **It’s still loading.** The page holds its shape and offers nothing to buy. [Your pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=looking)
- **The squad is self-hosted.** Nothing to pay. [Your pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=self)

## One short, at the court

Maya. Get the score in.

1. Finishes the score. [Add the score](https://itsmemeworks.github.io/padel-riot/design/#s/score%2Fadd?state=done)
2. Sees two of four ready and that she’s not. [Short of four passes](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=you)
3. Reads the price and when it renews. [Subscribe monthly](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy?state=offer)
4. Confirms in the store’s own sheet. [Paying in the store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=sheet)
5. Goes back to the score. [Paying in the store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=done)
6. Sends it once all four are ready. [Short of four passes](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=ready)

When it doesn’t go to plan:

- **She closes the store.** Nothing charged, score still there. [Paying in the store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=cancelled)
- **A parent has to approve it.** It waits and says she’s not covered yet. [Paying in the store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=waiting)
- **We lose contact.** Check first. No buy button. [Paying in the store](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fstore?state=unsure)
- **The store gives no price.** No price, no button. [Subscribe monthly](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy?state=noprice)
- **Sales are paused.** Existing passes still work. [Subscribe monthly](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fbuy?state=paused)
- **She’s covered but someone isn’t.** A count, no name, nothing to buy. [Short of four passes](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=three)
- **She leaves it.** Home keeps the unsent score with its date. [Short of four passes](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fshort?state=left)

## Paying in the browser

Zoe. Pay once and know it worked.

1. Opens the monthly pass. [Your pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=ended)
2. Chooses card. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=choose)
3. Pays on the provider’s form. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=card)
4. Waits a moment. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=checking)
5. Covered until 18 February. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=done)

When it doesn’t go to plan:

- **She closes it.** It says nothing was charged. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=cancelled)
- **The tab closes halfway.** Check my payment comes before paying again. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=unsure)
- **The payment page won’t load.** Nothing charged, try again. [Paying in the browser](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Fweb?state=down)

## One pass, two squads

Maya. Not pay twice.

1. Sees Lunch Smashers isn’t linked. [Your pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass?state=active)
2. Chooses where she already pays. [Link a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=pick)
3. Checks both are her. [Link a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=confirm)
4. Both squads are covered. [Link a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=linked)

When it doesn’t go to plan:

- **The other squad isn’t on this device.** Open that squad first. [Link a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=none)
- **She doesn’t have a pass there.** It says so, and nothing changes. [Link a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=empty)
- **The pass covers someone else here.** Nothing changes. Support can help. [Link a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Flink?state=conflict)
- **New phone.** Her pass comes back. [Restore a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore?state=found)
- **She paid with another account.** It suggests where to look before showing a price. [Restore a pass](https://itsmemeworks.github.io/padel-riot/design/#s/pass%2Frestore?state=none)
