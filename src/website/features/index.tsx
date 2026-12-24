// The nine playable features. The page and the phone app render the same ones.
import type { ComponentType } from 'react'
import { tr } from '../../language'
import type { FeatureId, FeatureProps } from '../kit'
import { SEASON } from '../league'
import { Chat } from './Chat'
import { FindTime } from './FindTime'
import { Pairs } from './Pairs'
import { Predict } from './Predict'
import { BADGES, Prizes } from './Prizes'
import { Proof } from './Proof'
import { Race } from './Race'
import { Rivals } from './Rivals'
import { SitOut } from './SitOut'

export const FEATURES: Record<FeatureId, ComponentType<FeatureProps>> = {
  'find-time': FindTime,
  chat: Chat,
  draw: SitOut,
  teams: Pairs,
  picks: Predict,
  'match-day': Proof,
  numbers: Rivals,
  replay: Race,
  cup: Prizes,
}

/** Headings inside the phone, where the page's own aren't around. */
export function featureTitle(id: FeatureId) {
  const titles: Record<FeatureId, string> = {
    'find-time': tr('Any night works'),
    chat: tr('The match chat'),
    draw: tr('Who sits out?'),
    teams: tr('You’re with who?'),
    picks: tr('Benched? Call it'),
    'match-day': tr('Send proof'),
    numbers: tr('Who owns who?'),
    replay: tr('Race to the top'),
    cup: tr('One more for the Cup'),
  }
  return titles[id]
}
export function featureNote(id: FeatureId) {
  const notes: Record<FeatureId, string> = {
    'find-time': tr('Tap when you’re free. Watch who turns up.'),
    chat: tr('Open before you’ve even got four.'),
    draw: tr('Take turns, or leave it to luck.'),
    teams: tr('Luck, a close game or your call.'),
    picks: tr('Three points for the winner. Five for the score.'),
    'match-day': tr('All four agree it, then it’s one tap to WhatsApp.'),
    numbers: tr('Any two of you, with or against.'),
    replay: tr('{0} matches in 12 seconds.', SEASON.length),
    cup: tr('Cups, {0} badges, Wrapped and a wooden spoon.', BADGES),
  }
  return notes[id]
}
