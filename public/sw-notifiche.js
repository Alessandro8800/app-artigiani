// Notifiche (4/12): aggiunto al service worker dell'app (vite.config → workbox.importScripts).
// Tocco su una notifica o su un suo tasto: porta l'app al posto giusto. I tasti "Portami da…" e "Chiama"
// aprono direttamente la mappa o il telefono. Il resto lo fa l'app (13-notifiche.js → eseguiAzioneNotifica).
self.addEventListener('notificationclick', event => {
  const n = event.notification, dati = n.data || {}, azione = event.action || 'apri';
  n.close();
  if (azione === 'chiudi') return;
  const url = dati.azioni && dati.azioni[azione];
  if ((azione === 'vai' || azione === 'chiama') && url) { event.waitUntil(self.clients.openWindow(url)); return; }
  event.waitUntil((async () => {
    const aperte = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = aperte.find(c => new URL(c.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    if (app) {
      await app.focus();
      app.postMessage({ tipo: 'notifica', azione, dati });
      return;
    }
    const q = new URLSearchParams({ notifica: JSON.stringify(dati), azione });
    await self.clients.openWindow(new URL('./?' + q, self.registration.scope).href);
  })());
});

// Domani, col piccolo server: arriva solo la sveglia, e qui si mostrano le notifiche già pronte
// che l'app ha lasciato sul telefono (prossime-notifiche.json). Il server non conosce i nomi.
async function mostraQuelleDovute() {
  const c = await caches.open('notifiche');
  const r = await c.match('./prossime-notifiche.json');
  if (!r) return;
  const lista = await r.json(), adesso = Date.now();
  const inviate = await c.match('./notifiche-inviate.json').then(x => x ? x.json() : {}).catch(() => ({}));
  for (const n of lista) {
    if (n.quando > adesso || adesso - n.quando > 3600000 || inviate[n.chiave]) continue;
    inviate[n.chiave] = adesso;
    await self.registration.showNotification(n.titolo, {
      body: n.corpo, icon: './pwa-192x192.png', badge: './pwa-192x192.png', tag: n.chiave,
      data: { momento: n.momento, giorno: n.giorno, id: n.id ?? null, conferme: !!n.conferme, azioni: Object.fromEntries((n.azioni || []).map(a => [a.azione, a.url || ''])) },
      actions: (n.azioni || []).slice(0, 2).map(a => ({ action: a.azione, title: a.titolo })),
    });
  }
  await c.put('./notifiche-inviate.json', new Response(JSON.stringify(inviate)));
}
self.addEventListener('push', event => event.waitUntil(mostraQuelleDovute()));
self.addEventListener('periodicsync', event => { if (event.tag === 'notifiche') event.waitUntil(mostraQuelleDovute()); });
