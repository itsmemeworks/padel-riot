import { useState } from 'react'
import { tr, language } from './language'
import { MessageCircle } from 'lucide-react'
import { type Player } from './display.js'
import { Avatar, Share } from './ui.js'
import { showcase } from './edition'
import { website } from '../shared/source'
import { examples } from '../shared/demo'
import type { Versus } from './Rivalries'

// The two sides of a Thursday Club fixture. These snippets live on the public
// example only, never in a squad's messages, activity feed or notifications.
type Exchange = [string, string]
type Thread = { rivals: Exchange; partners: Exchange }
const thursday: Record<string, Thread> = {
  'Jay/Maya': {
    rivals: ['Ten each, give or take.', 'Give me one. Take one off you.'],
    partners: [
      'You know we’re actually quite good together.',
      'Can you say that in the main chat please?',
    ],
  },
  'Maya/Finn': {
    rivals: ['That smash came back lovely off the glass.', 'I know. I was still celebrating.'],
    partners: ['When I say “leave it”, I mean the ball.', 'I thought you meant the point.'],
  },
  'Ruby/Maya': {
    rivals: ['I was looking straight into the sun.', 'We finished at half nine in November.'],
    partners: ['You said you’d cover the middle.', 'I was there. So were you.'],
  },
  'Maya/Liv': {
    rivals: ['Same time Thursday?', 'Give me a minute. I’m still in the car park.'],
    partners: ['That last lob was lovely.', 'That was my smash.'],
  },
  'Nico/Maya': {
    rivals: ['Any chance of a ball to my side next week?', 'You had all four in the warm-up.'],
    partners: ['Which one of us takes the middle?', 'Ideally one of us.'],
  },
  'Zoe/Maya': {
    rivals: ['Six each. Leave it there?', 'Already booked Thursday.'],
    partners: ['You didn’t put a foot wrong in that set.', 'I was in the fridge. I didn’t hit a ball.'],
  },
  'Max/Maya': {
    rivals: ['Reckon I had you worried at 5–2.', 'You did. Our parking ran out at eight.'],
    partners: ['Did you mean that off the back glass?', 'I certainly did by the time it landed.'],
  },
  'Jay/Finn': {
    rivals: ['Twenty games and we’re level.', 'Could’ve saved a fortune.'],
    partners: ['Eight wins out of nine. Same again?', 'I’m still thinking about the one.'],
  },
  'Ruby/Finn': {
    rivals: ['Reckon we’re fairly even.', 'Only took you seven wins to admit it.'],
    partners: ['Fancy giving it another go?', 'I think we’re better as friends.'],
  },
  'Liv/Finn': {
    rivals: ['That’s me one up.', 'You were very quiet about this table yesterday.'],
    partners: ['We called every ball down the middle.', 'We both called “yours”, Liv.'],
  },
  'Finn/Nico': {
    rivals: ['Are we playing for coffees again?', 'I’ve brought a flask.'],
    partners: ['I’ve got us Court 3.', 'Lovely. I know where the low bit of the net is.'],
  },
  'Zoe/Finn': {
    rivals: ['How’s the elbow?', 'Depends. Have you seen the score?'],
    partners: [
      'Can you get there ten minutes early to warm up?',
      'I can get there on time and walk in quickly.',
    ],
  },
  'Max/Finn': {
    rivals: ['I nearly got that one out the side door.', 'You did. On the serve.'],
    partners: ['I’ll bring the balls.', 'New ones, or the ones that live in your boot?'],
  },
  'Ruby/Jay': {
    rivals: ['Any chance you can crop that?', 'It’s two numbers, Ruby.'],
    partners: ['I think we’ve found our best formation.', 'Opposite sides?'],
  },
  'Jay/Liv': {
    rivals: ['Fancy swapping ends?', 'I was hoping we could swap scores.'],
    partners: ['The hand signals worked then.', 'I was asking what the score was.'],
  },
  'Nico/Jay': {
    rivals: ['Remember the time I beat you?', 'I’ve seen the photo, aye.'],
    partners: ['We’re getting better at leaving those.', 'That one was in though.'],
  },
  'Zoe/Jay': {
    rivals: ['I’ve got a new racket for Thursday.', 'What was the verdict on the last four?'],
    partners: ['Four wins out of five.', 'Shall we quietly decline the random draw?'],
  },
  'Max/Jay': {
    rivals: ['How did you get that last one back?', 'I was trying to get out of the way.'],
    partners: ['You did say “leave” didn’t you?', 'I was asking Liv what the score was.'],
  },
  'Liv/Ruby': {
    rivals: ['Can you stop lobbing me?', 'Have you got taller since Thursday?'],
    partners: [
      'Quick one before we start. Who serves first?',
      'Hang on, I’m still looking for the ball.',
    ],
  },
  'Nico/Ruby': {
    rivals: ['You said you’d never played before.', 'With you.'],
    partners: ['That was meant to be a bandeja.', 'Ah. I thought you’d changed your mind halfway.'],
  },
  'Zoe/Ruby': {
    rivals: ['You were very good today.', 'Cheers. Can you approve the score?'],
    partners: ['Sorry about that last one.', 'Which of the last ones?'],
  },
  'Ruby/Max': {
    rivals: ['Finally got one on the board.', 'You changed the group photo quickly.'],
    partners: ['Did we ever work out whose serve it was?', 'I think we just took turns apologising.'],
  },
  'Liv/Nico': {
    rivals: ['Getting a bit bored of playing you.', 'I thought we were having a lovely time.'],
    partners: ['We should try something different.', 'I could get a serve in.'],
  },
  'Liv/Zoe': {
    rivals: ['Do you have to do that little fist pump?', 'You do it when you win the toss.'],
    partners: ['I said mine quite early there.', 'You were still saying it when I hit it.'],
  },
  'Max/Liv': {
    rivals: ['I thought we were just knocking up.', 'You changed ends twice.'],
    partners: ['We’ve got to stop going for the same ball.', 'Fine. You have it Thursday.'],
  },
  'Zoe/Nico': {
    rivals: ['We need a plan for your lob.', 'Have you tried moving backwards?'],
    partners: ['Are you happy on the right?', 'Happier since you stopped coming over.'],
  },
  'Nico/Max': {
    rivals: ['That was a cracking drop shot.', 'Cheers. Caught it on the frame.'],
    partners: ['You can shout a bit louder if you like.', 'Court 4 heard me.'],
  },
  'Zoe/Max': {
    rivals: ['Five each. We’ve found our level.', 'Are you as disappointed as I am?'],
    partners: ['We looked quite good on that video.', 'I’ve cut a bit out.'],
  },
}

// Public links only resolve pairs with a fictional exchange. Never put a
// squad identifier, install code, query string or live origin in a shared URL.
export function samplePair(path: string): Versus | undefined {
  if (!showcase) return
  const parts = /^numbers\/(partners|rivals)\/([a-z]+)\/([a-z]+)$/.exec(path)
  if (!parts) return
  const a = examples.find((p) => p.name.toLowerCase() === parts[2])
  const b = examples.find((p) => p.name.toLowerCase() === parts[3])
  if (!a || !b || !(thursday[a.name + '/' + b.name] || thursday[b.name + '/' + a.name])) return
  return { a: a.id, b: b.id, partners: parts[1] === 'partners' }
}

export function sampleLink(a: Player, b: Player, partners: boolean) {
  return (
    '#numbers/' +
    (partners ? 'partners/' : 'rivals/') +
    a.name.toLowerCase() +
    '/' +
    b.name.toLowerCase()
  )
}

function SampleReactions() {
  const [pressed, set] = useState('')
  return (
    <div className="sample-reactions">
      <div role="group" aria-label={tr('React to message')}>
        {['😂', '👏', 'Vamos!'].map((v) => (
          <button
            type="button"
            key={v}
            aria-pressed={pressed === v}
            onClick={() => set(pressed === v ? '' : v)}
          >
            <span>{v}</span>
            {pressed === v && (
              <span aria-hidden="true" className="reaction-pop">
                {v}
              </span>
            )}
          </button>
        ))}
      </div>
      <a href="#demo/chat/next">{tr('Reply to any message. Add your own catchphrases.')}</a>
    </div>
  )
}
export function ThursdayChat({ a, b, partners }: { a: Player; b: Player; partners: boolean }) {
  const [first, second] = thursday[a.name + '/' + b.name] ? [a, b] : [b, a]
  const thread = thursday[first.name + '/' + second.name]
  if (!thread) return null
  const lines = partners ? thread.partners : thread.rivals
  return (
    <aside className="thursday-chat" aria-label={tr('Thursday Club sample chat')}>
      <div className="chat-caption">
        <MessageCircle size={15} />
        {showcase ? (
          <>
            {tr('Sample chat')}
            <Share
              key={a.id + b.id + partners}
              text={website + (language() === 'es' ? 'es/' : '') + sampleLink(a, b, partners)}
              label={tr('Share pair')}
            />
          </>
        ) : (
          <>
            Thursday Club <span>{tr('Sample chat')}</span>
          </>
        )}
      </div>
      <div key={first.id + second.id + partners} className="chat-exchange">
        {[first, second].map((p, i) => (
          <div key={p.id}>
            <Avatar p={p} decorative size={29} />
            <span>
              <b>{p.name}</b> {tr(lines[i])}
            </span>
          </div>
        ))}
      </div>
      <SampleReactions key={[first.id, second.id, partners].join('-')} />
    </aside>
  )
}
