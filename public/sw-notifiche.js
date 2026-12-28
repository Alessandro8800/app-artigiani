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

// (10/12) Col piccolo server: arriva solo la sveglia (vuota), e qui si mostrano le notifiche già pronte
// che l'app ha lasciato sul telefono (prossime-notifiche.json). Il server conosce solo le ore, non i nomi.
// silenzio = arriva senza suonare (i riassunti della mattina e della sera).
async function mostraQuelleDovute() {
  const c = await caches.open('notifiche');
  const r = await c.match('./prossime-notifiche.json');
  if (!r) return;
  const lista = await r.json(), adesso = Date.now();
  const inviate = await c.match('./notifiche-inviate.json').then(x => x ? x.json() : {}).catch(() => ({}));
  for (const n of lista) {
    if (n.quando > adesso + 90000 || adesso - n.quando > 3600000 || inviate[n.chiave]) continue;   // (28/12) +90 s: il server sveglia allo scoccare del minuto, e l'orologio del telefono può essere un po' indietro
    inviate[n.chiave] = adesso;
    await self.registration.showNotification(n.titolo, {
      body: n.corpo, icon: './pwa-192x192.png', badge: './badge-96x96.png', tag: n.chiave, silent: !!n.silenzio,
      data: { momento: n.momento, giorno: n.giorno, id: n.id ?? null, conferme: !!n.conferme, azioni: Object.fromEntries((n.azioni || []).map(a => [a.azione, a.url || ''])) },
      actions: (n.azioni || []).slice(0, 2).map(a => ({ action: a.azione, title: a.titolo })),
    });
  }
  await c.put('./notifiche-inviate.json', new Response(JSON.stringify(inviate)));
}
self.addEventListener('push', event => event.waitUntil(mostraQuelleDovute()));
self.addEventListener('periodicsync', event => { if (event.tag === 'notifiche') event.waitUntil(mostraQuelleDovute()); });

// (10/12) Ripristino diretto da WhatsApp. Nel manifest (vite.config → share_target) l'app compare tra le scelte di
// "Condividi" per i file di testo; Android manda il file qui (POST a ./condividi). Lo mettiamo nella cache "condivisi"
// e apriamo l'app con ?ripristina=1: l'app (13-notifiche.js → leggiCopiaCondivisa) chiede "Ripristinare?".
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || !url.pathname.endsWith('/condividi')) return;
  event.respondWith((async () => {
    try {
      const dati = await event.request.formData();
      // (13/12) Anche i contatti (.vcf): se il telefono ne manda uno per contatto, si mettono in fila
      const files = dati.getAll('copia').filter(f => typeof f !== 'string');
      const file = files[0];
      if (file) {
        const tuttiContatti = files.every(f => /\.vcf$/i.test(f.name) || /vcard/i.test(f.type));
        const corpo = files.length > 1 && tuttiContatti ? new Blob(files.flatMap(f => [f, '\n'])) : file;
        const c = await caches.open('condivisi');
        await c.put('./copia-condivisa', new Response(corpo, { headers: { 'X-Nome': encodeURIComponent(file.name || 'copia.txt') } }));
      } else {
        // (13/12) Contatto condiviso come testo (nome e numero scritti), senza file
        const testo = [dati.get('title'), dati.get('text')].filter(t => typeof t === 'string' && t.trim()).join('\n');
        if (testo) {
          const c = await caches.open('condivisi');
          await c.put('./copia-condivisa', new Response(testo, { headers: { 'X-Nome': 'testo-condiviso.txt' } }));
        }
      }
    } catch (e) { /* l'app dirà che la copia non è arrivata */ }
    return Response.redirect(new URL('./?ripristina=1', self.registration.scope).href, 303);
  })());
});
