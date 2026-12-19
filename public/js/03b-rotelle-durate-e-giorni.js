// 03b-rotelle-durate-e-giorni.js — Le rotelle delle cifre (prezzi, importi, spese), le durate, i giorni consigliati, i lavori di più giorni e "sposta" (apriCalSposta).

// ---- Rotella prezzo ----
const PREZZO_COARSE = [null, 20, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 1000, 1200, 1500, 2000, 3000, 5000];
const PREZZO_W = 80;

const SVG_INDIETRO_P = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">${ICONE['indietro']}</svg>`;
// ---- Rotella delle cifre (prezzi, importi, spese, pagamenti): la stessa ovunque ----
// Si gira a destra e sinistra. Tenendo premuto su una cifra si scende di livello:
// passi da 5 € (25 € sopra i 1000), poi da 1 €, poi da 0,10 €. "Tutti" riporta ai valori normali.
// L'icona della tastiera accanto alla scritta apre la casella per scrivere la cifra a mano.
const PASSI_ROTELLA = [null, c => c >= 1000 ? 25 : 5, () => 1, () => 0.1];
const SVG_TASTIERA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">${ICONE['tastiera']}</svg>`;
function valoriPrezzoFine(centro, livello) {
  const passo = PASSI_ROTELLA[livello](centro);
  const vals = new Set();
  for (let i = -15; i <= 15; i++) {
    const v = Math.round((centro + i * passo) * 10) / 10;
    if (v >= passo) vals.add(v);
  }
  return ['torna', ...[...vals].sort((a, b) => a - b)];
}
const cifraRotella = v => Number.isInteger(v) ? String(v) : Number(v).toFixed(2).replace('.', ',');   // (19/12) 12,50 e non 12,5
// Il livello in cui una cifra c'è esattamente (100 → normale, 135 → passi da 5, 137 → da 1, 12,4 → da 0,10)
const livelloPer = v => PREZZO_COARSE.includes(v) ? 0 : v % 5 === 0 ? (v >= 1000 && v % 25 ? 2 : 1) : Number.isInteger(v) ? 2 : 3;
// Il pezzo di pagina di una rotella. idValore = id della casella nascosta con la cifra (la leggono le altre funzioni).
// ======== DURATE E RUOTE DI SCELTA ========
function htmlRotella({ idValore, etichetta, valore = null, senza = false, riempi = false, grande = false, sugg = '' }) {
  return `<div class="rot${grande ? ' rot-grande' : ''}"${senza ? ' data-senza="1" data-vuoto="senza"' : ''}${riempi ? ' data-riempi="1"' : ''}${sugg ? ` data-sugg="${sugg}"` : ''}>
    <div class="rot-testa"><span>${etichetta} <small>· tieni premuto per il dettaglio</small></span><button type="button" class="rot-tastiera" aria-label="Scrivi la cifra con la tastiera">${SVG_TASTIERA}</button></div>
    <div class="drum-contenitore drum-prezzo-contenitore"><div class="drum-scorribile" aria-label="${sicuro(etichetta)}"></div></div>
    <div class="prezzo-edit-panel" hidden><input type="text" class="rot-scrivi" inputmode="decimal" autocomplete="off" placeholder="Scrivi la cifra"><span>€</span></div>
    <input type="hidden" class="rot-valore"${idValore ? ` id="${idValore}"` : ''} value="${valore == null ? '' : valore}">
  </div>`;
}
// Accende una cifra (una volta sola per elemento). dopo(v) = cosa fare quando la cifra cambia.
// Di partenza c'è la casella: toccandola si apre la tastiera (mai da sola). Sotto, le cifre pronte da toccare.
// L'icona accanto alla scritta passa alla rotella (e la rotella ripassa alla casella).
// (22/11) Il titolare non vuole più la rotella: si usa SOLO la tastiera. Il codice della rotella resta qui,
// spento: per riaccenderla mettere ROTELLA_ATTIVA = true e togliere la regola CSS "Rotella spenta" (torna l'icona per passare alla rotella).
const ROTELLA_ATTIVA = false;
const SVG_ROTELLA = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="3"/><path d="M8 7v10M16 7v10M5 12h.01M12 12h.01M19 12h.01"/></svg>`;
function creaRotella(el, { dopo } = {}) {
  if (el._rot) return el._rot;
  const drum = el.querySelector('.drum-scorribile'), campo = el.querySelector('.rot-valore');
  const drumBox = drum.closest('.drum-contenitore');
  const pannello = el.querySelector('.prezzo-edit-panel'), scrivi = el.querySelector('.rot-scrivi');
  const tasto = el.querySelector('.rot-tastiera'), aiuto = el.querySelector('.rot-testa small');
  const senza = !!el.dataset.senza, riempi = !!el.dataset.riempi;
  const sugg = document.createElement('div'); sugg.className = 'rot-sugg'; pannello.after(sugg);
  scrivi.placeholder = senza ? 'Senza prezzo' : 'Es. 80';
  const r = { livello: 0, centro: null, el, modo: 'tastiera', suggerimenti: el.dataset.sugg ? () => (CIFRE_PRONTE[el.dataset.sugg] || (() => []))(el) : null };
  pannello.addEventListener('click', e => { if (e.target !== scrivi) scrivi.focus(); }); // tutta la casella apre la tastiera
  const base = () => senza ? PREZZO_COARSE : PREZZO_COARSE.filter(v => v != null);
  const valoriOra = () => r.livello ? valoriPrezzoFine(r.centro, r.livello) : base();
  const leggi = () => { const t = campo.value.trim().replace(',', '.'); return t === '' || Number.isNaN(Number(t)) ? null : Number(t); };
  // avvisa = true: la cifra è decisa (rotella ferma, fine scrittura, cifra pronta) → le altre parti della pagina si aggiornano
  // auto = cifra messa dall'app (non scelta dall'utente): chi la usa può cambiarla (es. il debito del cliente scelto)
  const metti = (v, avvisa = true, auto = false) => {
    const s = v == null ? '' : String(v);
    if (campo.value === s) return;
    campo.value = s;
    campo.dataset.auto = auto ? '1' : '';
    if (dopo) dopo(v);
    if (avvisa) campo.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const indice = valori => {
    const v = leggi();
    if (r.livello) { const fi = valori.indexOf(v); return fi >= 0 ? fi : Math.floor(valori.length / 2); }
    const def = valori.indexOf(100);
    if (v == null) return el.dataset.vuoto === 'senza' ? valori.indexOf(null) : def; // lavoro già senza prezzo: resta "senza"
    const i = valori.indexOf(v);
    return i >= 0 ? i : def;
  };
  const mostraModo = () => {
    if (!ROTELLA_ATTIVA) r.modo = 'tastiera';
    tasto.hidden = !ROTELLA_ATTIVA;
    const rot = r.modo === 'rotella';
    drumBox.hidden = !rot; pannello.hidden = rot;
    if (aiuto) aiuto.hidden = !rot; // "tieni premuto per il dettaglio" serve solo con la rotella
    tasto.innerHTML = rot ? SVG_TASTIERA : SVG_ROTELLA;
    tasto.setAttribute('aria-label', rot ? 'Scrivi la cifra con la tastiera' : 'Scegli la cifra con la rotella');
  };
  // Cifre pronte: [{ v, testo }] (es. quanto deve, metà, l'ultimo prezzo). Un tocco e la cifra è scelta.
  const disegnaSugg = () => {
    let lista = [];
    try { lista = (r.suggerimenti ? r.suggerimenti() : []) || []; } catch (e) {}
    const visti = new Set();
    lista = lista.filter(s => s && s.v > 0 && !visti.has(s.v) && visti.add(s.v)).slice(0, 3);
    const ora = leggi();
    sugg.innerHTML = lista.map(s => `<button type="button" class="chip${s.v === ora ? ' attivo' : ''}" data-v="${s.v}">${euro(s.v)}${s.testo ? ` <small>${sicuro(s.testo)}</small>` : ''}</button>`).join('');
    sugg.hidden = !lista.length;
    sugg.querySelectorAll('.chip').forEach(b => {
      b.onmousedown = e => e.preventDefault();
      b.onclick = () => { const v = Number(b.dataset.v); r.livello = 0; metti(v); r.disegna(); };
    });
  };
  r.reset = () => { r.livello = 0; r.centro = null; r.modo = 'tastiera'; };
  r.vaiA = v => { r.livello = livelloPer(v); r.centro = r.livello ? v : null; metti(v); r.disegna(); };
  r.disegna = () => {
    mostraModo();
    const v0 = leggi();
    if (document.activeElement !== scrivi) scrivi.value = v0 == null ? '' : cifraRotella(v0);
    disegnaSugg();
    if (r.modo !== 'rotella') return;
    // Una cifra che tra quelle normali non c'è (es. 137 €): la rotella si apre già al livello giusto
    if (!r.livello && v0 != null && v0 > 0 && !PREZZO_COARSE.includes(v0)) { r.livello = livelloPer(v0); r.centro = v0; }
    const valori = valoriOra();
    drum.innerHTML = valori.map(v => {
      if (v === 'torna') return `<div class="drum-voce drum-spec" data-v="torna">${SVG_INDIETRO_P}<small>Tutti</small></div>`;
      if (v === null) return `<div class="drum-voce" data-v="null"><b>—</b><small>senza</small></div>`;
      return `<div class="drum-voce" data-v="${v}"><b>${cifraRotella(v)}</b><small>€</small></div>`;
    }).join('');
    const idx = indice(valori);
    // Con la rotella, quello che si vede al centro è anche la cifra scelta (dove una cifra serve per forza)
    if (riempi && v0 == null && typeof valori[idx] === 'number') metti(valori[idx], false, true);
    const imposta = () => { drum.scrollLeft = idx * PREZZO_W; };
    imposta(); requestAnimationFrame(imposta);
  };
  const aggiornaSuFermo = () => {
    if (r.modo !== 'rotella') return;
    const cell = drum.querySelectorAll('.drum-voce')[Math.round(drum.scrollLeft / PREZZO_W)];
    if (!cell) return;
    const v = cell.dataset.v;
    if (v === 'torna') { r.livello = 0; r.centro = null; r.disegna(); return; }
    metti(v === 'null' ? null : Number(v));
    disegnaSugg();
  };
  drum.addEventListener('scrollend', aggiornaSuFermo);
  let st, lp = null;
  const ferma = () => { clearTimeout(lp); lp = null; };
  drum.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(aggiornaSuFermo, 160); ferma(); }, { passive: true });
  // Tieni premuto su una cifra della rotella → passi più fini (5 €, 1 €, 0,10 €)
  drum.addEventListener('pointerdown', e => {
    const cell = e.target.closest('.drum-voce');
    if (!cell || ['torna', 'null'].includes(cell.dataset.v) || r.livello >= 3) return;
    lp = setTimeout(() => {
      lp = null;
      const v = Number(cell.dataset.v);
      vibra();
      r.livello++; r.centro = v;
      metti(v, false); // senza avvisare: una pagina che si ridisegna perderebbe il livello appena scelto
      r.disegna();
    }, 900);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) drum.addEventListener(ev, ferma);
  // Icona: casella ⇄ rotella
  tasto.onclick = () => {
    r.modo = r.modo === 'rotella' ? 'tastiera' : 'rotella';
    if (r.modo === 'rotella') { r.livello = 0; r.centro = null; }
    r.disegna();
    if (r.modo === 'tastiera') setTimeout(() => { scrivi.focus(); scrivi.select(); }, 60); // chi torna alla casella vuole scrivere
  };
  scrivi.oninput = () => {
    // (12/12) si legge come nel resto dell'app (1.200 = milleduecento). Prima "1.200" non era una cifra e il lavoro
    // si salvava senza prezzo, zitto. Una cifra che non va resta scritta com'è: chi salva la trova e lo dice.
    const v = leggiPrezzo(scrivi.value);
    if (v == null) metti(null, false);
    else if (!Number.isNaN(v)) metti(Math.round(v * 100) / 100, false);
    else metti(scrivi.value.trim(), false);
    sugg.querySelectorAll('.chip').forEach(b => b.classList.toggle('attivo', Number(b.dataset.v) === v));
  };
  scrivi.onchange = () => campo.dispatchEvent(new Event('change', { bubbles: true }));
  scrivi.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); scrivi.blur(); } };
  r.scorri = () => { r.livello = 0; r.disegna(); };
  r.aggiornaSugg = disegnaSugg;
  el._rot = r;
  return r;
}
// Cifre pronte da toccare, per ogni posto (data-sugg sulla cifra). Ognuna dà [{ v, testo }].
const _metaDebito = nome => { let d = 0; try { d = conto(nome).dovuto || 0; } catch (e) {} return d > 0 ? [{ v: d, testo: 'tutto' }, { v: arrotonda(d / 2), testo: 'metà' }] : []; };
// (4/12) Il lavoro detto a voce scritto come nei "Lavori più comuni": "taglio erba, potatura" → "Taglio erba, Potatura"
function cosaComeLavoriComuni(cosa) {
  return String(cosa || '').split(',').map(p => p.trim()).filter(Boolean)
    .map(p => LAVORI_COMUNI.find(c => normalizza(c) === normalizza(p)) || maiuscola(p)).join(', ');
}
function prezziPronti(nome, cosa, escludi) {
  // (4/12) senza i debiti di prima dell'app: "150 €" di Rossi non è un prezzo da proporre per un taglio erba
  const validi = lavori.filter(l => !l.memo && !l.iniziale && l !== escludi && l.prezzo > 0);
  const out = [];
  const delCliente = nome ? validi.filter(l => normalizza(l.nome) === normalizza(nome)).sort((a, b) => b.data.localeCompare(a.data))[0] : null;
  if (delCliente) out.push({ v: delCliente.prezzo, testo: 'ultima volta' });
  // Il prezzo più usato per quel lavoro (es. Taglio erba → 80 €)
  const piuUsato = lista => { const n = {}; lista.forEach(l => { n[l.prezzo] = (n[l.prezzo] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([p]) => Number(p)); };
  if (cosa) piuUsato(validi.filter(l => normalizza(l.cosa || '') === normalizza(cosa))).slice(0, 1).forEach(v => out.push({ v, testo: 'solito' }));
  if (out.length < 2) piuUsato(validi).slice(0, 3 - out.length).forEach(v => out.push({ v, testo: '' }));
  return out;
}
function spesePronte(tipo, diCliente) {
  if (!tipo) return [];
  const t = normalizza(tipo);
  const cifre = diCliente
    ? lavori.flatMap(l => (l.costi?.voci || []).filter(v => normalizza(v.tipo || '') === t && v.importo > 0).map(v => ({ v: v.importo, d: l.data })))
    : spese.filter(s => normalizza(s.tipo) === t || normalizza(s.nota || '') === t).map(s => ({ v: s.importo, d: s.data }));
  return cifre.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 3).map((c, i) => ({ v: c.v, testo: i ? '' : 'ultima volta' }));
}
const CIFRE_PRONTE = {
  np: () => _metaDebito($('np-cliente').value.trim()),
  scheda: () => _metaDebito(schedaNome),
  'card-paga': el => _metaDebito(el.closest('.inbox-edit-panel')?.querySelector('.inbox-cerca-cliente input')?.value.trim() || ''),
  'card-costo': el => spesePronte(el.closest('.inbox-edit-panel')?.querySelector('input[type=text]')?.value.trim(), true),
  foglio: () => prezziPronti(clienteScelto ? clienteScelto.nome : $('f-nome').value.trim(), $('f-cosa').value.trim()),
  'lavoro-aperto': () => lavoroAperto ? prezziPronti(lavoroAperto.nome, lavoroAperto.cosa, lavoroAperto) : [],
  'lavoro-fatto': () => { const l = fattoInAttesa && lavoroDaId(fattoInAttesa.dataset.id); return l ? prezziPronti(l.nome, l.cosa, l) : []; },
  conti: () => spesaBozza ? spesePronte(spesaBozza.tipo, false) : [],
};
// Accende e disegna tutte le rotelle dentro un pezzo di pagina (dopo che è visibile)
function montaRotelle(radice, opzioni) {
  radice.querySelectorAll('.rot').forEach(el => { creaRotella(el, opzioni).disegna(); });
}
const rotellaLavoro = { get r() { return creaRotella($('rot-lavoro')); }, reset() { this.r.reset(); } };
function disegnaPrezzoDrum() { rotellaLavoro.r.disegna(); }
function scorriPrezzoDrum() { rotellaLavoro.r.scorri(); }
// Picker durata: casella + pill unità (cicla ore→giorni→mesi→ore) + numeri suggeriti
// (7/12) In ore anche 10, 12, 16, 24 (tutti su una riga, larga quanto la casella); per giorni e mesi bastano i primi 5
const DURATA_OPZ_SUGGERITI = [1, 2, 4, 6, 8, 10, 12, 16, 24];
const UNITA_CICLO = ['ore', 'giorni', 'mesi'];
const ORE_MESE = () => oreGiornata * giorniMese();
const durataAOre = (n, u) => u === 'ore' ? n : u === 'giorni' ? n * oreGiornata : n * ORE_MESE();
const oreDurata = (v) => {
  if (!v || v <= 0) return { n: 2, u: 'ore' };
  const om = ORE_MESE();
  if (v >= om && v % om === 0) return { n: v / om, u: 'mesi' };
  if (v >= oreGiornata && v % oreGiornata === 0) return { n: v / oreGiornata, u: 'giorni' };
  return { n: v, u: 'ore' };
};
function htmlDurataPicker(prefix, valOre) {
  const { n, u } = oreDurata(valOre || 2);
  return `<div class="durata-picker" id="${prefix}-picker">
    <div class="durata-riga-top">
      <input type="number" id="${prefix}-input" inputmode="decimal" min="0.5" step="0.5" value="${n}">
      <button type="button" class="durata-pill-unita" id="${prefix}-pill">${u}</button>
    </div>
    <div class="durata-suggeriti" id="${prefix}-suggeriti"></div>
  </div>`;
}
function montaDurataPicker(prefix, onChange) {
  const input = $(prefix + '-input');
  const pill = $(prefix + '-pill');
  const suggeriti = $(prefix + '-suggeriti');
  if (!input || !pill || !suggeriti) return;
  let unita = pill.textContent.trim() || 'ore';
  const ridisegnaSuggeriti = () => {
    suggeriti.innerHTML = (unita === 'ore' ? DURATA_OPZ_SUGGERITI : DURATA_OPZ_SUGGERITI.slice(0, 5))
      .map(v => `<button type="button" class="chip" data-v="${v}">${v}</button>`)
      .join('');
    suggeriti.querySelectorAll('.chip').forEach(b => {
      b.onclick = () => {
        input.value = String(b.dataset.v).replace(',', '.');
        onChange(durataAOre(parseFloat(b.dataset.v), unita));
      };
    });
  };
  ridisegnaSuggeriti();
  input.oninput = () => { const n = parseFloat(input.value); if (n > 0) onChange(durataAOre(n, unita)); };
  pill.onclick = () => {
    unita = UNITA_CICLO[(UNITA_CICLO.indexOf(unita) + 1) % UNITA_CICLO.length];
    pill.textContent = unita;
    ridisegnaSuggeriti();
    const n = parseFloat(input.value);
    if (n > 0) onChange(durataAOre(n, unita));
  };
}
function disegnaDurata() {
  const picker = $('f-durata-picker');
  if (!picker) return;   // (16/12) la scelta della durata non c'è più nel Nuovo lavoro: la durata resta solo per il calendario
  if (!picker?.dataset.init) {
    if (picker) picker.dataset.init = '1';
    montaDurataPicker('f-durata', (oreVal) => {
      durata = oreVal;
      dateScelte = []; allineaDate(); if (!quandoFisso) quando = giorniMigliori()[0] || quando; disegnaQuando();
    });
  } else {
    // Sincronizza input + pill con il valore corrente (es. da voce AI)
    const { n, u } = oreDurata(durata);
    const inp = $('f-durata-input'); if (inp && parseFloat(inp.value) !== n) inp.value = n;
    const p = $('f-durata-pill'); if (p && p.textContent.trim() !== u) p.textContent = u;
  }
}

// I giorni occupati da un lavoro, con le ore di ciascuno. Un lavoro lungo continua
// nei giorni di lavoro successivi (es. 2 giorni dal venerdì = venerdì e sabato).
const lavorativo = d => giorniLavoro[(d.getDay() + 6) % 7];
// ======== QUANDO FARE IL LAVORO (suggerimenti sui giorni) ========
function giorniDel(l) {
  const out = [], d = daIso(l.data);
  let resta = l.durata || 2;
  // Date scelte una per una: una giornata piena ciascuna, l'ultima con le ore che restano
  if (l.date && l.date.length > 1) return l.date.map((g, i) => { const o = i < l.date.length - 1 ? Math.min(resta, oreGiornata) : resta; resta -= o; return [g, Math.max(o, 0)]; });
  while (resta > 0 && out.length < 500) {
    if (!out.length || lavorativo(d)) { const o = Math.min(resta, oreGiornata); out.push([iso(d), o]); resta -= o; }
    d.setDate(d.getDate() + 1);
  }
  return out;
}
// Per ogni giorno: i lavori che lo occupano (anche quelli iniziati prima) e le ore già prese
function mappaGiorni() {
  const m = {};
  for (const l of lavori) {
    if (l.iniziale) continue;   // debito di prima dell'app: non è un lavoro in calendario
    const g = giorniDel(l);
    g.forEach(([s, o], i) => { (m[s] || (m[s] = { lavori: [], ore: 0 })).lavori.push({ l, parte: i + 1, di: g.length }); if (!l.fatto && !l.memo) m[s].ore += o; });
  }
  // (18/12, collaudo) In ogni giorno i lavori in ordine di ora (quelli senza ora dopo): prima Rotella e Per settimane
  // li mettevano nell'ordine in cui erano stati scritti
  const ora = v => oraVera(v.l.ora) ? v.l.ora : '99:99';
  for (const s in m) m[s].lavori.sort((x, y) => ora(x).localeCompare(ora(y)));
  return m;
}
// Da oggi in avanti, solo giorni di lavoro: i 4 più liberi dove il lavoro ci sta (tutti i suoi giorni)
function giorniMigliori() {
  const m = mappaGiorni(), libere = s => oreGiornata - ((m[s] && m[s].ore) || 0);
  const scelti = [];
  for (let i = 0; i < 90; i++) {
    const s = tra(i);
    if (!lavorativo(daIso(s))) continue;
    const giorni = giorniDel({ data: s, durata });
    if (giorni.every(([g, o]) => libere(g) >= o)) scelti.push({ s, o: oreGiornata - libere(s), i });
  }
  return scelti.sort((a, b) => a.o - b.o || a.i - b.i).slice(0, 4).map(x => x.s).sort();
}
// Come è messo un giorno: quanto spazio resta
function pienezza(s, m = mappaGiorni()) {
  const x = m[s];
  if (!x || !x.lavori.some(v => !v.l.fatto)) return 'libero';
  const libero = 1 - x.ore / oreGiornata;
  return libero <= 0.001 ? 'pieno' : libero >= 0.75 ? 'quasi libero' : libero >= 0.5 ? 'mezzo libero' : 'poco spazio';
}
let meseFoglio = new Date(OGGI.getFullYear(), OGGI.getMonth(), 1);

// ---- Lavoro di più giorni: si scelgono le date, anche non di seguito ----
// (16/12, scelta del titolare) Niente più scelta della durata: i giorni li decide il tasto "Più giorni" (almeno 2, poi quanti ne sceglie);
// a voce ("ci vogliono tre giorni") la durata detta vale ancora
let piuGiorniFoglio = false;
const quantiGiorni = () => Math.max(Math.ceil(durata / oreGiornata), piuGiorniFoglio ? Math.max(2, dateScelte.length) : 1);
function disegnaPiuGiorni() {
  const b = $('f-piu-giorni'); if (!b) return;
  const si = quantiGiorni() > 1;
  b.classList.toggle('attivo', si); b.setAttribute('aria-pressed', si);
  b.textContent = si ? 'Un giorno solo' : 'Più giorni';   // (17/12 sera) con più giorni scelti, il tasto in alto riporta a un giorno solo
  b.onclick = () => {
    if (quantiGiorni() > 1) { piuGiorniFoglio = false; durata = Math.min(durataSolita, oreGiornata); dateScelte = []; rangeStart = null; }
    else {
      // (16/12, scelta del titolare) niente giorni proposti: si apre subito il calendario e lui tocca da–a
      piuGiorniFoglio = true; durata = 2 * oreGiornata; dateScelte = []; rangeStart = null; quandoFisso = false;
      disegnaQuando(); apriCalFoglio(); return;
    }
    disegnaQuando();
  };
}
const dateOrdinate = () => [...dateScelte].sort();
// Propone i giorni di lavoro di seguito dal giorno scelto (o dal migliore), se non ne ha già scelti
function allineaDate() {
  const n = quantiGiorni();
  if (n < 2) { dateScelte = []; return; }
  // Sempre rifill completo: l'utente ha cambiato durata, si ricalcola tutto
  dateScelte = giorniDel({ data: quando, durata }).map(x => x[0]);
  quando = dateOrdinate()[0];
}
// Tocco su un giorno: selezione a intervallo. 1° clic = da, 2° clic = a (riempie tutto).
function tocca(s) {
  if (rangeStart === null) {
    rangeStart = s;  // aspetta il "a"
  } else {
    const da = rangeStart <= s ? rangeStart : s;
    const a  = rangeStart <= s ? s : rangeStart;
    rangeStart = null;
    if (piuGiorniFoglio) dateScelte = [];   // (16/12) "Più giorni": da che giorno a che giorno, al posto dei giorni proposti
    const d = daIso(da), fine = daIso(a);
    while (d <= fine) {
      if (lavorativo(d)) { const s2 = iso(d); if (!dateScelte.includes(s2)) dateScelte.push(s2); }
      d.setDate(d.getDate() + 1);
    }
    quandoFisso = true; quando = dateOrdinate()[0];
  }
}
// I giorni di lavoro con la giornata tutta libera, per i riquadri
const breveGiorno = s => s === tra(0) ? 'Oggi' : s === tra(1) ? 'Domani' : maiuscola(fmtSettBreve.format(daIso(s)));

const SVG_CAL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['calendario']}</svg>`;
function calBtn() { return `<button type="button" class="q-cal-btn" id="q-cal">${SVG_CAL}<span>Altro giorno</span></button>`; }
// (17/12 sera, prova prove/home-tutto) I 3 giorni in una barra divisa; sotto due tasti: Altro giorno e Più giorni
const SVG_PIU_GIORNI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['piu-giorni']}</svg>`;
function disegnaQuando() {
  disegnaPiuGiorni();
  $('f-quando').closest('.campo')?.classList.toggle('un-giorno', quantiGiorni() <= 1);   // un giorno: "Più giorni" sta sotto, come tasto
  if (typeof disegnaOra === 'function') disegnaOra();   // il titolo dell'orario dice "ogni giorno" se sono più giorni
  if (quantiGiorni() > 1) return disegnaQuandoPiuGiorni();
  $('q-info').hidden = true;
  const migliori = giorniMigliori();
  // Griglia: calendario in alto a sinistra + 3 giorni migliori
  const giorni = (migliori.includes(quando) ? migliori.slice(0, 3) : [quando, ...migliori.slice(0, 2)]).sort();
  const m = mappaGiorni();
  $('f-quando').innerHTML = `<div class="q-tre-giorni">${giorni.map(s => `<button type="button" class="q-giorno${s === quando ? ' attivo' : ''}" data-s="${s}" aria-pressed="${s === quando}">
      <span><strong>${breveGiorno(s)}</strong><small>${pienezza(s, m)}${testoPioggia(s) ? ' · ' + testoPioggia(s).toLowerCase() : ''}</small></span></button>`).join('')}</div>`
    + `<div class="q-due">${calBtn()}<button type="button" class="q-cal-btn" id="q-piu">${SVG_PIU_GIORNI}<span>Più giorni</span></button></div>`;
  $('f-quando').querySelector('#q-cal').onclick = () => apriCalFoglio();
  $('f-quando').querySelector('#q-piu').onclick = () => $('f-piu-giorni').click();
  $('f-quando').querySelectorAll('.q-giorno').forEach(b => { b.onclick = () => { quando = b.dataset.s; quandoFisso = true; disegnaQuando(); }; });
  if (modoFoglio === 'nuovo') disegnaRipeti();
}
// Raggruppa date ISO ordinate in blocchi consecutivi (salta sabato/domenica non lavorativi)
function raggruppaIntervalli(sortedDates) {
  if (!sortedDates.length) return [];
  const gruppi = [];
  let curr = [sortedDates[0]];
  for (let i = 1; i < sortedDates.length; i++) {
    const d = daIso(curr[curr.length - 1]);
    do { d.setDate(d.getDate() + 1); } while (!lavorativo(d));
    if (iso(d) === sortedDates[i]) {
      curr.push(sortedDates[i]);
    } else {
      gruppi.push(curr); curr = [sortedDates[i]];
    }
  }
  gruppi.push(curr);
  return gruppi;
}
function fmtIntervallo(grp) {
  if (grp.length === 1) return breveGiorno(grp[0]);
  return `${breveGiorno(grp[0])} → ${breveGiorno(grp[grp.length - 1])}`;
}
function disegnaQuandoPiuGiorni() {
  const n = quantiGiorni(), scelte = dateOrdinate();
  const intervalli = raggruppaIntervalli(scelte);
  const righe = intervalli.map((grp, gi) =>
    `<div class="q-intervallo">
      <span>${fmtIntervallo(grp)}</span>
      <button type="button" class="q-rimuovi" data-gi="${gi}" aria-label="Rimuovi">✕</button>
    </div>`
  ).join('');
  $('f-quando').innerHTML = `<div class="q-intervalli">${righe}<button type="button" class="q-aggiungi-data" id="q-aggiungi">${SVG_CAL} ${piuGiorniFoglio ? (scelte.length ? "Cambia i giorni" : "Scegli i giorni") : "Aggiungi data"}</button></div>`;
  $('f-quando').querySelectorAll('.q-rimuovi').forEach(b => {
    b.onclick = () => {
      const grp = intervalli[+b.dataset.gi];
      grp.forEach(s => { const i = dateScelte.indexOf(s); if (i >= 0) dateScelte.splice(i, 1); });
      if (!dateScelte.length) { quandoFisso = false; }
      else { quandoFisso = true; quando = dateOrdinate()[0]; }
      // (16/12) Con "Più giorni" restano i giorni scelti (prima si riempivano di nuovo di seguito); se non ne resta nessuno, se ne propongono 2
      if (piuGiorniFoglio) { if (!dateScelte.length) { piuGiorniFoglio = false; durata = Math.min(durataSolita, oreGiornata); } else durata = Math.max(2, dateScelte.length) * oreGiornata; }
      else allineaDate();
      disegnaQuando();
    };
  });
  $('q-aggiungi').onclick = () => apriCalFoglio();
  const mancano = n - scelte.length;
  $('q-info').hidden = false;
  $('q-info').classList.toggle('manca', mancano > 0);
  $('q-info').textContent = mancano > 0 ? `Scegli ancora ${mancano === 1 ? '1 giorno' : mancano + ' giorni'}` : '';
  $('q-info').hidden = mancano <= 0;
  if (modoFoglio === 'nuovo') disegnaRipeti();
}

// Calendario a finestra, davanti al foglio: niente da scorrere
// Si vedono i giorni del mese; toccando il mese si vedono tutti i mesi, toccando l'anno tutti gli anni
let vistaCal = 'giorni';   // 'giorni' | 'mesi' | 'anni'
const fmtMeseSolo = new Intl.DateTimeFormat('it-IT', { month: 'long' });
const fmtMeseCorto = new Intl.DateTimeFormat('it-IT', { month: 'short' });
// Il calendario a finestra serve anche a spostare un lavoro: si tocca il giorno e il lavoro va lì
let calSposta = null, calDa = null, calRipeti = false, calSpostaGiorno = null;
function apriCalRipeti() {
  calSposta = null; calDa = null; calRipeti = true;
  const data = ripeti.startsWith('custom:') ? ripeti.slice(7) : quando;
  const d = daIso(data);
  meseFoglio = new Date(d.getFullYear(), d.getMonth(), 1);
  vistaCal = 'giorni';
  disegnaCalFoglio();
  $('q-pop').hidden = false;
}
function apriCalSposta(id, da = null) {
  calSposta = id; calDa = da; calSpostaGiorno = null;
  const lid = lavoroDaId(id);
  const d = daIso(lid.data < tra(0) ? tra(0) : lid.data);
  meseFoglio = new Date(d.getFullYear(), d.getMonth(), 1);
  vistaCal = 'giorni';
  if (da === 'indietro') $('indietro-pop').hidden = true;
  disegnaCalFoglio();
  $('q-pop').hidden = false;
}
