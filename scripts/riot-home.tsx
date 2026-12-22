import { renderToStaticMarkup } from 'react-dom/server'
import { Landing } from '../src/Landing'
import { previewLanguage } from '../src/language'
import spanish from '../src/locales/es.json'

export function render(lang: 'en' | 'es') {
  previewLanguage(lang, lang === 'es' ? spanish : {})
  return renderToStaticMarkup(<Landing />)
}
