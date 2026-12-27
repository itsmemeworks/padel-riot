/** What happens at the edges. One list: the live page and README.md both read it. */
export type Limit = [thing: string, limit: string, what: string, tag?: 'Changed' | 'New']
export const NICK: [string, string][] = [
  [
    'Two names',
    '“Your name” is today’s name field: 22 characters, same rules, same data. “Court name” is a new field next to it, one to six letters. Both belong to one squad, so you can be Ben on Thursday and Benji on Sunday.',
  ],
  [
    'Where each one goes',
    'The court name goes nearly everywhere: courts, scorecards, tables, charts, chat, alerts and headlines. The full name goes where you need to be sure who it is: requests to join, their card, their season, Members, and typing your name to delete your profile. Safety reports to the organiser carry both.',
  ],
  [
    'Filling it in',
    'It copies the first word of their name while they type, if that’s six letters or fewer, and stops once they touch it. A longer first name leaves the box empty and offers short ones, such as Chris for Christopher.',
  ],
  [
    'Counting',
    'Count the way a person would: é, ß and an emoji are one each. Swift’s count does this. Kotlin needs BreakIterator, and the web needs Intl.Segmenter. Check it on the server too, and cap the bytes, because one emoji can be a lot of them.',
  ],
  [
    'Too long',
    'Never chop it while they type. Say how many too many, keep the button off, and offer ones that fit.',
  ],
  [
    'Same court name twice',
    'One of each in a squad, ignoring capitals. Offer the name with their last initial, then with a 2, but only if it fits and it’s free. The second Finn becomes “Finn B”. The server decides, so if two people pick the same one at once, the second is asked again with everything they typed still there.',
  ],
  [
    'Same full name twice',
    'Still not allowed, as today. Say so under the box. On an invite, put “That’s me” first, so nobody joins twice.',
  ],
  [
    'What’s allowed',
    'Any alphabet, spaces, hyphens, apostrophes and emoji, with at least one letter or number. Trim the ends and close up double spaces. Hidden characters stay blocked, as they are today.',
  ],
  [
    'People already in a squad',
    'Give everyone a court name straight away on the server: their first name if it’s six letters or fewer, then the first suggestion that’s free, then the first four letters and a number. Then ask them once, with that filled in. Nobody’s full name changes.',
  ],
  [
    'Older apps',
    'An app that doesn’t send a court name still works. The server fills one in the same way.',
  ],
  [
    'Changing it',
    'Any time, on your card. Old results, tables and chat change with it, as they do for names today.',
  ],
  [
    'Imports and backups',
    'Match on the full name first, then the court name. If one could be two people, ask. A backup from before court names gets them on the way in.',
  ],
  ['Screen readers', 'Read the court name, as everyone else sees it. On a card, read both.'],
  [
    'On the court',
    'Full size if it fits. If two labels would touch, go one size smaller, then put one of them under its coin, then slide them apart. A label never covers a face, another name or a speech bubble.',
  ],
  [
    'Two names together',
    'Side by side if they fit, otherwise one above the other. Never drop the second person.',
  ],
]
export const LIMITS: Limit[] = [
  [
    'Full name',
    '22 characters',
    'In full on their card, their season, Members and requests. Wraps if it has to.',
  ],
  [
    'Court name',
    '6 letters',
    'What everyone sees on the court, the scorecard and the table. One of each in a squad.',
    'New',
  ],
  [
    'Squad name',
    '42 characters',
    'One line, cut with “…” in the top bar. In full on Squad, on the invite and when deleting. On the court it’s one word a line, as big as fits.',
  ],
  ['Phrase', '10 characters, 2 words', 'The box counts down. Up to eight each, all different.'],
  [
    'Club, court',
    '80 and 30 characters',
    'Wraps to two lines on the match. Cut on a ticket. The map link always uses the whole name.',
  ],
  ['Message', '300 characters', 'The count shows from 260. The latest 60 stay, and the page says so.'],
  ['Excuse', '6 words, 48 characters', 'One line per match, losers only.'],
  [
    'People in a squad',
    'No limit on Cloud, 4 to 16 on your own server',
    'Up to ten stand on the court. After that it’s the ten who played most recently, then everyone else below.',
  ],
  [
    'Just you, or two or three',
    'Allowed',
    'The empty places are drawn in chalk. No table, no streak, no percentages.',
  ],
  [
    'More than four in',
    'Any number',
    'Four play and the rest wait in order. At eight you can open a second court.',
  ],
  ['Nobody’s played', '0', 'Never 0%. Show a dash, and say what would fill it.'],
  [
    'Fewer than five matches',
    '1 to 4',
    'Shown as early days, with no place in the table until the fifth. Everyone else is numbered as if they weren’t there, and it’s the same place on every screen.',
  ],
  [
    'Level at the top',
    'Settled in order',
    'Win rate, then wins, then sets, then games. If a Cup’s still level after that, they share it.',
  ],
  [
    'Level on everything',
    'Shared',
    'Say it’s level. Never “Maya over Jay”, “top” or “0 points clear”. A shared record names everybody who holds it. Nobody leads a guessing table until somebody has a point.',
  ],
  [
    'One of anything',
    '1',
    'Write it as one: 1 win, 1 match, 1 comeback. That’s its own phrase in every language, in pictures and for screen readers too.',
  ],
  [
    'Same first letter',
    'Two people',
    'Without faces, use the first letter and the first one that’s different: My and Mx for Maya and Max.',
  ],
  [
    'Long headlines',
    'As many lines as it takes',
    'Every line keeps the same spacing, even with an Ä or É on it. A score, a set or a time never splits across two lines.',
  ],
  [
    'Big numbers',
    '1,000 and up',
    'Use the local separator. Over 9,999 becomes 10k on tiles and stays whole in tables. A red dot stops at 9+.',
    'New',
  ],
  ['Long sets', '7–6, and tie-breaks to any score', 'Cells grow for two digits, so 18–16 fits.'],
  [
    'The clocks change',
    'Squad’s time zone',
    'If a time happens twice that night, it asks which one. If it doesn’t exist, it says so and offers the nearest two.',
  ],
  [
    'Playing somewhere else',
    'Only when it matters',
    'Forms that set a time, and Details, always name the time zone. Everywhere else it shows only if yours is different. Never in a headline.',
  ],
  [
    'Two people press at once',
    'First one counts',
    'The second sees what happened and who did it. It’s never an error, and nothing’s saved twice.',
  ],
  [
    'Offline or slow',
    'Up to 7 days for a score',
    'What you typed stays on the device. It never says “sent” until it is.',
  ],
  [
    'Matches since a rest',
    'Since they last sat out',
    'A match you missed doesn’t count, and it isn’t a rest. So it’s “six since a rest”, never “six in a row”. Keep “in a row” for wins.',
  ],
  [
    'Two scores for one match',
    'Two at a time',
    'Everybody’s agreement stays with the score they picked. Suggesting another moves only your own.',
  ],
  [
    'Half-typed things',
    'Kept',
    'Going back, turning the phone or reloading keeps them. If something can’t be kept, it asks before you leave. Signing out clears them.',
  ],
  [
    'Somebody leaves',
    'Results stay',
    'They become “Former player” in old matches, with a grey coin, and come off the table. Everyone else’s numbers stay the same.',
  ],
  [
    'Small phone, big text',
    '320 wide, 200%',
    'Things stack. Buttons, scores and names are never cut. Pictures shrink first.',
  ],
]
