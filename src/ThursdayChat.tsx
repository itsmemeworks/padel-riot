import { MessageCircle } from 'lucide-react'
import { type Player } from '../shared/model.js'
import { Avatar } from './ui.js'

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
    rivals: ['Best of 19?', 'You said best of 17.'],
    partners: ['You can leave the ones going out.', 'How far out are we talking?'],
  },
  'Ruby/Maya': {
    rivals: ['I was looking straight into the sun.', 'We finished at half nine in November.'],
    partners: ['I’ll have the left tonight.', 'Good. I’ve been watching a video.'],
  },
  'Maya/Liv': {
    rivals: ['Same time Thursday?', 'Give me a minute. I’m still in the car park.'],
    partners: ['That last lob was lovely.', 'That was my smash.'],
  },
  'Nico/Maya': {
    rivals: ['I’ve worked out how to beat you.', 'You’ve booked singles, haven’t you?'],
    partners: ['Which one of us takes the middle?', 'Ideally one of us.'],
  },
  'Zoe/Maya': {
    rivals: ['Six each. Leave it there?', 'Already booked Thursday.'],
    partners: ['You were really quiet today.', 'I was trying to breathe.'],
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
    partners: ['It’s the calling we need to work on.', 'I did call it. You called it as well.'],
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
    rivals: ['Six all. Next one wins?', 'Put that in writing.'],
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
    partners: ['I’ll cover the back if you take the net.', 'How far back? You were in the doorway.'],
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
    rivals: ['I was a bit stiff for the first set.', 'I saw. I kept it low.'],
    partners: ['Are you happy on the right?', 'Happier since you stopped coming over.'],
  },
  'Nico/Max': {
    rivals: ['I’ll take a scrappy win.', 'You usually do.'],
    partners: ['You can shout a bit louder if you like.', 'Court 4 heard me.'],
  },
  'Zoe/Max': {
    rivals: ['Five each. We’ve found our level.', 'Are you as disappointed as I am?'],
    partners: ['We looked quite good on that video.', 'I’ve cut a bit out.'],
  },
}

export function ThursdayChat({ a, b, partners }: { a: Player; b: Player; partners: boolean }) {
  const [first, second] = thursday[a.name + '/' + b.name] ? [a, b] : [b, a]
  const thread = thursday[first.name + '/' + second.name]
  if (!thread) return null
  const lines = partners ? thread.partners : thread.rivals
  return (
    <aside className="thursday-chat" aria-label="Thursday Club sample chat">
      <div className="chat-caption">
        <MessageCircle size={15} />
        Thursday Club <span>Sample chat</span>
      </div>
      <div key={first.id + second.id + partners} className="chat-exchange">
        {[first, second].map((p, i) => (
          <div key={p.id}>
            <Avatar p={p} decorative size={29} />
            <span>
              <b>{p.name}</b> {lines[i]}
            </span>
          </div>
        ))}
      </div>
    </aside>
  )
}
