// Keeps the app shell on the phone so it opens instantly and works offline.
// Bump VERSION whenever app files change so phones pick up the new version.
// Another location (westcliffe/sw.js) loads this file after setting PT_NS (its cache names), PT_ROOT (where the shared files are) and PT_SHELL.
const NS = self.PT_NS || '',
  ROOT = self.PT_ROOT || '';
const VERSION = NS + 'pt-3.12.22';
const SHELL = self.PT_SHELL || [
  './',
  'index.html',
  'app.css',
  'app.js',
  'config.js',
  'locations.js',
  'roastery.js', // a manager can switch to the roastery from here
  'mileage.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'brand/bird-gold.png',
  'brand/falcon.png',
  'brand/branch.png',
  'brand/shop-mark.svg',
  'brand/shop-logo.svg',
  'fonts/web-fonts.css',
  'fonts/oswald-latin-400-normal.woff2',
  'fonts/oswald-latin-500-normal.woff2',
  'fonts/work-sans-latin-400-normal.woff2',
  'fonts/work-sans-latin-500-normal.woff2',
  'fonts/work-sans-latin-600-normal.woff2',
  'fonts/exo-2-latin-700-normal.woff2',
  'fonts/exo-2-latin-800-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  ); // straight from the server, never the browser's cache
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.indexOf(NS + 'pt-') === 0 && k !== VERSION && k !== NS + 'pt-files')
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});
// App files: open from the copy saved on the phone straight away, and fetch the newest copy in the background for next
// time. (Waiting on GitHub first made every open slow, and on weak Wi-Fi it hung until the network gave up.)
// Files not saved yet come from the network and are saved as they arrive. Requests to the server (Google, Cloudflare)
// are never handled here. A VERSION bump still installs a complete fresh set, so updates show on the next open.
/** This app's own page, not another location's folder (westcliffe/, roastery/) that happens to sit under it. */
const own = (url) => {
  const home = new URL('./', self.location.href).pathname;
  return url.pathname === home || url.pathname === home + 'index.html';
};
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const nav = e.request.mode === 'navigate',
    key = nav ? new Request(url.origin + url.pathname) : e.request; // ?go=… links share one saved page
  e.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const hit = nav
        ? (await cache.match(key)) || (own(url) ? (await cache.match(e.request, { ignoreSearch: true })) || (await cache.match('index.html')) : undefined)
        : await cache.match(e.request);
      let stored = Promise.resolve();
      const net = fetch(e.request, { cache: 'no-cache' }).then((res) => {
        // always ask the server (a quick "unchanged" when nothing's new); a 404 or server error never replaces a good copy
        if (res.ok) stored = cache.put(key, res.clone()).catch(() => {});
        return res;
      });
      e.waitUntil(net.then(() => stored, () => {})); // keep the worker alive until the new copy is saved
      if (hit) return hit;
      // Nothing saved yet: the network, falling back to any saved copy (e.g. while GitHub Pages is down)
      const saved = () => cache.match(e.request).then((r) => r || caches.match(e.request)).then((r) => r || (nav && own(url) ? cache.match('index.html') : null));
      return net.then((res) => (res.ok ? res : saved().then((r) => r || res))).catch(() => saved().then((r) => r || Response.error()));
    })()
  );
});

// Push notifications (sent by the shop's Cloudflare Worker). Tapping one opens the right screen.
/* A message notification reached this phone: tell the chat service it was delivered. */
/* A message arrived while the app was closed: one more on the icon badge. (The app sets the exact number when it opens.) */
async function chatBadge(url) {
  if (!/^\?go=chat:/.test(String(url || '')) || !self.navigator || !('setAppBadge' in self.navigator)) return;
  try {
    const c = await caches.open(NS + 'chat-pass'),
      r = await c.match('/badge'),
      n = (r ? Number(await r.text()) || 0 : 0) + 1;
    await c.put('/badge', new Response(String(n)));
    await self.navigator.setAppBadge(n);
  } catch (_) {}
}
async function chatDelivered(url) {
  const m = /^\?go=chat:(.+)$/.exec(String(url || ''));
  if (!m) return;
  try {
    const c = await caches.open(NS + 'chat-pass'),
      r = await c.match('/chat-pass');
    if (!r) return;
    const p = await r.json();
    if (!p.ticket || p.exp * 1000 < Date.now()) return;
    await fetch(p.url + '/s/' + p.space + '/dlv?t=' + encodeURIComponent(p.ticket), {
      method: 'POST',
      body: JSON.stringify({ ch: decodeURIComponent(m[1]) }),
    });
  } catch (_) {}
}
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (_) {
    d = { body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    Promise.all([
      self.registration.showNotification(d.title || 'Team app', {
        body: d.body || '',
        tag: d.tag || undefined,
        renotify: !!d.tag,
        icon: ROOT + 'icons/icon-192.png',
        data: { go: String(d.url || '').replace(/^\?go=/, '') },
      }),
      chatDelivered(d.url),
      chatBadge(d.url),
    ])
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || '';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const c = list.find((x) => x.url.indexOf(self.registration.scope) === 0);
      if (c) {
        c.postMessage({ go });
        return c.focus();
      }
      return self.clients.openWindow(self.registration.scope + (go ? '?go=' + encodeURIComponent(go) : ''));
    })
  );
});
