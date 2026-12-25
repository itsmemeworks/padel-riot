// What the website tells machines. Search engines read the structured data in
// each page, and some assistants look for llms.txt. Both repeat the page's own
// words, so they can't promise anything it doesn't.
import { cloudSite, upstream, website } from '../shared/source.js'
import { currencyOf, passPrices } from '../shared/hosting'
import { pagePath, siteLanguages, type SiteLanguage } from '../shared/pages'
import type { Page } from './riot-home'

export function structuredData(page: Page, lang: SiteLanguage, code: string, cover: string) {
  const address = website + pagePath(lang)
  const priceCurrency = currencyOf(lang)
  const { price } = passPrices[priceCurrency]
  const maker = { '@id': website + '#maker' }
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        ...maker,
        name: 'Padel Riot',
        url: website,
        logo: { '@type': 'ImageObject', url: website + 'icon-512.png', width: 512, height: 512 },
        sameAs: [upstream],
      },
      {
        '@type': 'WebSite',
        '@id': website + '#site',
        name: 'Padel Riot',
        url: website,
        inLanguage: [...siteLanguages],
        publisher: maker,
      },
      {
        '@type': 'WebApplication',
        '@id': website + '#app',
        name: 'Padel Riot',
        url: address,
        description: page.promise,
        image: cover,
        applicationCategory: 'SportsApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Any modern browser',
        inLanguage: [...siteLanguages],
        license: upstream + '/blob/main/LICENSE',
        publisher: maker,
        offers: {
          '@type': 'Offer',
          url: cloudSite,
          description: page.price,
          price,
          priceCurrency,
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price,
            priceCurrency,
            billingDuration: 'P1M',
            unitText: 'player',
          },
        },
      },
      {
        '@type': 'FAQPage',
        '@id': address + '#questions',
        url: address + '#faq',
        inLanguage: code,
        isPartOf: { '@id': website + '#site' },
        about: { '@id': website + '#app' },
        mainEntity: page.questions.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
  }
  // The one character that could end the script early.
  return JSON.stringify(data).replaceAll('<', '\\u003c')
}

export function assistantNotes(page: Page, pages: readonly (readonly [SiteLanguage, Page])[]) {
  return `# Padel Riot

> ${page.promise} ${page.price}

- [Start a squad](${cloudSite}#create): ${page.free}
- [Try the demo](${website}#demo): made-up players, nothing to sign up for
- [What’s the difference?](${website}#install): with us, or free on your own server
- [Run it yourself](${upstream}): free and open source, AGPL-3.0

## Questions

${page.questions.map(({ question, answer }) => `### ${question}\n\n${answer}`).join('\n\n')}

## Languages

${pages.map(([code, { language }]) => `- [${language}](${website}${pagePath(code)})`).join('\n')}
`
}
