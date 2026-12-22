declare const __RIOT_STANDALONE__: boolean
declare const __RIOT_CLOUD__: boolean
export const cloud = typeof __RIOT_CLOUD__ !== 'undefined' && __RIOT_CLOUD__
declare const __RIOT_SOURCE_URL__: string
export const standalone = typeof __RIOT_STANDALONE__ !== 'undefined' && __RIOT_STANDALONE__
export const sourceUrl = typeof __RIOT_SOURCE_URL__ !== 'undefined' ? __RIOT_SOURCE_URL__ : ''
export const liveEntry = standalone ? '#top' : '#app'
declare const __RIOT_DEPLOY_URL__: string
export const deployment = typeof __RIOT_DEPLOY_URL__ !== 'undefined' ? __RIOT_DEPLOY_URL__ : ''
// Only the published demo has a Cloudflare link. The downloaded demo stays offline.
export const showcase = standalone && Boolean(deployment)
// The GitHub Pages mirror is served below /padel-riot. No other edition
// changes its URL base, including standalone file downloads.
declare const __RIOT_MOUNT__: string
export const sitePrefix = typeof __RIOT_MOUNT__ !== 'undefined' ? __RIOT_MOUNT__ : ''
