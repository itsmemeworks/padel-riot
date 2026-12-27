// The public encryption key for proposed squad names. No signing or account access.
// This runs locally, even on the static mirror. Nothing is sent while the visitor types.
const publicKey =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAj00Ux6Mc6IPe8iDrh7TTo8xtSNVKFmTqlQ5vrDwVww6e2mvb4hPbxe4q5eyX+ArBicCTdjmZcOM3F7LxB8uYx6elXYGQVJ/mMFwK3Al/+dX7FDFpoH2z/BsTds5QCt7Xlw/QUUgzCg41ANDqgmLag4TsEZS4TxCPMFKHNED6ORfJY+Avc7DHL5ukgeA/MuZ0W6tWRATPQ4yuVc9QO19ReCjJx38vQpAR35G3yBAhvaLhgwSs6ZgQDhGBRHpK2ZpNtVLTWTZ0bcNx9wRCFWtw0fwW02Ykr1pfWCrkv2D3X+q1hl2CZKhZkWvJeg1m4sendLkB6xaO0KIQUOOrcJqPBwIDAQAB'
let key: Promise<CryptoKey> | undefined
export async function proposal(name: string) {
  if (!name || name.length > 42) return ''
  const data = new TextEncoder().encode('squad-v1/' + Date.now() + '/' + name)
  key ??= crypto.subtle.importKey(
    'spki',
    Uint8Array.from(atob(publicKey), (c) => c.charCodeAt(0)),
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt'],
  )
  const encrypted = await crypto.subtle.encrypt('RSA-OAEP', await key, data)
  return (
    '?squad=' +
    btoa(String.fromCharCode(...new Uint8Array(encrypted)))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  )
}
