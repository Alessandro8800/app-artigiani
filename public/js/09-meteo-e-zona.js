// 09-meteo-e-zona.js — Meteo nel calendario e zona di lavoro.

// ======== Meteo: pioggia prevista nel calendario ========
// Da MET Norway (istituto meteorologico norvegese, pubblico): gratis anche per uso commerciale,
// licenza CC BY 4.0, basta citarlo. Previsioni fino a 9 giorni. Per l'Italia dà i millimetri di pioggia
// (la probabilità in % c'è solo per i paesi nordici), quindi: da 0,5 mm "possibile", da 4 mm "pioggia".
// LA TUA ZONA (Impostazioni → La tua zona): paese/città dove lavori di solito. Serve a:
// meteo, suggerimenti delle vie (cerca prima qui intorno) e "Apri in Maps" per le vie senza paese.
let zonaMeteo = { nome: 'Monza', lat: 45.5845, lon: 9.2744 };   // finché non la scegli: una zona della Brianza
let zonaScelta = false;                                          // true quando l'utente l'ha impostata
let zonaConferma = null;  // per mostrare "✓ Zona impostata" subito dopo la scelta
// ======== ZONA DI LAVORO ========
function impostaZona(z) {
  zonaMeteo = { nome: z.nome, lat: +z.lat, lon: +z.lon, dettaglio: z.dettaglio || '' };
  zonaScelta = true;
  zonaConferma = { ...zonaMeteo, quando: Date.now() };
  _doveCache.clear();               // i suggerimenti delle vie ora cercano nella nuova zona
  dbSalva(); caricaMeteo();
  avvisa(`La tua zona: ${z.nome}`);
}
// Cerca un paese/città in Italia (OpenStreetMap, gratis, senza chiave)
async function cercaZona(testo) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(testo)}&countrycodes=it&limit=6&addressdetails=1&featureType=settlement`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'it' } });
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).map(x => {
    const a = x.address || {};
    const paese = a.city || a.town || a.village || a.municipality || a.hamlet || x.name;
    const prov = a.county || a.state || '';
    return { nome: paese, dettaglio: [prov, a.state && a.state !== prov ? a.state : ''].filter(Boolean).join(', '), lat: x.lat, lon: x.lon };
  }).filter((z, i, tutti) => z.nome && tutti.findIndex(y => y.nome === z.nome && y.dettaglio === z.dettaglio) === i);
}
// Dal GPS al nome del paese
async function zonaDaPosizione(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=12&addressdetails=1`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'it' } });
  const a = (await r.json()).address || {};
  return { nome: a.city || a.town || a.village || a.municipality || 'La tua zona', dettaglio: [a.county, a.state].filter(Boolean).join(', '), lat, lon };
}
// (9/12) Photon a volte non risponde per niente: la casella restava su "Cerco…" per sempre (il fratello, subito dopo la guida).
// Ora dopo qualche secondo si smette di aspettare e si passa all'altro servizio (Nominatim).
async function fetchConTempo(url, opz = {}, ms = 3500) {
  const ctrl = new AbortController(); let scaduto = false;
  const t = setTimeout(() => { scaduto = true; ctrl.abort(); }, ms);
  const fuori = opz.signal;
  if (fuori) { if (fuori.aborted) ctrl.abort(); else fuori.addEventListener('abort', () => ctrl.abort(), { once: true }); }
  try { return await fetch(url, { ...opz, signal: ctrl.signal }); }
  catch (e) { if (scaduto) throw new Error('Il servizio non risponde'); throw e; }
  finally { clearTimeout(t); }
}
// Ricerca mentre scrivi ("conegl" → Conegliano, Treviso): Photon (OpenStreetMap, gratis) capisce le parole a metà.
// Se Photon non risponde: elenco vuoto (non salvato), e chi chiama prova con cercaZona.
const _zonaCache = new Map();
async function cercaZonaRapida(testo) {
  const q = normalizza(testo);
  if (_zonaCache.has(q)) return _zonaCache.get(q);
  const PAESI = ['city', 'town', 'village', 'municipality', 'suburb', 'hamlet'];
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(testo)}&limit=10&osm_tag=place&bbox=6.6,35.4,18.6,47.1`;
  let dati;
  try { const r = await fetchConTempo(url); if (!r.ok) throw new Error(r.status); dati = await r.json(); }
  catch (e) { return []; }
  const trovati = dati.features
    .filter(f => f.properties.countrycode === 'IT' && PAESI.includes(f.properties.osm_value))
    .map(f => ({ nome: f.properties.name, dettaglio: [f.properties.county, f.properties.state].filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }))
    .filter((z, i, tutti) => tutti.findIndex(y => y.nome === z.nome && y.dettaglio === z.dettaglio) === i)
    .slice(0, 5);
  _zonaCache.set(q, trovati);
  return trovati;
}
// "via Roma 12" senza paese → "via Roma 12, Conegliano" (per Maps). Se il paese c'è già, non tocco niente.
function indirizzoCompleto(dove) {
  const d = (dove || '').trim();
  if (!d || !zonaScelta) return d;
  if (normalizza(d).includes(normalizza(zonaMeteo.nome))) return d;
  const soloVia = /^(via|viale|v\.le|piazza|p\.zza|piazzale|corso|c\.so|vicolo|largo|strada|str\.|localita|località|loc\.|contrada|borgo)\s.+?\d+\s*(?:[\/\-]?\s*[a-z]{1,3}|bis|ter)?$/i.test(d) || !/\d/.test(d) && d.split(/\s+/).length <= 4;
  return soloVia ? `${d}, ${zonaMeteo.nome}` : d;
}
let meteo = {}, meteoStato = 'non caricato';
let meteoAcceso = false;  // (5/12) spento di base (scelta di Ale): si accende dalle Impostazioni
const PIOGGIA_POSSIBILE = 0.5, PIOGGIA_SICURA = 4;
const livelloPioggia = s => { if (!meteoAcceso) return 0; const mm = meteo[s]; return mm == null ? 0 : mm >= PIOGGIA_SICURA ? 2 : mm >= PIOGGIA_POSSIBILE ? 1 : 0; };
const testoPioggia = s => { if (!meteoAcceso) return ''; const mm = meteo[s]; if (mm == null || mm < PIOGGIA_POSSIBILE) return ''; return `${livelloPioggia(s) === 2 ? 'Pioggia' : 'Possibile pioggia'} · ${String(Math.round(mm * 10) / 10).replace('.', ',')} mm`; };
const GOCCIA = '<svg class="goccia" width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M5 0C5 0 0 5.6 0 8a5 5 0 0010 0C10 5.6 5 0 5 0z" fill="currentColor"/></svg>';
async function caricaMeteo() {
  if (!meteoAcceso) { meteoStato = 'spento'; return; }   // (5/12) spento: niente richieste a internet
  meteoStato = 'in caricamento';
  try {
    // Coordinate con al massimo 4 decimali, come chiede MET Norway
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${zonaMeteo.lat.toFixed(4)}&lon=${zonaMeteo.lon.toFixed(4)}`;
    const risposta = await fetch(url, { headers: { 'User-Agent': 'AppArtigiani/0.4 github.com/app-artigiani' } });
    if (!risposta.ok) throw new Error(risposta.status);
    const dati = await risposta.json();
    // Pioggia nelle ore di lavoro (7-19): dalle previsioni ora per ora quando ci sono, se no a blocchi di 6 ore
    const perGiorno = {}, orari = new Set();
    for (const t of dati.properties.timeseries) {
      const d = new Date(t.time), giorno = iso(d), h = d.getHours();
      const uno = t.data.next_1_hours, sei = t.data.next_6_hours;
      if (uno) { orari.add(giorno); if (h >= 7 && h < 19) perGiorno[giorno] = (perGiorno[giorno] || 0) + (uno.details.precipitation_amount || 0); }
      else if (sei && !orari.has(giorno) && h >= 4 && h < 16) perGiorno[giorno] = (perGiorno[giorno] || 0) + (sei.details.precipitation_amount || 0);
      else if (!(giorno in perGiorno)) perGiorno[giorno] = perGiorno[giorno] || 0;
    }
    meteo = perGiorno; meteoStato = 'ok';
  } catch (e) { meteoStato = 'non disponibile'; }
  tutto();
  if (!$('vista-impostazioni').hidden) disegnaImpostazioni();
}
