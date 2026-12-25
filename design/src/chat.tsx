import { Coins, Composer, Talk, type Msg } from './kit'

/* The match chat that sits beside a night on wide screens. */
export const CHAT: Msg[] = [
  { sys: true, text: 'Finn booked Court 2. You’re all welcome.' },
  { by: 'zoe', text: 'I’m in. New racket.' },
  { by: 'jay', text: 'Another one?', re: ['zoe', 'New racket.'], reacts: ['😂 3'] },
  { by: 'finn', text: 'It’s not the racket.' },
  { by: 'maya', text: 'I’m on the left.' },
  { by: 'jay', text: 'You’re really not.', reacts: ['💀 2'], seen: ['finn', 'zoe', 'liv'] },
]
export const ChatPane = ({
  msgs = CHAT,
  title = 'Thursday’s chat',
}: {
  msgs?: Msg[]
  title?: string
}) => (
  <>
    <div className="row between" style={{ padding: '16px 16px 8px 18px', flex: 'none' }}>
      <h2 className="h">{title}</h2>
      <Coins who={['finn', 'jay', 'zoe', 'liv']} size={26} />
    </div>
    <hr className="hr" />
    <div className="scroll">
      <Talk msgs={msgs} to="chat/actions" />
    </div>
    <Composer />
  </>
)
