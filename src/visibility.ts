// The no-script notice and the opening screen must describe the same boundaries.
// Keep this module independent of the browser and never inspect who is signed in.
export function visibility(tr: (key: string) => string) {
  return {
    title: tr('Privacy and playing fair'),
    heading: tr('Who can see what.'),
    explanation: tr('Squads are private. There’s no public table and nobody can look you up.'),
    host: tr(
      'This squad runs on {0}. Whoever looks after it decides how long things are kept, so ask them first.',
    ),
    audience: [
      [tr('Your squad'), tr('Your name, coin, replies, scores and what you say in match chats.')],
      [
        tr('Someone with an invite'),
        tr(
          'The squad’s name, its organiser, how many of you there are, the day of the next match, and photos if they’re on.',
        ),
      ],
      [tr('Everybody else'), tr('Nothing at all.')],
    ] as const,
    fair: tr('Playing fair'),
    rules: [
      [tr('No harassment, no threats'), tr('Anyone can report or block somebody')],
      [tr('Ask before you use someone’s photo'), tr('They can take it down themselves')],
    ] as const,
    details: tr('The full version'),
    owner: tr('Ask whoever runs the server'),
    local: tr('They hold the data, not Padel Riot'),
    policy: tr('Privacy policy'),
  }
}
