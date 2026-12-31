// 10d-indirizzi-e-date.js — Indirizzi suggeriti mentre scrivi (OpenStreetMap) e date dette a parole (parsaDataOra).

// ---- Autocompletamento indirizzo (Nominatim / OpenStreetMap — gratuito, nessuna chiave) ----
// La zona usata è quella già impostata per il meteo (Impostazioni → Meteo → usa posizione GPS)
let _doveTimer = null, _doveAbort = null;
const _doveCache = new Map();  // cache in memoria per la sessione

async function _nomFetch(q, bounded, signal) {
  const { lat, lon } = zonaMeteo;
  const dl = 0.72, dL = 1.04;   // box ~80 km: copre tutta la provincia e confinanti
  const vb = `${lon-dL},${lat+dl},${lon+dL},${lat-dl}`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=it&limit=5&addressdetails=1&viewbox=${vb}&bounded=${bounded}`;
  const r = await fetch(url, { signal, headers: { 'Accept-Language': 'it,en' } });
  return r.json();
}

// Vie mentre scrivi: Photon (OpenStreetMap, gratis) capisce le parole a metà ("via garib") e mette
// per prime quelle vicine alla tua zona. Restituisce testi pronti: "Via Garibaldi 5, Conegliano".
// Numero civico in fondo: "via Roma 12", "12/a", "12 bis", "12a"
const RE_CIVICO = /^(.*\D)[\s,]+(\d{1,4}\s*(?:[\/\-]?\s*[a-z]{1,3}|bis|ter)?)\s*$/i;

// (15/12) Dove sta un paese (per cercare le vie intorno a lui): {lat, lon} o null
const _paesiCoord = new Map();
async function _photonPaese(paese, signal) {
  if (_paesiCoord.has(paese)) return _paesiCoord.get(paese);
  const r = await fetchConTempo(`https://photon.komoot.io/api/?q=${encodeURIComponent(paese)}&limit=5&osm_tag=place&bbox=6.6,35.4,18.6,47.1`, { signal });
  if (!r.ok) return null;
  const f = (await r.json()).features.find(f => ['city', 'town', 'village', 'hamlet', 'suburb'].includes(f.properties.osm_value) && f.properties.countrycode === 'IT');
  const c = f ? { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] } : null;
  _paesiCoord.set(paese, c);
  return c;
}
async function _photonVie(q, signal) {
  let { lat, lon } = zonaMeteo;
  // (15/12) "Via Roma 5, Conegliano": Photon con via e paese insieme si confonde (dava "Via Conegliano, Roma").
  // Cerco prima il paese, poi la via intorno al paese.
  const paese = paeseScritto(q), paeseVoluto = paese;
  let strada = q, scala = 0.5;
  if (paese) {
    strada = q.slice(0, q.lastIndexOf(',')).trim();
    const c = await _photonPaese(paese, signal);
    if (c) { lat = c.lat; lon = c.lon; scala = 0.1; }
  }
  // Con il civico: cerco la VIA vicina senza numero, poi rimetto il numero scritto.
  // (Molti civici non sono sulle mappe: cercandoli si perderebbe il numero o uscirebbero paesi lontani.)
  const mc = strada.match(RE_CIVICO);
  const civico = mc ? mc[2].replace(/\s+/g, '') : '';
  const cerca = mc ? mc[1].trim() : strada;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(cerca)}&limit=${paese ? 15 : 10}&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&location_bias_scale=${scala}&bbox=6.6,35.4,18.6,47.1`;
  const r = await fetchConTempo(url, { signal });   // (9/12) se Photon non risponde, si passa a Nominatim
  if (!r.ok) throw new Error(r.status);
  const testi = [];
  for (const f of (await r.json()).features) {
    const p = f.properties;
    if (p.countrycode !== 'IT') continue;
    // Solo strade vere (niente fermate dell'autobus, che OpenStreetMap mette tra le "highway")
    const STRADE = ['residential', 'primary', 'secondary', 'tertiary', 'unclassified', 'living_street', 'pedestrian', 'service', 'track', 'trunk', 'road', 'primary_link', 'secondary_link', 'tertiary_link'];
    if (p.osm_key === 'highway' && !STRADE.includes(p.osm_value)) continue;
    // una strada, una piazza (14/12: OpenStreetMap le mette come "place", senza via), oppure un indirizzo con la sua via
    const via = p.osm_key === 'highway' || (p.osm_key === 'place' && p.osm_value === 'square') ? p.name : p.street;
    const paese = p.city || p.town || p.village || p.district || p.county || '';
    if (!via) continue;
    // (15/12) paese scritto: solo le vie di quel paese (anche se è la frazione: Ceneda, Serravalle…)
    if (paeseVoluto && ![p.city, p.town, p.village, p.district, p.locality].some(x => x && normalizza(x).includes(paeseVoluto))) continue;
    const numero = civico || p.housenumber || '';   // il numero scritto vale sempre di più
    const t = [via + (numero ? ' ' + numero : ''), paese].filter(Boolean).join(', ');
    if (!testi.includes(t)) testi.push(t);
  }
  return testi.slice(0, 5);
}

async function _nomCerca(q) {
  if (_doveAbort) _doveAbort.abort();
  _doveAbort = new AbortController();
  const signal = _doveAbort.signal;  // cattura prima che arrivi una nuova chiamata
  const key = normalizza(q) + '|' + zonaMeteo.nome;
  if (_doveCache.has(key)) return _doveCache.get(key);
  let ris = [];
  try { ris = await _photonVie(q, signal); } catch (e) { if (e.name === 'AbortError') throw e; }
  // Riserva: il servizio di prima (vuole il nome quasi intero). Prima qui intorno, poi tutta Italia.
  if (!ris.length) {
    let nom = await _nomFetch(q, 1, signal);
    if (!nom.length) nom = await _nomFetch(q, 0, signal);
    const paese = paeseScritto(q);   // (15/12) paese scritto: anche qui solo quel paese
    if (paese) nom = nom.filter(r => { const a = r.address || {}; return [a.city, a.town, a.village, a.municipality, a.suburb, a.hamlet, a.quarter].some(x => x && normalizza(x).includes(paese)); });
    ris = [...new Set(nom.map(_doveFormatta))];
  }
  if (_doveCache.size > 60) _doveCache.delete(_doveCache.keys().next().value);
  _doveCache.set(key, ris);
  return ris;
}

// Il paese scritto dopo l'ultima virgola ("Piazza Cairoli, Vittorio Veneto" → "vittorio veneto"); '' se non c'è
function paeseScritto(q) {
  const i = q.lastIndexOf(',');
  if (i < 0) return '';
  const p = normalizza(q.slice(i + 1)).replace(/\d+/g, '').trim();
  return p.length >= 3 ? p : '';
}

function _doveFormatta(r) {
  const a = r.address || {};
  const via = a.road || a.pedestrian || a.path || '';
  const num = a.house_number || '';
  const loc = a.city || a.town || a.village || a.municipality || '';
  if (via) return [via + (num ? ' ' + num : ''), loc].filter(Boolean).join(', ');
  return r.display_name.split(',').slice(0, 2).join(',').trim();
}

// (15/12) Gli indirizzi che hai già usato (clienti e lavori) vengono per primi: anche quelli che la mappa non conosce
// ("Piazza Fratelli Cairoli, Vittorio Veneto"). Ogni parola scritta deve essere l'inizio di una parola dell'indirizzo.
function indirizziUsati(q) {
  const parole = normalizza(q).split(/[\s,]+/).filter(Boolean);
  if (!parole.length) return [];
  const visti = new Map();
  const tutti = [...Object.values(extra).map(e => e && e.dove), ...lavori.map(l => l.dove)];
  for (const d of tutti) {
    const t = String(d || '').trim();
    if (t.length < 5 || /^via$/i.test(t)) continue;
    const n = normalizza(t);
    if (n === normalizza(q)) continue;   // è già quello scritto
    const sue = n.split(/[\s,]+/);
    if (!visti.has(n) && parole.every(p => sue.some(s => s.startsWith(p)))) visti.set(n, t);   // vale come è scritto nel cliente
  }
  return [...visti.values()].slice(0, 3);
}

function _doveAvviaAutocomplete() {
  const input = $('f-dove');
  const wrap = $('campo-dove');
  const nascondi = () => wrap.querySelector('.dove-suggerimenti')?.remove();
  // La lista sotto la casella: prima i tuoi indirizzi (segnati "già usato"), poi quelli della mappa, poi l'eventuale nota
  const mostra = (tuoi, mappa, nota) => {
    nascondi();
    if (!tuoi.length && !mappa.length && !nota) return;
    const sg = document.createElement('div');
    sg.className = 'dove-suggerimenti';
    const giaTuoi = new Set(tuoi.map(normalizza));
    [...tuoi.map(t => [t, true]), ...mappa.filter(t => !giaTuoi.has(normalizza(t))).map(t => [t, false])].slice(0, 6).forEach(([t, tuo]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dove-suggerimento' + (tuo ? ' tuo' : '');
      btn.innerHTML = sicuro(t) + (tuo ? '<small>già usato</small>' : '');   // già pronto, con il paese: così anche Maps la trova giusta
      btn.onmousedown = e => e.preventDefault();
      btn.onclick = () => { input.value = t; nascondi(); };
      sg.appendChild(btn);
    });
    if (nota && !tuoi.length) sg.insertAdjacentHTML('beforeend', '<div class="dove-nota">Non è sulla mappa: va bene come l’hai scritto</div>');
    wrap.appendChild(sg);
  };

  input.addEventListener('input', () => {
    clearTimeout(_doveTimer);
    const q = input.value.trim();
    if (q.length < 3) { nascondi(); return; }
    const tuoi = indirizziUsati(q);
    mostra(tuoi, [], false);   // i tuoi si vedono subito, senza aspettare internet
    _doveTimer = setTimeout(async () => {
      try {
        const ris = await _nomCerca(q);
        // (15/12) Se hai scritto il paese ("…, Vittorio Veneto") restano solo le vie di quel paese (il filtro sta in
        // _photonVie e _nomCerca). Se la mappa non ce l'ha (OpenStreetMap non conosce tutte le piazze) lo dice,
        // e l'indirizzo resta come l'hai scritto. Prima uscivano vie con lo stesso nome a Asti o Gaggiano.
        if (input.value.trim() !== q) return;   // nel frattempo hai scritto altro
        if (document.activeElement !== input) return;   // (18/12, collaudo) sei già passato a un'altra casella: la lista arrivata in ritardo non deve coprirla
        mostra(tuoi, ris, !ris.length && !!paeseScritto(q));
      } catch { /* abort o rete assente: restano i tuoi */ }
    }, 300);
  });

  input.addEventListener('blur', () => setTimeout(nascondi, 150));
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) nascondi(); });
}

// (1/1, controllo generale) "mattina"/"notte" o "sera"/"pomeriggio" detti nella frase, come parole intere (non dentro "Serafini")
const momentoDetto = t => /(^|[^a-zà-ù])((sta|do)?mattin[ao]|stamani|(sta)?notte)(?![a-zà-ù])/.test(t) ? 'mattina'
  : /(^|[^a-zà-ù])((sta)?sera|pomeriggio)(?![a-zà-ù])/.test(t) ? 'sera' : '';
const RE_OGGI = /(^|[^a-zà-ù])(oggi|stasera|stamattina|stamani|stanotte)(?![a-zà-ù])/;
// Converte data/ora in linguaggio naturale italiano in {data: 'AAAA-MM-GG', ora: 'HH:MM'}
// "lunedì 21", "giovedì il 3" (ma non "lunedì 9:30", che è un'ora)
const RE_GIORNO_NUMERO = /(?:domenica|lunedì|martedì|mercoledì|giovedì|venerdì|sabato)\s+(?:il\s+)?(\d{1,2})(?!\s*[:.]\d)(?!\d)/;
function parsaDataOra(testo) {
  if (!testo) return { data: null, ora: null };
  // (13/12) "lunedi" scritto senza accento vale come "lunedì"
  const basso = testo.toLowerCase().replace(/(^|[^a-zà-ù])(lune|marte|mercole|giove|vener)di(?![a-zà-ù])/g, '$1$2dì');
  const adesso = new Date();
  let data = null, ora = null, passata = null;
  const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const RE_MESI = MESI.join('|');
  // Ora ("alle 9", "alle 14:30") — ma non "al 25 novembre", che è una data
  // (1/1, controllo generale) L'ora la legge oraLavoro, come nel foglio del lavoro: "alle 8 e mezza" e "alle 8.30" = 08:30,
  // "alle 8 di sera" = 20:00, "alle 3" = 15:00 (da 1 a 6 senza "mattina" o "notte" è pomeriggio). Prima uscivano 08:00, 08:00, 03:00.
  const mOra = basso.match(new RegExp(`(alle?)\\s+(\\d{1,2})(?:(?::|[.,](?=[0-5]\\d(?!\\d)))(\\d{2})|\\s+e\\s+(mezza|mezzo|un quarto|tre quarti))?(?![\\d/])(?!\\s*°?\\s*(?:${RE_MESI}))`));
  if (mOra && +mOra[2] <= 23 && (mOra[1] === 'alle' || !/[.,]/.test(mOra[0]))) {
    ora = oraLavoro(mOra[0].replace(/^alle?\s+/, '') + ' ' + momentoDetto(basso)) || null;
  }   // (7/12) "mattina"/"pomeriggio" da soli non danno un'ora
  // Formato HH:MM diretto
  if (!ora) { const mHM = basso.match(/\b(\d{1,2}):(\d{2})\b/); if (mHM) ora = mHM[1].padStart(2,'0') + ':' + mHM[2]; }
  // Data
  const oggiMezzanotte = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate());
  const GIORNI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, quindici: 15 };
  // Date assolute: "25 novembre", "1° dicembre", "primo dicembre"
  // anche "22 di novembre"
  // (1/1) con l'anno, se detto: "15 gennaio 2028", "15/01/2028" (prima l'anno veniva ignorato)
  let mData = basso.match(new RegExp(`\\b(\\d{1,2}|primo)\\s*°?\\s+(?:di\\s+)?(${RE_MESI})\\b(?:\\s+(?:del\\s+)?(\\d{4})(?!\\d))?`));
  // "22/11", "il 22-11" (solo se il testo è proprio una data, non una frase intera)
  const mNum = basso.trim().match(/^(?:il\s+|per il\s+)?(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{4}|\d{2}))?$/);
  if (!mData && mNum && +mNum[2] >= 1 && +mNum[2] <= 12) mData = [null, mNum[1], MESI[+mNum[2] - 1], mNum[3] && mNum[3].length === 2 ? '20' + mNum[3] : mNum[3]];
  const annoDetto = mData && +mData[3] >= 2000 && +mData[3] <= 2100 ? +mData[3] : 0;
  // "il 22", "il giorno 22" → il prossimo 22 (questo mese, o il mese dopo se è già passato)
  // "22 di questo mese" → questo mese; "5 del mese prossimo" / "5 del prossimo mese" → il mese dopo
  // (1/1) anche "l'8" e "l'11", che si dicono così
  const mGiorno = basso.trim().match(/^(?:per\s+)?(?:il\s+|l['’]\s*)?(?:giorno\s+)?(\d{1,2})(?:\s+(?:di|del)?\s*(questo mese|mese corrente|mese prossimo|prossimo mese))?$/);
  if (!mData && mGiorno && +mGiorno[1] >= 1 && +mGiorno[1] <= 31) {
    const g = +mGiorno[1], quale = mGiorno[2] || '';
    const d = new Date(adesso.getFullYear(), adesso.getMonth() + (quale.includes('prossimo') ? 1 : 0), g);
    if (!quale && d < oggiMezzanotte) d.setMonth(d.getMonth() + 1);
    if (d.getDate() === g) mData = [null, String(g), MESI[d.getMonth()], d.getFullYear()];
  }
  // "tra 3 giorni", "fra una settimana", "tra due settimane"
  const mTra = basso.match(/\b(?:tra|fra)\s+(\d{1,2}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici)\s+(giorn[oi]|settiman[ae])\b/);
  const prossimaSett = /\b(?:prossima settimana|settimana prossima)\b/.test(basso);
  if (mData) {
    const giorno = mData[1] === 'primo' ? 1 : parseInt(mData[1], 10);
    const mese = MESI.indexOf(mData[2]);
    const d = new Date(annoDetto || (mData.length > 3 && typeof mData[3] === 'number' ? mData[3] : 0) || adesso.getFullYear(), mese, giorno);
    if (d.getMonth() === mese) {                                   // scarta date impossibili (31 aprile)
      if (d < oggiMezzanotte && !annoDetto) {
        // Già passata quest'anno. Se è passata da poco (meno di 4 mesi: "20 ottobre" detto il 21 novembre)
        // è quasi certamente un errore: lo segnalo con "passata". Altrimenti vale l'anno prossimo ("3 gennaio").
        if (oggiMezzanotte - d <= 120 * 86400000) passata = iso(d);
        d.setFullYear(d.getFullYear() + 1);
      }
      data = iso(d);
    }
  } else if (mTra) {
    const n = NUMERI[mTra[1]] || parseInt(mTra[1], 10);
    const d = new Date(oggiMezzanotte);
    d.setDate(d.getDate() + (mTra[2].startsWith('settiman') ? n * 7 : n));
    data = iso(d);
  } else if (prossimaSett) {
    // "lunedì della prossima settimana" → quel giorno nella settimana dopo; da sola → tra 7 giorni
    const i = GIORNI.findIndex(g => basso.includes(g));
    const d = new Date(oggiMezzanotte);
    if (i >= 0) {
      const lunediProssimo = (8 - d.getDay()) % 7 || 7;              // giorni che mancano a lunedì prossimo
      d.setDate(d.getDate() + lunediProssimo + ((i + 6) % 7));       // lunedì = 0 … domenica = 6
    } else {
      d.setDate(d.getDate() + 7);
    }
    data = iso(d);
  } else if (RE_OGGI.test(basso)) {   // (1/1) anche "stasera", "stamattina", "stanotte"; e "oggi" solo come parola (non dentro "Poggi")
    data = iso(adesso);
  } else if (RE_DOPODOMANI.test(basso)) {   // (1/1) anche "dopo domani" staccato e "domani l'altro" (prima valevano domani)
    const d = new Date(adesso); d.setDate(d.getDate() + 2); data = iso(d);
  } else if (basso.includes('domani')) {
    const d = new Date(adesso); d.setDate(d.getDate() + 1); data = iso(d);
  } else if (RE_GIORNO_NUMERO.test(basso)) {
    // (13/12) "lunedì 21": vale il numero (il prossimo 21), non il primo lunedì. Prima "ricordami lunedì 21" finiva lunedì 14.
    const n = +basso.match(RE_GIORNO_NUMERO)[1];
    for (let k = 0; k <= 62 && n >= 1 && n <= 31; k++) { const d = new Date(oggiMezzanotte); d.setDate(d.getDate() + k); if (d.getDate() === n) { data = iso(d); break; } }
  } else {
    for (let i = 0; i < GIORNI.length; i++) {
      if (basso.includes(GIORNI[i])) {
        const d = new Date(adesso);
        const diff = (i - d.getDay() + 7) % 7 || 7;
        d.setDate(d.getDate() + diff);
        data = iso(d);
        break;
      }
    }
  }
  return { data, ora, passata };
}
