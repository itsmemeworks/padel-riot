declare const __RIOT_STANDALONE__: boolean
declare const __RIOT_SOURCE_URL__: string
export const standalone = typeof __RIOT_STANDALONE__ !== 'undefined' && __RIOT_STANDALONE__
export const sourceUrl = typeof __RIOT_SOURCE_URL__ !== 'undefined' ? __RIOT_SOURCE_URL__ : ''
export const liveEntry = standalone ? '#top' : '#app'
