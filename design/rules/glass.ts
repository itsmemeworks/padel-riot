/** What the header does in every situation. One list: the live page and README.md both read it. */
export type Glass = [when: string, what: string, ios: string, android: string]
export const UNDER: Glass[] = [
  [
    'At the top of a page',
    'No bar, no blur, no line. The sky runs from the very top of the screen to the bottom.',
    'The page starts below the header through the safe area.',
    'The page starts below the header through padding inside the scroll.',
  ],
  [
    'Scrolling',
    'Over the first 16 points, the blur, the sky and the line all arrive together. The amount follows the scroll and has no timer. After that nothing changes until you’re back in those 16 points.',
    'Follows the bounce too: pulled down past the top counts as the top.',
    'The stretch at either end doesn’t count as scrolling.',
  ],
  [
    'The clock and the edges',
    'One pane, from the top edge of the screen to the bottom of the header. The clock, signal and battery take the header’s `ink`: dark on a light sky, light on a dark one, by day and by night.',
    'Runs behind the island or the notch.',
    'Runs behind the status bar and any camera hole. Icons follow the page’s sky, not the phone’s theme.',
  ],
  [
    'Short pages',
    'If everything fits, it never turns to glass, even while you pull at it.',
    'Bounce only when there’s something to scroll.',
    'Nothing to do.',
  ],
  [
    'Long sheets',
    'A sheet does the same under its own title and handle, in the sheet’s own colour. The page behind it stays exactly as it was, under the dark.',
    'Pull down from the top of the sheet to close it. The glass never moves with the drag.',
    'The same, with the system’s own sheet drag.',
  ],
  [
    'Rows under the header',
    '“Catching up”, the demo and practice strips, filters and search are part of the page, so they pass under the glass with it. If one comes or goes while you’re down the page, you keep your place. Anything that sticks, like Court, Chat and Details over a chat, stops at the bottom of the header in solid `sky` and never joins the pane.',
    'The same',
    'The same',
  ],
  [
    'Opening a page',
    'The new page brings its own header, clear at the top. The old one leaves as it was. The two never fade into each other.',
    'The system’s push.',
    'The system’s page change.',
  ],
  [
    'Coming back',
    'You land where you were, with the glass already there on the first frame. Tabs remember their place in the same way. Pressing the tab you’re on goes back to the top.',
    'Every tab stays alive, so only the one on screen decides.',
    'Keep the scroll position when the page is saved and restored.',
  ],
  [
    'Swiping back',
    'Both pages keep the glass they had while your thumb moves. Let go early and nothing has changed.',
    'The edge swipe drags the whole page, header and all.',
    'The predictive preview shrinks the whole page, header and all. The blur may turn solid until it ends.',
  ],
  [
    'Jumping to something',
    'Whatever it jumps to stops 8 points below the header, never behind it. That goes for search, a chat message, the box you’re typing in and anything a keyboard or screen reader lands on.',
    'The same',
    'The same',
  ],
  [
    'On its side',
    'A phone’s tabs move to the left edge and the pane starts at their right. It’s only as tall as the header, which stays 44, and the title and buttons keep clear of the corners and any notch. Home has no header this way round, so it has no glass.',
    'The clock goes, as the system does.',
    'The clock stays, and the pane covers it too.',
  ],
  [
    'Tablets',
    'Side-by-side lists share one pane, and the one that’s furthest down decides. A panel with its own title, like the chat, keeps its own and never slides under.',
    'Full width, behind the floating tabs. The tabs don’t blur a second time while they’re on it.',
    'Starts at the right of the rail. The rail stays solid.',
  ],
  [
    'Day and night',
    'By day the pane keeps enough of the sky for the words on it to reach 4.5 to 1. At night it’s the night sky. If the theme or the colour of the moment changes while you’re down the page, the pane changes with the page, in the same frame.',
    'The same',
    'The same',
  ],
  [
    'Bigger text',
    'The header grows with its words and the page starts lower to match. The title stays on one line, ends in “…” if it has to, and is read out in full. Buttons keep their size.',
    'The same',
    'The same',
  ],
  [
    'More contrast',
    'No blur. Solid `sky`, and the line goes up to 70% so it reaches 3 to 1. Where the system picks the colours, use its own for both.',
    'Increase Contrast',
    'High contrast text or a raised contrast level',
  ],
  [
    'Less movement',
    'The same as always, because it only moves when you do. Jumps to the top or to a message cut straight there.',
    'Reduce Motion',
    'Remove animations',
  ],
  [
    'Less transparency',
    'No blur. Solid `sky` and the usual line, arriving over the same 16 points.',
    'Reduce Transparency',
    'Android has no setting for this. Use the fallback below',
  ],
  [
    'When blur is too slow',
    'Use 96% `sky` and the usual line, arriving over the same 16 points. The header still separates from the page, so nothing else changes. Decide once when the app opens, never halfway down a page.',
    'The system’s material looks after itself. Fall back only if a phone we support misses the mark.',
    'Always below Android 12, on low-memory phones, and on any phone that misses the mark.',
  ],
]
/** The mark a phone has to hit to keep the blur. */
export const MARK =
  'Scroll Stats and a year of results for ten seconds each. If more than 1 frame in 20 is late, that phone gets the fallback.'
