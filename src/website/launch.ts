// Everything about the launch that will change, in one place.
import { tr } from '../language'

export const stores = {
  /** Paste the listing's address here on launch day and the buttons become links. */
  apple: '',
  google: '',
}

/** The offer in one sentence, for the hosting choice and the apps. */
export const terms = {
  /** Cloud, for as long as the launch offer runs. */
  offer: () => tr('First month free'),
  after: () => tr('Then £1.49 per player a month. Only the four on court need a pass.'),
  short: () => tr('First month free, then £1.49 per player a month.'),
  own: () => tr('Free for good'),
}
