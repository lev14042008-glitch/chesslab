const VERSION='2ec429743fe26abb58d8-true', PORTABLE=true;
// Build supplies VERSION and PORTABLE. Cache the complete self-contained document
// rather than a list of framework chunks that can change on each deployment.
const prefix = 'chesslab:' + self.registration.scope + ':'
const key = prefix + VERSION
const root = self.registration.scope
const shell = new URL(PORTABLE ? './' : 'ChessLab.html', root).href
const urls = [shell, 'chess.webmanifest', 'chess/icon-192.png', 'chess/icon-512.png', 'chess/maskable.png']
if (!PORTABLE)
  urls.push(
    ...[
      'knight.svg',
      'coach.svg',
      'kasparov.webp',
      'topalov.webp',
      'credits.txt',
      'stockfish-19-lite-single.js',
      'stockfish-19-lite-single.wasm',
    ].map((file) => 'chess/' + file),
  )
const resources = new Set(urls.map((url) => new URL(url, root).href))
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(key)
      await cache.addAll([...resources].map((url) => new Request(url, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== key) await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(root)) return
  // Do not intercept requests for lessons, quiz, API or third-party game providers.
  const relative = request.url.slice(root.length)
  const mainPage = request.mode === 'navigate' && ['', 'index.html', 'chess', 'chess/'].includes(relative)
  if (!mainPage && !resources.has(request.url)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(key)
      if (mainPage && !PORTABLE) {
        try {
          const response = await fetch(request)
          if (response.ok) return response
        } catch {}
      }
      return (await cache.match(mainPage ? shell : request.url)) || fetch(request)
    })(),
  )
})
