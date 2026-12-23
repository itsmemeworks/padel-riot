import { isIP } from 'node:net'

// Use one rate-limit bucket for different spellings of the same address,
// including IPv4 peers accepted on a dual-stack socket.
function address(raw: string) {
  if (!raw || raw.includes('%')) return
  const family = isIP(raw)
  if (family === 4) return raw
  if (family !== 6) return
  const canonical = new URL('http://[' + raw + ']').hostname.slice(1, -1)
  const mapped = /^::ffff:([a-f0-9]+):([a-f0-9]+)$/.exec(canonical)
  if (!mapped) return canonical
  const high = parseInt(mapped[1], 16),
    low = parseInt(mapped[2], 16)
  return [high >> 8, high & 255, low >> 8, low & 255].join('.')
}

export function visitorAddress(value = '') {
  const trusted = new Set<string>()
  if (value.trim()) {
    for (const entry of value.split(',')) {
      const ip = address(entry.trim())
      if (!ip) throw Error('RIOT_TRUSTED_PROXIES expects comma-separated IP addresses.')
      trusted.add(ip)
    }
  }
  return (socket: string | undefined, forwarded: string | null) => {
    if (!socket || !trusted.size || !forwarded || !trusted.has(address(socket) ?? '')) return socket
    // Each trusted server can only vouch for its immediate peer. Never
    // inspect user-supplied entries to the left of the first untrusted hop.
    for (const item of forwarded.split(',').reverse()) {
      const ip = address(item.trim())
      if (!ip) return socket
      if (!trusted.has(ip)) return ip
    }
    return socket
  }
}
