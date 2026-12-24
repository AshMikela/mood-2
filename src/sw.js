// Keeps the app's own files on the phone, so it opens without internet.
// The diary is never in here: it lives in the page's own storage and never leaves the phone.
// The app has two addresses: /selfhood/, and /mood-2/ from the time that was its name. Each keeps its own files, so neither throws away what the other one needs.
var V = '__VERSION__', MINE = /\/mood-2\/[^\/]*$/.test(self.location.pathname) ? 'mood2-' : 'selfhood-', VERSION = MINE + V, FONTS = MINE + 'fonts', CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

// Gets the page of one version, with that version written on it. While a new version is going online, the address can still hand out the old page for a while. That one is never kept, and neither is half a page.
function page(v) {
  // 'reload' goes past the browser's own memory, so a new version never keeps an old file.
  return fetch(new Request('./', { cache: 'reload' })).then(text).then(function (t) {
    if (t.indexOf("'" + v + "'") < 0 || !/<\/html>\s*$/.test(t)) throw new Error('not the page of this version');
    return caches.open(VERSION).then(function (c) { return c.put('./', new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-version': v } })); });
  });
}
function text(r) { if (!r.ok) throw new Error(r.status); return r.text(); }
function none() { /* no internet: next time */ }

// Gets whatever is missing. Another app on the same address may clear everything here, so this runs again whenever the page asks for it.
function fill() {
  return caches.open(VERSION).then(function (c) {
    return Promise.all(CORE.map(function (u) {
      return c.match(u).then(function (r) {
        return r || (u === './' ? page(V) : fetch(new Request(u, { cache: 'reload' })).then(function (x) { if (!x.ok) throw new Error(u); return c.put(u, x); }));
      });
    }));
  });
}

// Which version of the page is kept here. It can be newer than this worker, because the browser takes its time to swap the worker itself.
function kept() { return caches.open(VERSION).then(function (c) { return c.match('./'); }).then(function (r) { return r && (r.headers.get('x-version') || V); }); }

// Asks the address for its version. If it isn't the one that's kept here, the new page is fetched right away. Then every open window is told what's here now.
var asked = 0, asking = null;
function look() {
  if (!asking && Date.now() - asked > 1e4) asking = Promise.all([fetch('sw.js', { cache: 'no-store' }).then(text), kept()]).then(function (a) {
    var v = (/V = '([0-9a-f]{8})'/.exec(a[0]) || [])[1]; asked = Date.now(); if (v && v !== a[1]) return page(v);
  }).catch(none).then(function () { asking = null; });
  return Promise.resolve(asking).then(kept).then(function (v) { return v && self.clients.matchAll({ type: 'window' }).then(function (l) { l.forEach(function (w) { w.postMessage({ page: v }); }); }); }).catch(none);
}

self.addEventListener('install', function (e) { e.waitUntil(fill().then(function () { return self.skipWaiting(); })); });

// Only this app's own older versions are removed. Everything else on this address belongs to someone else.
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(MINE) === 0 && k !== VERSION && k !== FONTS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) { if (e.data === 'check') e.waitUntil(fill().catch(none).then(look)); });

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url); if (req.method !== 'GET') return;
  if (url.origin === self.location.origin) {
    // The app is being opened: it starts at once with what's here, and the question about a newer version is already on its way.
    if (req.mode === 'navigate') e.waitUntil(look());
    // If the files here were cleared and there's no internet either, the browser itself may still have the page.
    e.respondWith(caches.open(VERSION).then(function (c) { return c.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true }); }).then(function (r) { return r || fetch(req).catch(function () { return fetch(req.mode === 'navigate' ? './' : req.url, { cache: 'force-cache' }); }); }));
    return;
  }
  // The typeface: fetched once, then kept.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(function (c) {
      return c.match(req, { ignoreVary: true }).then(function (r) { return r || fetch(req).then(function (x) { if (x.ok || x.type === 'opaque') c.put(req, x.clone()); return x; }); });
    }));
  }
});
