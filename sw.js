// Funciona sem internet depois da 1ª vez.
// - Pyodide (CDN, endereço com versão): guardado uma vez, nunca baixa de novo.
// - Arquivos do site: rede primeiro (o cache HTTP do navegador evita baixar de novo o que não mudou); sem rede, a cópia guardada.
const CACHE = "programa-v2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const guardar = r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; };
  if (new URL(e.request.url).origin !== location.origin) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(guardar)));
  } else {
    e.respondWith(fetch(e.request).then(guardar).catch(() => caches.match(e.request, {ignoreSearch: true})));
  }
});
