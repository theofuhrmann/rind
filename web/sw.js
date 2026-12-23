// A project site may be hosted under /projects/rind/ alongside other apps on the origin.
const scope = self.registration.scope
const prefix = 'rind-shell:' + scope + ':'
const version = prefix + '0.2.1'
const assets = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'apple.png',
  'icon.png', 'art.js', 'store.js', 'database.js', 'catalog.js', 'sync.js',
  'views.js', 'app.js', 'taste.html', 'taste.js'
]
const shell = new Set(assets.map(path => new URL(path, scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll([...shell].map(url => new Request(url, {cache: 'reload'})))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== version)
      .map(key => caches.delete(key))
  )))
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !shell.has(request.url)) return
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(request)) || fetch(request)
  ))
})
