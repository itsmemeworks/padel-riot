import raw from './data.json'
/* One fictional squad and one evening, shared by every screen. Never real people. */
export type Name = 'maya' | 'finn' | 'jay' | 'ruby' | 'liv' | 'nico' | 'zoe' | 'max' | 'alba' | 'indi'
export const PEOPLE: Record<Name, { name: string; colour: string; face?: string; phrase: string }> = {
  maya: { name: 'Maya', colour: '#d8ff3e', face: 'maya', phrase: 'Mine.' },
  finn: { name: 'Finn', colour: '#72d6ff', face: 'finn', phrase: 'That was in.' },
  jay: { name: 'Jay', colour: '#ff6798', face: 'jay', phrase: 'Left side.' },
  ruby: { name: 'Ruby', colour: '#af94ff', face: 'ruby', phrase: 'One more?' },
  liv: { name: 'Liv', colour: '#ffb13d', face: 'liv', phrase: 'Who has balls?' },
  nico: { name: 'Nico', colour: '#53e3ac', face: 'nico', phrase: 'My shoulder.' },
  zoe: { name: 'Zoe', colour: '#ff6333', face: 'zoe', phrase: 'Off the glass.' },
  max: { name: 'Max', colour: '#5388ff', phrase: 'Vamos.' },
  alba: { name: 'Alba', colour: '#fbe1b9', face: 'alba', phrase: 'Tranquila.' },
  indi: { name: 'Indi', colour: '#41afad', phrase: 'First to ten.' },
}
/** What they typed as their name. The one above is their court name: six letters at most, and it's what every screen shows. */
export const FULL: Record<Name, string> = {
  maya: 'Maya Fernandes',
  finn: 'Finn Doyle',
  jay: 'Jayden Cole',
  ruby: 'Ruby Ashdown',
  liv: 'Olivia Strand',
  nico: 'Nicolás Vega',
  zoe: 'Zoe Mbeki',
  max: 'Maximilian Roth',
  alba: 'Alba de la Fuente',
  indi: 'Indira Rao',
}
export const n = (id: Name) => PEOPLE[id].name
export const SQUAD: Name[] = ['maya', 'finn', 'jay', 'ruby', 'liv', 'nico', 'zoe', 'max']
export const ME: Name = 'maya'
/** The season so far: 96 fictional matches. */
export const D = raw as unknown as {
  order: Name[]
  record: Record<Name, [number, number]>
  versus: Record<Name, Record<Name, [number, number]>>
  /** [won, played] on the same side */
  together: Record<Name, Record<Name, [number, number]>>
  bench: { name: Name; points: number }[]
  rest: Record<Name, number>
  form: Record<Name, (0 | 1)[]>
  ranks: Name[][]
  rates: Record<Name, number>[]
  last: { teams: [[Name, Name], [Name, Name]]; winner: 0 | 1; day: string; sets: [number, number][] }[]
}
export const rate = ([w, p]: [number, number]) => (p ? (100 * w) / p : 0)
export const NIGHT = {
  day: 'Thu 7 Jan',
  long: 'Thursday 7 January',
  time: '19:00',
  end: '20:30',
  mins: 90,
  venue: 'Riverside Padel',
  court: 'Court 2',
  squad: 'The Thursday Club',
  yes: ['maya', 'finn', 'jay', 'zoe', 'liv'] as Name[],
  four: ['maya', 'finn', 'jay', 'zoe'] as Name[],
  rest: 'liv' as Name,
  teams: [
    ['maya', 'finn'],
    ['jay', 'zoe'],
  ] as [[Name, Name], [Name, Name]],
  sets: [
    [6, 4],
    [3, 6],
    [7, 5],
  ] as [number, number][],
}
