import { renderToStaticMarkup } from 'react-dom/server'
import type { SiteLanguage } from '../shared/pages'
import { languages, previewLanguage, tr } from '../src/language'
import { Website } from '../src/website/Website'
import { terms } from '../src/website/launch'
import { NAMES, label } from '../src/website/league'
import { questions } from '../src/website/sections/Rest'

type Words = Record<string, string>
const app = import.meta.glob<Words>('../src/locales/*.json', { import: 'default', eager: true })
const site = import.meta.glob<Words>('../src/website/locales/*.json', { import: 'default', eager: true })

const plain = (html: string) =>
  html
    // Links inside an answer only make sense on the page.
    .replace(/<a .*?<\/a>/g, '')
    .replace(/<[^>]+>/g, '')
    .replaceAll('&#x27;', '’')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * One language of the website, and what search engines, link previews and
 * assistants are told about it. Everything they get is something the page says.
 */
export function render(lang: SiteLanguage) {
  previewLanguage(
    lang,
    lang === 'en'
      ? {}
      : { ...app[`../src/locales/${lang}.json`], ...site[`../src/website/locales/${lang}.json`] },
  )
  const promise = tr('The app that gets your mates on court, draws the teams and keeps score.')
  const free = terms.offer() + ' ' + tr('No card needed') + '.'
  return {
    language: languages[lang],
    html: renderToStaticMarkup(<Website arrival={{ route: '' }} />),
    title: tr('Padel Riot · Your own padel league'),
    promise,
    free,
    description: promise + ' ' + free,
    price: terms.short(),
    alt: plain(
      [tr('Your own'), tr('padel league.'), tr('6–4. {0} goes top.', label(NAMES[0]))].join(' '),
    ),
    questions: questions().map(([question, answer]) => ({
      question,
      answer: plain(renderToStaticMarkup(<>{answer}</>)),
    })),
  }
}
export type Page = ReturnType<typeof render>
