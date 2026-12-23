// Messaging clients fetch HTML without the fragment. Only use this host and the link language.
const copy: Record<string, [string, string]> = {
  en: [
    'You’re invited to a padel squad',
    'See who invited you, pick a nickname and join the next match on Padel Riot.',
  ],
  es: [
    'Te invitan a un grupo de pádel',
    'Mira quién te ha invitado, elige un apodo y apúntate al próximo partido en Padel Riot.',
  ],
  it: [
    'Ti hanno invitato in un gruppo di padel',
    'Scopri chi ti ha invitato, scegli un soprannome e partecipa alla prossima partita su Padel Riot.',
  ],
  fr: [
    'Une invitation à rejoindre un groupe de padel',
    'Découvre qui t’invite, choisis ton pseudo et rejoins le prochain match sur Padel Riot.',
  ],
  pt: [
    'Tens um convite para um grupo de padel',
    'Vê quem te convidou, escolhe uma alcunha e junta-te ao próximo jogo no Padel Riot.',
  ],
  nl: [
    'Je bent uitgenodigd voor een padelgroep',
    'Kijk wie je uitnodigt, kies een bijnaam en doe mee aan de volgende wedstrijd op Padel Riot.',
  ],
  de: [
    'Du bist zu einer Padel-Gruppe eingeladen',
    'Schau nach, wer dich einlädt, wähle einen Spitznamen und sei beim nächsten Match auf Padel Riot dabei.',
  ],
  sv: [
    'Du är inbjuden till ett padelgäng',
    'Se vem som bjudit in dig, välj ett smeknamn och spela nästa match på Padel Riot.',
  ],
  da: [
    'Du er inviteret til en padelgruppe',
    'Se, hvem der har inviteret dig, vælg et kaldenavn, og vær med i den næste kamp på Padel Riot.',
  ],
  fi: [
    'Sait kutsun padelporukkaan',
    'Katso, kuka kutsui sinut, valitse lempinimi ja lähde mukaan seuraavaan peliin Padel Riotissa.',
  ],
}
export function inviteMeta(url: URL): ReadonlyMap<string, string> {
  const lang = url.searchParams.get('lang') || 'en'
  const [title, description] = Object.hasOwn(copy, lang) ? copy[lang] : copy.en
  return new Map([
    ['og:title', title],
    ['og:description', description],
    ['og:image', new URL('/invite-preview.png', url.origin).href],
    ['og:image:alt', 'Padel Riot · ' + title],
  ])
}

export function invitePage(response: Response, url: URL, singleInstall = false) {
  if (url.pathname !== '/' || !response.headers.get('content-type')?.includes('text/html'))
    return response
  const meta = inviteMeta(url)
  const page = new HTMLRewriter().on('meta[property]', {
    element(e) {
      const content = meta.get(e.getAttribute('property') || '')
      if (content) e.setAttribute('content', content)
    },
  })
  if (singleInstall)
    page.on('html', {
      element(e) {
        e.setAttribute('data-install', 'single')
      },
    })
  return page.transform(response)
}
