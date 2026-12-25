// Independent of React, the entry module and dynamic imports. No inline script
// or credentials in the version check. Keep deep links in the address bar.
;(() => {
  const strings = /* TRANSLATIONS */ {}
  const retryKey = 'riot:load-retry'
  function preference(key) {
    try {
      return localStorage.getItem('riot:' + key)
    } catch {
      return null
    }
  }
  async function tryNewVersion() {
    try {
      const current = Array.from(document.scripts, (s) => s.getAttribute('src') || '').find((src) =>
        /^\/assets\/index-[\w-]+\.js$/.test(src),
      )
      if (!current || sessionStorage.getItem(retryKey)) return
      const response = await fetch('/', {
        cache: 'reload',
        mode: 'same-origin',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(6000),
      })
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return
      const next = (await response.text()).match(
        /<script\b[^>]*\ssrc=["'](\/assets\/index-[\w-]+\.js)["']/,
      )?.[1]
      if (!next || current === next) return
      sessionStorage.setItem(retryKey, '1')
      location.reload()
    } catch {
      // A blocked request or inaccessible tab storage leaves a manual retry.
    }
  }
  // Leave the static site and private invite fast path alone. A cold app
  // can still show its identity if the entry bundle takes a while to arrive.
  const arriving =
    /^#(?:start|app|s\/|enter|create)/.test(location.hash) ||
    (!location.hash && document.documentElement.dataset.install === 'single')
  const waiting = arriving
    ? setTimeout(() => {
        const mount = document.getElementById('root')
        if (!mount || mount.hidden || mount.childElementCount) return
        const mark = document.createElement('img')
        mark.alt = 'Padel Riot'
        mark.src = '/wordmark-line-on-dark.svg'
        mark.width = 160
        mark.style.cssText = 'display:block;position:fixed;inset:0;margin:auto;max-width:68vw'
        mount.append(mark)
      }, 200)
    : undefined
  let missing = false
  function show() {
    clearTimeout(waiting)
    const template = document.getElementById('load-error')
    if (!template) return
    const screen = template.content.firstElementChild
    const lang = [
      new URLSearchParams(location.search).get('lang'),
      preference('language'),
      ...(navigator.languages || []),
      navigator.language,
      'en',
    ]
      .map((tag) => tag?.split(/[-_]/)[0].toLowerCase())
      .find((code) => Object.hasOwn(strings, code))
    const choice = preference('dark')
    const day =
      choice === '0' || (choice !== '1' && window.matchMedia?.('(prefers-color-scheme: light)').matches)
    const colours = /* COLOURS */ {}
    const theme = document.querySelector('meta[name="theme-color"]')
    if (theme) theme.content = day ? colours.chalk : colours.night
    document.documentElement.lang = lang
    screen.classList.toggle('day', day)
    screen.querySelector('img').src = day ? '/wordmark-line-on-light.svg' : '/wordmark-line-on-dark.svg'
    const [heading, copy, reload] = strings[lang]
    screen.querySelector('h1').textContent = heading
    screen.querySelector('p').textContent = copy
    const button = screen.querySelector('button')
    button.textContent = reload
    button.onclick = () => location.reload()
    document.getElementById('root').hidden = true
    template.replaceWith(screen)
    button.focus()
    if (missing) void tryNewVersion()
  }
  window.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLScriptElement && event.target.type === 'module') {
        missing = true
        show()
      }
    },
    true,
  )
  // Optional parts of the app can recover locally from a failed import.
  // Only a fatal load error should take over the page.
  window.addEventListener('vite:preloadError', () => {
    missing = true
  })
  window.addEventListener('riot:load-error', show)
  window.addEventListener(
    'riot:opened',
    () => {
      try {
        clearTimeout(waiting)
        sessionStorage.removeItem(retryKey)
      } catch {
        /* Storage is optional. */
      }
    },
    { once: true },
  )
})()
