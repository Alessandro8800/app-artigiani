// 09-meteo-e-zona.js — Meteo (nel titolo del giorno) e zona di lavoro.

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
// ======== METEO (rifatto il 12/12, scelta del titolare in prove/meteo.html) ========
// Spento di base. Usa SOLO la zona del Profilo: se la zona non c'è non chiede niente (prima usava Monza senza dirlo).
// Nel calendario nessun segno: il tempo sta sulla riga del titolo del giorno (sotto il calendario);
// toccandolo si apre la striscia di oggi e dei 5 giorni dopo. Oltre non si mostra (previsioni poco affidabili:
// confrontate con un altro servizio, dopo 5 giorni dicevano cose diverse).
// Dati di MET Norway (gratis anche per uso commerciale, CC BY 4.0: il credito è in Impostazioni › Meteo).
let meteo = {}, meteoStato = 'non caricato', meteoQuando = 0, meteoZona = '', meteoTentativo = 0;
let meteoAcceso = false;   // spento di base (scelta del titolare)
let meteoGelo = false;     // avvisa anche col gelo la mattina (spento di base)
let meteoVento = false;    // avvisa anche col vento forte (spento di base)
let meteoStrisciaAperta = false;
const METEO_GIORNI = 5;            // oggi + 5 giorni dopo
const ORA_INIZIO = 7, ORA_FINE = 19;   // ore di lavoro
const PIOGGIA_ORA = 0.2;           // mm in un'ora per dire "piove in quell'ora"
const PIOGGIA_BLOCCO = 1;          // mm in un blocco di 6 ore (dal 3° giorno MET dà solo blocchi)
const PIOGGIA_GIORNO = 1;          // mm nelle ore di lavoro per dire "pioggia" quel giorno
const VENTO_FORTE = 9;             // m/s di vento medio (circa 32 km/h)
const METEO_VALIDO_MS = 60 * 60 * 1000;   // le previsioni si richiedono al massimo una volta all'ora (regola di MET)

// Il simbolo di MET ("partlycloudy_day", "rain"...) → il nostro
function simboloMeteo(codice) {
  const c = (codice || '').replace(/_(day|night|polartwilight)$/, '');
  if (/snow|sleet/.test(c)) return 'neve';
  if (/rain|thunder/.test(c)) return 'pioggia';
  if (c === 'fog') return 'nebbia';
  if (c === 'cloudy') return 'nuvola';
  if (c === 'partlycloudy') return 'poco';
  return 'sole';   // clearsky, fair
}
const NOMI_SIMBOLO = { sole: 'Sereno', poco: 'Poco nuvoloso', nuvola: 'Nuvoloso', nebbia: 'Nebbia', pioggia: 'Pioggia', neve: 'Neve' };

// Dalle previsioni ora per ora (e poi a blocchi di 6 ore) ai giorni: pioggia (quanta e da che ora), temperature, gelo, vento, cielo.
// Le ore sono quelle del telefono (ora italiana).
function giorniDaPrevisioni(serie) {
  const g = {};
  const giorno = s => g[s] || (g[s] = { mm: 0, dalle: null, alle: null, min: Infinity, max: -Infinity, mattina: Infinity, vento: 0, cieli: {}, orari: false });
  for (const t of serie) {
    const d = new Date(t.time), s = iso(d), h = d.getHours(), x = giorno(s);
    const det = (t.data.instant && t.data.instant.details) || {};
    if (det.air_temperature != null) {
      x.min = Math.min(x.min, det.air_temperature); x.max = Math.max(x.max, det.air_temperature);
      if (h >= 5 && h <= 9) x.mattina = Math.min(x.mattina, det.air_temperature);
    }
    const uno = t.data.next_1_hours, sei = t.data.next_6_hours;
    if (uno) {
      x.orari = true;
      if (h < ORA_INIZIO || h >= ORA_FINE) continue;
      const mm = uno.details.precipitation_amount || 0;
      x.mm += mm;
      if (mm >= PIOGGIA_ORA) { if (x.dalle == null) x.dalle = h; x.alle = h + 1; }
      if (det.wind_speed != null) x.vento = Math.max(x.vento, det.wind_speed);
      const c = simboloMeteo(uno.summary && uno.summary.symbol_code); x.cieli[c] = (x.cieli[c] || 0) + 1;
    } else if (sei && !x.orari) {
      // blocco di 6 ore: conta solo la parte dentro le ore di lavoro
      const da = Math.max(h, ORA_INIZIO), a = Math.min(h + 6, ORA_FINE);
      if (a <= da) continue;
      const mm = (sei.details.precipitation_amount || 0) * (a - da) / 6;
      x.mm += mm;
      if (mm >= PIOGGIA_BLOCCO * (a - da) / 6) { if (x.dalle == null) x.dalle = da; x.alle = a; }
      if (det.wind_speed != null) x.vento = Math.max(x.vento, det.wind_speed);
      const c = simboloMeteo(sei.summary && sei.summary.symbol_code); x.cieli[c] = (x.cieli[c] || 0) + (a - da);
    }
  }
  const fuori = {};
  for (const [s, x] of Object.entries(g)) {
    if (x.min === Infinity) continue;
    const piove = x.mm >= PIOGGIA_GIORNO && x.dalle != null;
    const cieli = Object.entries(x.cieli).filter(([c]) => c !== 'pioggia' && c !== 'neve').sort((a, b) => b[1] - a[1]);
    const neve = (x.cieli.neve || 0) > 0 && piove;
    fuori[s] = {
      piove, neve, mm: Math.round(x.mm * 10) / 10, dalle: piove ? x.dalle : null, alle: piove ? x.alle : null,
      min: Math.round(x.min), max: Math.round(x.max),
      gelo: x.mattina !== Infinity && x.mattina <= 0, mattina: x.mattina === Infinity ? null : Math.round(x.mattina),
      vento: x.vento >= VENTO_FORTE,
      cielo: neve ? 'neve' : piove ? 'pioggia' : (cieli[0] ? cieli[0][0] : 'sole'),
    };
  }
  return fuori;
}

// Il tempo di un giorno, solo se acceso, con la zona, e tra oggi e 5 giorni dopo
function meteoGiorno(s) {
  if (!meteoAcceso || !zonaScelta || meteoZona !== zonaMeteo.nome) return null;
  if (s < tra(0) || s > tra(METEO_GIORNI)) return null;
  if (Date.now() - meteoQuando > 12 * 60 * 60 * 1000) return null;   // previsioni vecchie di mezza giornata: meglio niente
  return meteo[s] || null;
}
const gradi = n => (n < 0 ? '−' + -n : '' + n) + '°';
const oraCorta = h => String(h);
// Cosa conta di più quel giorno: pioggia, poi gelo e vento (solo se accesi), poi il cielo
function tempoDelGiorno(s) {
  const m = meteoGiorno(s); if (!m) return null;
  if (m.piove) return { tipo: m.neve ? 'neve' : 'pioggia', brutto: true, corto: `${oraCorta(m.dalle)}–${oraCorta(m.alle)}`,
    lungo: `${m.neve ? 'Neve' : 'Pioggia'} dalle ${m.dalle} alle ${m.alle} · ${String(m.mm).replace('.', ',')} mm` };
  if (meteoGelo && m.gelo) return { tipo: 'gelo', brutto: true, corto: gradi(m.mattina), lungo: `Gelo la mattina · ${gradi(m.mattina)}` };
  if (meteoVento && m.vento) return { tipo: 'vento', brutto: true, corto: 'vento', lungo: `Vento forte · ${gradi(m.min)}–${gradi(m.max)}` };
  return { tipo: m.cielo, brutto: false, corto: `${gradi(m.min)}–${gradi(m.max)}`, lungo: `${NOMI_SIMBOLO[m.cielo]} · ${gradi(m.min)}–${gradi(m.max)}` };
}
// Per le notifiche e per la scelta del giorno: c'è pioggia? (0 = no, 1 = sì)
const livelloPioggia = s => { const m = meteoGiorno(s); return m && m.piove ? 1 : 0; };
const testoPioggia = s => { const m = meteoGiorno(s); return m && m.piove ? `${m.neve ? 'Neve' : 'Pioggia'} dalle ${m.dalle} alle ${m.alle}` : ''; };

const ICONE_METEO = {
  sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  poco: '<path d="M8 3v1.5M3.5 8H2M4.5 4.5l1 1M13 5.5l-1 1"/><path d="M5.3 11A3.5 3.5 0 0 1 11.4 7.6"/><path d="M8 20a3.5 3.5 0 0 1-.4-7A5 5 0 0 1 17 12.5a3.5 3.5 0 0 1 .5 7H8z"/>',
  nuvola: '<path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 11a3.5 3.5 0 0 1 .5 7H7z"/>',
  nebbia: '<path d="M4 9h16M3 13h18M5 17h14"/>',
  pioggia: '<path d="M7 15a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 .5 7H7z"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3"/>',
  neve: '<path d="M7 14a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 7a3.5 3.5 0 0 1 .5 7H7z"/><path d="M8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  gelo: '<path d="M12 2v20M4 7l16 10M20 7L4 17M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
  vento: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
};
const iconaMeteo = tipo => `<svg class="ic-meteo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE_METEO[tipo] || ICONE_METEO.sole}</svg>`;

// La riga del tempo nel titolo del giorno (sotto il calendario): tocchi e si apre la striscia.
// stretto = nel titolo c'è anche "2 lavori · 140 €": allora solo il simbolo (azzurro se brutto), se no "Pioggia 13–18".
// La scritta intera si legge sempre aprendo la striscia (sotto). Da stretto niente freccina: il titolo non deve andare a capo.
function bottoneMeteo(s, stretto = false) {
  const t = tempoDelGiorno(s); if (!t) return '';
  const scritta = !stretto && (t.tipo === 'pioggia' || t.tipo === 'neve') ? `${t.tipo === 'neve' ? 'Neve' : 'Pioggia'} ${t.corto}` : !stretto && t.tipo === 'gelo' ? `Gelo ${t.corto}` : !stretto && t.tipo === 'vento' ? 'Vento forte' : t.corto;
  return `<button type="button" class="meteo-bt${t.brutto ? ' brutto' : ''}" id="meteo-bt" aria-expanded="${meteoStrisciaAperta}" aria-label="${sicuro(t.lungo)}. Tocca per i prossimi giorni">${iconaMeteo(t.tipo)}${stretto ? '' : `<span>${sicuro(scritta)}</span>`}${stretto ? '' : '<svg class="meteo-fr" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</button>`;
}
const CORTI_GIORNO = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
function strisciaMeteo(scelto) {
  if (!meteoStrisciaAperta) return '';
  const giorni = [];
  for (let i = 0; i <= METEO_GIORNI; i++) { const s = tra(i), t = tempoDelGiorno(s); if (t) giorni.push([s, t]); }
  if (!giorni.length) return '';
  const tSel = tempoDelGiorno(scelto);
  return `<div class="meteo-striscia">${giorni.map(([s, t], i) => `<button type="button" class="meteo-g${t.brutto ? ' brutto' : ''}${s === scelto ? ' qui' : ''}" data-meteo-s="${s}" aria-label="${sicuro(nomeGiorno(s) + ': ' + t.lungo)}">
      <b>${i === 0 ? 'Oggi' : CORTI_GIORNO[new Date(s + 'T12:00').getDay()]}</b>${iconaMeteo(t.tipo)}<span>${sicuro(t.brutto ? t.corto : gradi(meteoGiorno(s).max))}</span></button>`).join('')}</div>
    <div class="meteo-nota">${tSel ? sicuro(tSel.lungo) + ' · ' : ''}${sicuro(zonaMeteo.nome)}</div>`;
}
function collegaMeteo(box, apriGiorno) {
  const b = box.querySelector('#meteo-bt');
  if (b) b.onclick = () => { meteoStrisciaAperta = !meteoStrisciaAperta; disegnaAgenda(); };
  box.querySelectorAll('[data-meteo-s]').forEach(x => { x.onclick = () => apriGiorno(x.dataset.meteoS); });
}

async function caricaMeteo(forza = false) {
  if (!meteoAcceso) { meteoStato = 'spento'; return; }   // spento: niente richieste a internet
  if (!zonaScelta) { meteoStato = 'manca la zona'; return; }   // mai una città inventata
  if (!forza && meteoStato === 'ok' && meteoZona === zonaMeteo.nome && Date.now() - meteoQuando < METEO_VALIDO_MS) return;
  if (meteoStato === 'in caricamento') return;
  // se non ha risposto, si riprova dopo 5 minuti (non a ogni disegno: sarebbe un giro senza fine)
  if (!forza && meteoStato === 'non disponibile' && meteoZona === zonaMeteo.nome && Date.now() - meteoTentativo < 5 * 60 * 1000) return;
  meteoTentativo = Date.now();
  meteoStato = 'in caricamento';
  const zona = { ...zonaMeteo };
  try {
    // Coordinate con al massimo 4 decimali, come chiede MET Norway. Dal browser l'app si fa riconoscere da sola (Origin).
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${zona.lat.toFixed(4)}&lon=${zona.lon.toFixed(4)}`;
    const risposta = await fetchConTempo(url, {}, 10000);
    if (!risposta.ok) throw new Error(risposta.status);
    const dati = await risposta.json();
    meteo = giorniDaPrevisioni(dati.properties.timeseries);
    meteoZona = zona.nome; meteoQuando = Date.now(); meteoStato = 'ok';
  } catch (e) { if (meteoZona !== zona.nome) meteo = {}; meteoZona = zona.nome; meteoStato = 'non disponibile'; }
  tutto();
  if (!$('vista-impostazioni').hidden) disegnaImpostazioni();
}
