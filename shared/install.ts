// No ambiguous characters, so a setup code can also be copied by hand.
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export function newInstallCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes, (x) => alphabet[x & 31])
    .join('')
    .match(/.{4}/g)!
    .join('-')
}
export function usableCode(code: string) {
  // Also allow a unique password-manager secret supplied directly at Cloudflare.
  return /^[!-~]{20,128}$/.test(code) && new Set(code).size >= 8
}
