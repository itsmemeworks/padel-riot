// The public website has a page of its own in every language, so each one can
// be found in search and unfurls in the right words. English is at the root.
export const siteLanguages = ['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi'] as const
export type SiteLanguage = (typeof siteLanguages)[number]

const known = (code?: string): code is SiteLanguage =>
  (siteLanguages as readonly string[]).includes(code || '')

/** What follows the site's address. Empty for English. */
export const pagePath = (lang: SiteLanguage) => (lang === 'en' ? '' : lang + '/')

/** The language with its page at this path, given without the leading slash. */
export function pageLanguage(path: string): SiteLanguage | undefined {
  if (!path) return 'en'
  const code = path.endsWith('/') ? path.slice(0, -1) : ''
  return code !== 'en' && known(code) ? code : undefined
}

/** The page for an address that asks for a language, such as ?lang=es-MX. */
export function askedLanguage(tag: string | null): SiteLanguage | undefined {
  const code = tag?.toLowerCase().split(/[-_]/)[0]
  return known(code) ? code : undefined
}
