// The draft never forms part of the match record or its sync payload.
const prefix = 'riot.chat.draft/'
export function threadKey(group: string, me: string, game: string) {
  return [prefix + group, me, game].join('/')
}
export function readMessage(key: string) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const d = JSON.parse(raw)
      if (
        typeof d.text === 'string' &&
        d.text.length <= 300 &&
        (!d.reply || typeof d.reply === 'string')
      )
        return { text: d.text as string, reply: d.reply as string | undefined }
    }
  } catch {
    /* Storage is optional. */
  }
  return { text: '', reply: undefined }
}
export function saveMessage(key: string, text: string, reply?: string) {
  try {
    if (!text && !reply) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify({ text, reply }))
    return true
  } catch {
    return false
  }
}
// Keep editor state scoped to its membership.
export function forgetMessages(group: string, me?: string) {
  if (!me) return clearMessages(group)
  try {
    const scope = threadKey(group, me, '')
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(scope)) localStorage.removeItem(key)
    }
  } catch {
    /* Storage is optional. */
  }
}
export function clearMessages(group: string, me?: string, removed: string[] = []) {
  try {
    for (const k of Object.keys(localStorage)) {
      if (
        k.startsWith(prefix + group + '/') &&
        (!me || !k.startsWith(prefix + group + '/' + me + '/') || removed.includes(k.split('/').at(-1)!))
      )
        localStorage.removeItem(k)
    }
  } catch {
    /* Storage is optional. */
  }
}
