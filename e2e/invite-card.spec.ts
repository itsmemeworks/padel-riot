import { expect, test } from '@playwright/test'

test('messaging previews work without JavaScript or an invitation secret', async ({
  page,
  request,
  baseURL,
}) => {
  const entry = test.info().project.metadata.edition === 'cloud' ? '/open' : '/'
  const titles = new Set<string>()
  for (const lang of ['en', 'es', 'it', 'fr', 'pt', 'nl', 'de', 'sv', 'da', 'fi', 'bad']) {
    const r = await request.get(entry + '?lang=' + lang + '&squad=Secret#join/private-group/private-key')
    expect(r.ok()).toBe(true)
    const html = await r.text()
    expect(html).not.toMatch(/Secret|private-group|private-key/)
    const meta = await page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'text/html')
      return Object.fromEntries(
        Array.from(doc.querySelectorAll('meta[property]'), (el) => [
          el.getAttribute('property')!,
          el.getAttribute('content'),
        ]),
      )
    }, html)
    if (lang === 'en' || lang === 'bad') expect(meta['og:title']).toBe('You’re invited to a padel squad')
    expect(meta['og:description']).toBeTruthy()
    expect(meta['og:image:alt']).toBeTruthy()
    expect(meta['og:image']).toBe(baseURL + '/invite-preview.png')
    expect(meta['og:image:width']).toBe('1200')
    expect(meta['og:image:height']).toBe('630')
    expect(meta['og:image:type']).toBe('image/png')
    titles.add(meta['og:title']!)
  }
  expect(titles.size).toBe(10)
  const image = await request.get('/invite-preview.png')
  expect(image.headers()['content-type']).toContain('image/png')
  const png = await image.body()
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
})
