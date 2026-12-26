// One monthly pass follows a player across the Cloud squads they link.
// Self-hosts never require a pass. No card or trial is created at sign-up.
export const cloudPlan = {
  unit: 'player',
  period: 'monthly',
  currency: 'GBP',
  pence: 149,
  requiredFor: 'recording',
} as const

/**
 * What a pass costs, in the money of each language. The words that show it are
 * in the translations, and test/prices.test.ts keeps the two together. Whatever
 * takes the payment has to charge the same.
 */
export const passPrices = {
  GBP: { price: '1.49', shown: '£1.49' },
  EUR: { price: '1.79', shown: '1,79 €' },
  SEK: { price: '19.00', shown: '19 kr' },
  DKK: { price: '13.00', shown: '13 kr.' },
} as const
export const currencyOf = (lang: string): keyof typeof passPrices =>
  lang === 'en' ? 'GBP' : lang === 'sv' ? 'SEK' : lang === 'da' ? 'DKK' : 'EUR'
