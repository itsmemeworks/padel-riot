import { renderToStaticMarkup } from 'react-dom/server'
import { previewLanguage } from '../src/language'
import spanish from '../src/locales/es.json'
import siteSpanish from '../src/website/locales/es.json'
import { Website } from '../src/website/Website'

export function render(lang: 'en' | 'es') {
  previewLanguage(lang, lang === 'es' ? { ...spanish, ...siteSpanish } : {})
  return renderToStaticMarkup(<Website arrival={{ route: '' }} />)
}
