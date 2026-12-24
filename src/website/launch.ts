// Everything about the launch that will change, in one place.
import { tr } from '../language'

export const stores = {
  /** Paste the listing's address here on launch day and the buttons become links. */
  apple: '',
  google: '',
}

/** The offer in one sentence, for the hero and the hosting choice. */
export const terms = {
  /** Cloud, for as long as the launch offer runs. */
  offer: () => tr('First month free'),
  after: () =>
    tr(
      'Our launch present. Then £1.49 per player a month, and only the four on court need a pass to record the score.',
    ),
  short: () => tr('First month free, then £1.49 per player a month.'),
  hero: () => tr('First month free. Or host it yourself, free for good.'),
  own: () => tr('Free for good'),
}
