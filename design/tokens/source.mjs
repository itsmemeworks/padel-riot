// The one place colours, type, space and timing are set. Run `npm run design` after changing it.
export const COLOUR = {
  night: '#0c1240',
  deep: '#080d33',
  chalk: '#f5f6ff',
  white: '#ffffff',
  lime: '#d8ff3e',
  court: '#2148f5',
  orange: '#ff5b3d',
  skyOrange: '#ff7a45',
  gridLow: '#9c4a45',
  gridEven: '#36427f',
  gridHigh: '#7f9548',
  medalGold: '#ffc02e',
  medalBlue: '#b9ccff',
  lilac: '#cabaff',
  pink: '#ff9ccb',
  violet: '#6a3be8',
  green: '#1fa870',
  pairGreen: '#23a672',
  bookedAmber: '#ffb13d',
  mint: '#55e2a3',
  red: '#b9203a',
  nightRaised: '#1b245f',
  raised: '#27316b',
  raisedNight: '#2d3878',
  quiet: '#bdc5e8',
  slate: '#4b5679',
  wellDay: '#e1e6fb',
  raiseDay: '#eceffd',
  lineDay: '#c9d0ee',
  edgeDay: '#6f7ba8',
  edgeNight: '#8d99cc',
  wellNight: '#0a0f38',
}
export const ROLE = {
  // role: [day page, day coloured sky, night]
  sky: ['chalk', '(moment)', 'night'],
  ink: ['night', 'night', 'chalk'],
  inkQuiet: ['slate', '#1f2555', 'quiet'],
  headline: ['night', 'night', '(moment)'],
  panel: ['white', 'night', 'nightRaised'],
  onPanel: ['night', 'chalk', 'chalk'],
  onPanelQuiet: ['slate', 'quiet', 'quiet'],
  raise: ['raiseDay', 'raised', 'raisedNight'],
  well: ['wellDay', 'deep', 'wellNight'],
  line: ['lineDay', '#2c3772', '#35408a'],
  edge: ['edgeDay', 'edgeNight', 'edgeNight'],
  go: ['night', 'night', 'lime'],
  onGo: ['lime', 'lime', 'night'],
  link: ['#1b3ed1', 'lime', 'lime'],
  good: ['#05613b', 'mint', 'mint'],
  bad: ['red', '#ff9599', '#ff9599'],
  win: ['lime', 'lime', 'lime'],
  lose: ['orange', 'orange', 'orange'],
}
export const MOMENT = [
  // name, when, sky by day, headline by night, turf by day, turf by night
  ['find', 'Finding a night', 'skyOrange', '#ff8f61', 'blue', 'clay'],
  ['replies', 'Waiting on replies, Home, Stats', 'lilac', 'lilac', 'blue', 'violet'],
  ['five', 'Five for four, the squad', 'pink', 'pink', 'blue', 'pink'],
  ['teams', 'Teams out, predictions', 'green', 'mint', 'blue', 'green'],
  ['court', 'The sit-out draw, match night, scoring', 'night', 'chalk', 'blue', 'blue'],
  ['draw', 'The team draw and the Cup', 'violet', 'lilac', 'clay', 'violet'],
  ['agree', 'Agreeing a score, a win', 'lime', 'lime', 'pink', 'green'],
  ['loss', 'A loss', 'skyOrange', '#ff8f61', 'blue', 'clay'],
  ['work', 'Forms, settings, money, safety', 'chalk', 'chalk', '', ''],
]
export const TYPE = [
  // name, family, size phone/tablet/wide, line, weight, use
  ['Shout', 'Anton', [64, 88, 104], 1.06, 400, 'One per result, reveal or Wrapped frame'],
  ['Scene', 'Anton', [46, 60, 64], 1.06, 400, 'The headline of a screen, up to eight words'],
  ['Title', 'Anton', [28, 28, 28], 1.1, 400, 'A ticket’s day, a panel’s one big word'],
  ['Score', 'Anton', [92, 92, 92], 1, 400, 'The number a screen is about'],
  ['Figure', 'Anton', [32, 40, 40], 1, 400, 'Numbers in panels and rows'],
  ['Lead', 'DM Sans', [18, 18, 18], 1.4, 500, 'The line under the headline'],
  ['Heading', 'DM Sans', [18, 18, 18], 1.25, 800, 'A group of rows'],
  ['Body', 'DM Sans', [16, 16, 16], 1.45, 500, 'Everything else'],
  ['Button', 'DM Sans', [18, 18, 18], 1.2, 800, 'Buttons'],
  ['Small', 'DM Sans', [14, 14, 14], 1.4, 500, 'Second lines'],
  ['Tiny', 'DM Sans', [13, 13, 13], 1.35, 600, 'Times, tab labels. Never smaller than 12'],
]
export const SPACE = [4, 8, 12, 16, 24, 32, 48, 72],
  RADIUS = { cell: 9, control: 14, button: 20, panel: 24, sheet: 32 },
  TIME = {
    press: 80,
    quick: 200,
    settle: 350,
    enter: 500,
    splash: 650,
    beat: 770,
    coin: 900,
    story: 4500,
  },
  EASE = { spring: [0.3, 1.5, 0.4, 1], settle: [0.2, 0.8, 0.2, 1], gravity: [0.5, 0, 0.9, 0.6] }
/**
 * The header a page scrolls behind on the native apps. `tint` is how much of the sky colour stays in the glass: enough
 * that the words on it reach 4.5 to 1 whatever passes behind. `over` is how far you scroll before the glass is all there,
 * `line` is how strong the hairline is, `strong` is the line when someone asks for more contrast, and `solid` is the
 * tint where the system can't blur or can't blur fast enough.
 */
export const GLASS = {
  blur: 12,
  saturate: 1.5,
  line: 0.16,
  strong: 0.7,
  over: 16,
  solid: 0.96,
  tint: {
    find: 0.8,
    replies: 0.68,
    five: 0.68,
    teams: 0.88,
    court: 0.68,
    draw: 0.88,
    agree: 0.68,
    loss: 0.8,
    work: 0.68,
    night: 0.68,
  },
}
export const hex = (v) => COLOUR[v] ?? v
const L = (h) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const ratio = (a, b) => {
  const [x, y] = [L(hex(a)), L(hex(b))].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
