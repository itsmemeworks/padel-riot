// Match the same alphabet as device links and case codes. Clipboard text
// can include formatting marks and the value itself can include punctuation.
export const plainText = (text: string) =>
  text.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g, '')
export const privateLink = (text: string) =>
  /(?:[?#&](?:invite|join|device|link|setup|approve|claim|pass|key|recover)[=/]|[a-z0-9_-]{43,})/i.test(
    plainText(text),
  )
