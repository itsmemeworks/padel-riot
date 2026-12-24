import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHash } from 'node:crypto'
import { brotliCompress, gzip, constants } from 'node:zlib'
import { promisify } from 'node:util'

const brotli = promisify(brotliCompress)
const deflateGzip = promisify(gzip)
const variants = new Map<string, Buffer>()
const budget = 12 * 1024 * 1024
let size = 0

// A preference explicitly given to a coding overrides the wildcard, including q=0.
function choose(header: string) {
  const weights = new Map<string, number>()
  for (const token of header.split(',')) {
    const match =
      /^\s*(br|gzip|\*|identity)\s*(?:;\s*q\s*=\s*(1(?:\.0{0,3})?|0(?:\.\d{0,3})?))?\s*$/i.exec(token)
    if (match) weights.set(match[1].toLowerCase(), Number(match[2] ?? 1))
  }
  const fallback = weights.get('*') ?? 0
  const br = weights.get('br') ?? fallback,
    zip = weights.get('gzip') ?? fallback
  if (Math.max(br, zip) < (weights.get('identity') ?? 0)) return ''
  return br > 0 && br >= zip ? 'br' : zip > 0 ? 'gzip' : ''
}

async function encode(key: string, coding: 'br' | 'gzip', input: Buffer) {
  const hit = variants.get(key)
  if (hit) return hit
  const data =
    coding === 'br'
      ? await brotli(input, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
      : await deflateGzip(input)
  if (data.length <= budget && !variants.has(key)) {
    for (const [id, old] of variants) {
      if (size + data.length <= budget) break
      size -= old.length
      variants.delete(id)
    }
    variants.set(key, data)
    size += data.length
  }
  return data
}

// Called only for public files. Derive validators from the final bytes, since
// identical paths can serve different translated social cards. Never cache API data.
export async function serveStatic(req: IncomingMessage, res: ServerResponse, source: Buffer) {
  const type = String(res.getHeader('Content-Type'))
  const compressible = /^(text\/|image\/svg|application\/(manifest|wasm))/.test(type)
  if (compressible) res.setHeader('Vary', 'Accept-Encoding')
  const coding = compressible ? choose(req.headers['accept-encoding'] ?? '') : ''
  const digest = createHash('sha256').update(source).digest('base64url')
  const tag = '"' + digest + '-' + (coding || 'plain') + '"'
  res.setHeader('ETag', 'W/' + tag)
  if (coding) res.setHeader('Content-Encoding', coding)
  if (
    req.headers['if-none-match']
      ?.split(',')
      .some((item) => item.trim() === '*' || item.trim().replace(/^W\//, '') === tag)
  ) {
    res.statusCode = 304
    res.end()
    return
  }
  const data = coding ? await encode(tag, coding, source) : source
  res.setHeader('Content-Length', data.length)
  res.end(req.method === 'HEAD' ? undefined : data)
}
