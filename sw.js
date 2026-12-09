/* الدورة الرمضانية ٢٨ — service worker: بيخلي التطبيق يفتح من غير نت */
const V = 'tn28-v4';
const SHELL = ['./', './index.html', 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(V)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  const same = url.origin === self.location.origin;
  const cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!same && !cdn) return;                 // أي نداء للسيرفر (Supabase) يعدي على النت زي ما هو
  if (same && (url.pathname.indexOf('/auth/v1') === 0 || url.pathname.indexOf('/rest/v1') === 0)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const cp = r.clone();
          caches.open(V).then((c) => c.put('./index.html', cp)).catch(() => {});
          return r;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((r) => {
        if (r && r.ok) { const cp = r.clone(); caches.open(V).then((c) => c.put(req, cp)).catch(() => {}); }
        return r;
      }).catch(() => hit);
    })
  );
});
