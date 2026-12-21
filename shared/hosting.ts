// One monthly pass follows a player across the Cloud squads they link.
// Self-hosts never require a pass. No card or trial is created at sign-up.
export const cloudPlan = {
  unit: 'player',
  period: 'monthly',
  currency: 'GBP',
  pence: 149,
  requiredFor: 'recording',
} as const
