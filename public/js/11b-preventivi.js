// 11b-preventivi.js — I preventivi (generaPreventivo, PDF, WhatsApp).

// ======== PREVENTIVI ========

let prevDati = null;
let _prevSkipped = false;
try { _prevSkipped = localStorage.getItem('prev-skipped') === '1'; } catch(e) {}

function saltaPrevIntro() {
  _prevSkipped = true;
  try { localStorage.setItem('prev-skipped', '1'); } catch(e) {}
  disegnaPreventivi();
}

// Il questionario dei prezzi è in 12-questionario-prezzi.js (3/12)

function apriPrevInfo(titolo, testo) {
  let pop = document.getElementById('prev-info-pop');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'prev-info-pop';
    pop.className = 'prev-info-pop';
    pop.onclick = e => { if (e.target === pop) chiudiPrevInfo(); };
    document.body.appendChild(pop);
  }
  pop.innerHTML = `<div class="prev-info-box">
    <h4>${sicuro(titolo)}</h4>
    <p>${sicuro(testo)}</p>
    <button onclick="chiudiPrevInfo()">Chiudi</button>
  </div>`;
  pop.hidden = false;
}

function chiudiPrevInfo() {
  const pop = document.getElementById('prev-info-pop');
  if (pop) pop.hidden = true;
}

function prevTotale(voci) {
  return voci.reduce((s, v) => s + (parseFloat(v.importo) || 0), 0);
}
// Normalizza datiAttivita.iva (stringa legacy o array) a array di numeri
function ivaArray(src) {
  const v = src !== undefined ? src : datiAttivita.iva;
  if (Array.isArray(v)) return v.map(Number);
  const n = +(v || 0); return [isNaN(n) ? 0 : n];
}
// (19/12, titolare) L'aliquota da cui parte una voce nuova: la più alta scelta nel Profilo (prima la più bassa: 10% invece di 22%)
const ivaBase = src => Math.max(0, ...ivaArray(src));
// (19/12 sera, il titolare) Nel forfettario niente IVA, ma sopra 77,47 € c'è il bollo da 2 € (DPR 642/1972):
// lo si scrive già nel preventivo, così il cliente non ha sorprese in fattura
const BOLLO = 2, BOLLO_SOPRA = 77.47;
// (21/12, cose da fare presto) Un preventivo già fatto tiene il SUO regime (p.regime): prima, cambiando regime nel Profilo,
// un foglio già dato al cliente cambiava totale (bollo e IVA ricalcolati con le regole di oggi).
const regimeDi = regime => regime !== undefined ? regime : (typeof fiscoAttivo === 'function' ? fiscoAttivo().regime : '');
function bolloDi(voci, ivaSrc, regimeSuo) {
  const regime = regimeDi(regimeSuo);
  if (regime !== 'forfettario') return 0;
  return prevTotale(voci) > BOLLO_SOPRA ? BOLLO : 0;
}
// Calcola imponibile e IVA per aliquota: [{perc, imponibile, iva}]
function ivaBreakdown(voci, ivaSrc, regimeSuo) {
  const att = ivaArray(ivaSrc);
  const def = ivaBase(ivaSrc);
  if (!def) return []; // forfettario
  if (regimeDi(regimeSuo) === 'forfettario') return [];   // (19/12 sera) nel forfettario mai IVA
  const gruppi = {};
  voci.forEach(v => {
    const p = v.iva !== undefined ? +v.iva : def;
    gruppi[p] = (gruppi[p] || 0) + (parseFloat(v.importo) || 0);
  });
  return Object.entries(gruppi).filter(([,i]) => i > 0)
    // (1/1) il conto si fa in centesimi interi: 10,05 € al 10% fa 1,01 € (prima 1,00: nel computer 10.05 × 10 / 100 è 1,00499…)
    .map(([p, imp]) => ({ perc: +p, imponibile: imp, iva: Math.round(Math.round(imp * 100) * +p / 100) / 100 }));
}
let _ultimoErrorePrev = null;
// (1/1) Perché l'assistente non ha risposto, in una frase: il motivo del server, oppure "manca il campo" (prima senza internet
// diceva solo "Riprova tra poco" e uno riprovava all'infinito). Una risposta arrivata ma scritta male resta "riprova tra poco".
function perchePrevNo(e, cosa) {
  if (e && (e.stato || e.motivo || e.name === 'AbortError')) return `${cosa}: ${motivoErroreAI(e)}`;
  if ((typeof navigator !== 'undefined' && navigator.onLine === false) || (e && e.name === 'TypeError')) return `Niente internet: ${cosa.charAt(0).toLowerCase() + cosa.slice(1)}. Riprova quando torna il campo.`;
  return `${cosa}. Riprova tra poco.`;
}
async function generaPreventivo(descrizione, senzaDomande = false) {
  _ultimoErrorePrev = null;
  if (!assistenteAttivo()) { apriEntra('Per i preventivi scritti da soli, entra.'); return null; }
  const system = promptPreventivo(senzaDomande);
  try {
    // (7/12) Sonnet: i prezzi devono essere giusti, qui conta più la testa che la velocità (costa ~20 volte Haiku, ma è raro)
    const raw = await chiamaClaude({ system, testo: descrizione, max_tokens: 6000, attesa: 60000, modello: MODELLO_PREVENTIVI, effort: 'medium' });
    const match = raw.match(/\{[\s\S]*\}/);
    const dati = JSON.parse(match ? match[0] : raw);
    const dom = dati.domanda && dati.domanda.testo && !(dati.voci || []).length ? { testo: String(dati.domanda.testo), opzioni: (dati.domanda.opzioni || []).slice(0, 4).map(String) } : null;
    // fonte "stima" = lavoro fuori dal listino: nel preventivo si vede l'etichetta "Stima · controlla"
    return { domanda: dom, voci: (dati.voci || []).map(v => ({ descrizione: v.descrizione || '', importo: +(v.importo) || 0, proposto: +(v.importo) || 0, ...(v.fonte === 'stima' ? { stima: true } : { listino: true }) })), note: dati.note || '' };
  } catch (e) {
    _ultimoErrorePrev = e;   // (7/12) per dire perché non si è preparato (la chiave sbagliata si toglie in chiamaClaude)
    return null;
  }
}

async function avviaGeneraPreventivo(senzaDomande = false) {
  const txt = $('prev-bar-txt'); if (!txt) return;
  const desc = txt.value.trim();
  if (!desc) { avvisa('Descrivi prima il lavoro da fare'); return; }
  if (fermaPreventivoNuovo()) return;   // (24/12) piano gratis: 2 preventivi al mese (li conta anche il server)
  if (prevServeProfilo(() => avviaGeneraPreventivo(senzaDomande))) return;   // senza i dati del Profilo niente preventivi
  // (4/12) Il cliente nominato nel testo scritto ("Preventivo per Pizzeria Da Gino: …") va da solo nel campo Cliente
  if (!_prevBozzaCliente) {
    const d = ' ' + paroleNome(desc).join(' ') + ' ';
    const nominati = clientiConosciuti().filter(c => { const p = paroleNome(c.nome); return p.length && p.every(x => d.includes(' ' + x + ' ')); });
    const c = nominati.sort((a, b) => paroleNome(b.nome).length - paroleNome(a.nome).length)[0];
    if (c) _prevBozzaCliente = c.nome;
  }
  $('prev-domanda')?.remove();
  const invia = $('prev-bar-invia');
  if (invia) { invia.disabled = true; invia.innerHTML = '<span class="mic-box-elabora"><span></span><span></span><span></span></span>'; }
  // (24/12) col piano gratis niente domanda in mezzo: per il server ogni chiamata è un preventivo, e ne passano solo 2 al mese
  const ris = await generaPreventivo(desc, senzaDomande === true || pianoGratis());
  if (invia) { invia.disabled = false; invia.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONE['su'] + '</svg>'; }
  if (!ris && !assistenteAttivo()) return;   // (19/12) chi non è entrato vede solo la schermata Entra, senza l'errore sopra
  if (!ris && _ultimoErrorePrev && /^(prova_finita|preventivi_gratis)$/.test(_ultimoErrorePrev.motivo || '')) return;   // (24/12) c'è già il foglio "Passa a Pro"
  if (!ris) { avvisa(perchePrevNo(_ultimoErrorePrev, 'Il preventivo non si è preparato')); return; }
  if (ris.domanda) { mostraDomandaPrev(ris.domanda); return; }   // manca un dato importante (es. i m²): lo chiede invece di inventarlo
  txt.value = ''; txt.style.height = 'auto'; cambiaModoAI('prev', false);   // preventivo fatto: torna "Parla"
  const _defIva = ivaBase();
  _prevBozzaVoci = ris.voci.map(v => ({ ...v, iva: v.iva ?? _defIva })); _prevBozzaNote = ris.note; _prevBozzaInput = desc; _prevEditId = null;
  _prevVista = 'anteprima'; disegnaPreventivi();
}

// L'assistente chiede un dato che manca: risposte da toccare; la risposta si aggiunge al testo e si rifà il preventivo
function mostraDomandaPrev(dom) {
  $('prev-domanda')?.remove();
  const box = document.createElement('div');
  box.id = 'prev-domanda'; box.className = 'prev-domanda-ai';
  box.innerHTML = `<p>${sicuro(dom.testo)}</p><div class="prev-domanda-scelte">${[...dom.opzioni, 'Non so'].map(o => `<button type="button" class="chip" data-r="${sicuro(o)}">${sicuro(o)}</button>`).join('')}</div>`;
  box.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => {
    const txt = $('prev-bar-txt');
    if (txt && b.dataset.r !== 'Non so') txt.value = txt.value.trim().replace(/[.\s]*$/, '') + '. ' + dom.testo.replace(/[?\s]*$/, '') + ': ' + b.dataset.r;
    box.remove();
    avviaGeneraPreventivo(true);
  }; });
  $('prev-corpo').prepend(box);
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function avviaMicPrevBar() {
  const btn = $('prev-bar-mic'); if (!btn) return;
  if (_micRiconosc) { avviaMicrofono('prev'); return; }   // mentre ascolta, toccare di nuovo Parla = ho finito
  if (prevServeProfilo(() => avviaMicPrevBar())) return;
  if (fermaPreventivoNuovo()) return;   // (24/12) piano gratis: 2 preventivi al mese
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { avvisa('Qui il microfono non funziona: scrivi invece di parlare.'); return; }
  // (13/12, scelta A) Lo stesso riquadro "Ti ascolto" del Calendario; la frase finisce nella casella, con la freccia per generare
  avviaMicrofono('prev', { bottone: 'prev-bar-mic', tornaCome: SVG_MIC + ' Parla', esempio: 'Di\' il lavoro da preventivare. Per esempio: «Preventivo per Rossi, potatura della siepe, 20 metri»',
    alFinale: testo => { const txt = $('prev-bar-txt'); if (txt) { txt.value = testo; cambiaModoAI('prev', true); } } });
}

function disegnaPrevVoci() {
  const el = $('prev-ant-voci'); if (!el) return;
  const att = ivaArray();
  const mostraSel = att.filter(r => r > 0).length > 1;   // l'IVA per voce solo se ne hai più di una
  el.innerHTML = _prevBozzaVoci.map((v, i) => {
    const vIva = v.iva !== undefined ? +v.iva : ivaBase();
    const fonte = v.stima ? `<span class="prev-etich ${v.corretta ? 'corretta' : 'stima'}">${v.corretta ? 'Stima corretta da te' : 'Stima · controlla'}</span>` : v.listino ? '<span class="prev-etich tuo">Dal tuo listino</span>' : '';
    return `
    <div class="prev-voce">
      <div class="prev-voce-fila">
        <textarea class="prev-voce-desc" placeholder="Cosa fai" data-i="${i}" rows="1">${sicuro(v.descrizione)}</textarea>
        <span class="prev-voce-euro"><input class="prev-voce-imp" value="${v.importo ? cifraRotella(+v.importo) : ''}" placeholder="0" data-i="${i}" inputmode="decimal" aria-label="Importo"><em>€</em></span>
        <button type="button" class="prev-voce-togli" data-i="${i}" aria-label="Togli la voce"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['chiudi']}</svg></button>
      </div>
      ${fonte || mostraSel ? `<div class="prev-voce-sotto">${fonte}${mostraSel ? `<span class="prev-voce-iva">${att.filter(r=>r>0).map(r=>`<button type="button" class="prev-iva-btn${vIva===r?' attivo':''}" data-i="${i}" data-iva="${r}">IVA ${r}%</button>`).join('')}</span>` : ''}</div>` : ''}
    </div>`;
  }).join('');
  el.querySelectorAll('.prev-voce-desc').forEach(ta => {
    const resize = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    resize();
    ta.oninput = e => { _prevBozzaVoci[+e.target.dataset.i].descrizione = e.target.value; resize(); aggiornaTotalePrev(); };
  });
  el.querySelectorAll('.prev-voce-imp').forEach(inp => { inp.oninput = e => { const v = _prevBozzaVoci[+e.target.dataset.i]; const n = leggiPrezzo(e.target.value); if (n === null) v.importo = 0; else if (!isNaN(n)) v.importo = n; /* (28/12) "1.200" è milleduecento, come nel resto dell'app; una cifra a metà lascia quella di prima */ if (v.stima && !v.corretta) { v.corretta = true; const t = inp.closest('.prev-voce').querySelector('.prev-etich'); if (t) { t.className = 'prev-etich corretta'; t.textContent = 'Stima corretta da te'; } } aggiornaTotalePrev(); }; });
  el.querySelectorAll('.prev-voce-togli').forEach(btn => { btn.onclick = e => {
    const i = +e.currentTarget.dataset.i, via = _prevBozzaVoci.splice(i, 1)[0]; disegnaPrevVoci(); aggiornaTotalePrev();
    avvisa(`Eliminata: ${via.descrizione || 'la voce'}`, { etichetta: 'Annulla', fai: () => { _prevBozzaVoci.splice(i, 0, via); disegnaPrevVoci(); aggiornaTotalePrev(); } });
  }; });
  el.querySelectorAll('.prev-iva-btn').forEach(btn => { btn.onclick = () => { _prevBozzaVoci[+btn.dataset.i].iva = +btn.dataset.iva; disegnaPrevVoci(); aggiornaTotalePrev(); }; });
}

function aggiornaTotalePrev() {
  const bd = ivaBreakdown(_prevBozzaVoci, datiAttivita.iva);
  const bollo = bolloDi(_prevBozzaVoci, datiAttivita.iva);
  const totFinale = prevTotale(_prevBozzaVoci) + bd.reduce((s,r) => s + r.iva, 0) + bollo;
  const totRow = $('prev-corpo')?.querySelector('.prev-tot-riga b');
  if (totRow) totRow.textContent = euro(totFinale);
  const totLabel = $('prev-corpo')?.querySelector('.prev-tot-riga span');
  if (totLabel) totLabel.textContent = bollo ? 'Totale con bollo 2 €' : !bd.length ? 'Totale' : bd.length === 1 ? `Totale con IVA ${bd[0].perc}%` : 'Totale IVA inclusa';
}

function prevAggiungiVoce() { const att = ivaArray(); _prevBozzaVoci.push({ descrizione: '', importo: 0, iva: ivaBase() }); disegnaPrevVoci(); aggiornaTotalePrev(); const d = document.querySelectorAll('#prev-ant-voci .prev-voce-desc'); d[d.length - 1]?.focus(); }

// (4/12) Il numero riparte ogni anno: il primo del 2027 è 2027/001 (prima continuava il contatore del 2026)
// (1/1) Un numero già dato non si ridà: l'ultimo di ogni anno resta scritto nei dati dell'attività (datiAttivita.numeriPrev,
// così viaggia con la copia). Prima, eliminato l'ultimo preventivo, il prossimo prendeva lo stesso numero: due fogli diversi col 002.
function ricordaNumeroPrev(numero) {
  const [a, n] = String(numero || '').split('/'), num = parseInt(n, 10) || 0;
  if (!/^\d{4}$/.test(a || '') || !num) return;
  const m = datiAttivita.numeriPrev && typeof datiAttivita.numeriPrev === 'object' ? datiAttivita.numeriPrev : (datiAttivita.numeriPrev = {});
  if (!(m[a] >= num)) m[a] = num;
}
function nuovoNumeroPrev() {
  const anno = new Date().getFullYear();
  const usati = preventivi.map(p => String(p.numero || '').split('/')).filter(([a]) => +a === anno).map(([, n]) => parseInt(n, 10) || 0);
  const ultimo = Math.max(0, ...usati, +(datiAttivita.numeriPrev && datiAttivita.numeriPrev[anno]) || 0);
  return `${anno}/${String(ultimo + 1).padStart(3, '0')}`;
}
function salvaPrevBozza(stato = 'bozza', mostraAvviso = true) {
  // (1/1) Aperto Modifica e non cambiato niente: il preventivo resta com'è (prima si rifaceva da capo e perdeva "Accettato",
  // il giorno in cui l'avevi mandato, e prendeva il regime di oggi: il totale di un foglio già dato poteva cambiare)
  if (_prevEditId !== null && statoDopoModificaUguale() && preventivi.some(x => x.id === _prevEditId)) {
    const id = _prevEditId; scartaPrev(); _prevUltimoSalvato = id; return;
  }
  // Una stima che hai corretto a mano: si propone di metterla tra i tuoi prezzi, così la prossima volta è già giusta
  const daImparare = _prevBozzaVoci.find(v => v.stima && v.corretta && !v.imparata && v.descrizione.trim() && v.importo > 0);
  if (daImparare) daImparare.imparata = true;
  const p = {
    id: Date.now(),
    numero: _prevEditId !== null ? '' : nuovoNumeroPrev(),   // in modifica resta il suo (qui sotto)
    data: tra(0), clienteNome: _prevBozzaCliente, clienteIndirizzo: _prevBozzaIndirizzo,
    validita: _prevBozzaValidita, condPagamento: _prevBozzaCondPag, inizioLavori: _prevBozzaInizio,
    voci: _prevBozzaVoci.map(v => ({ ...v })),
    note: _prevBozzaNote,
    totale: prevTotale(_prevBozzaVoci),
    iva: datiAttivita.iva, stato,
    regime: fiscoAttivo().regime || '',   // (21/12) il regime del giorno in cui lo fai: resta suo
  };
  if (_prevEditId !== null) {
    const idx = preventivi.findIndex(x => x.id === _prevEditId);
    if (idx >= 0) { p.id = preventivi[idx].id; p.numero = preventivi[idx].numero; p.data = preventivi[idx].data || p.data; preventivi[idx] = p; }   // (28/12) la data resta quella del giorno in cui l'hai fatto
  } else { preventivi.push(p); ricordaNumeroPrev(p.numero); _prevContatore++; if (typeof contaTocco === 'function') contaTocco('preventivo'); }
  _prevBozzaVoci = []; _prevBozzaNote = ''; _prevEditId = null; _prevBozzaCliente = ''; _prevBozzaIndirizzo = ''; _prevBozzaValidita = 30; _prevBozzaCondPag = null; _prevBozzaInizio = null; _prevVista = 'lista';
  dbSalva(); disegnaPreventivi();
  _prevUltimoSalvato = p.id;
  const imp = daImparare && prevVoceDaImparare(daImparare.descrizione, daImparare.importo);
  if (daImparare) avvisa(`Salvato. Metto "${imp.nome}" a ${euro(imp.prezzo)}${imp.unita === 'ora' ? " all'ora" : ''} tra i tuoi prezzi?`, { etichetta: 'Sì', fai: () => prevAggiungiAlListino(daImparare.descrizione, daImparare.importo) });
}

function scartaPrev() {
  _prevBozzaVoci = []; _prevBozzaNote = ''; _prevEditId = null;
  _prevBozzaCliente = ''; _prevBozzaIndirizzo = ''; _prevBozzaValidita = 30;
  _prevBozzaCondPag = null; _prevBozzaInizio = null;
  _prevBozzaStatoOrig = 'bozza'; _prevBozzaSnapOrig = null;
  _prevVista = 'lista';
  disegnaPreventivi();
}
// Lo stato dopo il salvataggio: se hai cambiato qualcosa torna "Bozza" (la versione nuova non l'hai ancora mandata)
const fotoBozzaPrev = () => JSON.stringify({ voci: _prevBozzaVoci, note: _prevBozzaNote, cliente: _prevBozzaCliente, indirizzo: _prevBozzaIndirizzo, validita: _prevBozzaValidita, condPag: _prevBozzaCondPag, inizio: _prevBozzaInizio });
const statoDopoModificaUguale = () => !!_prevBozzaSnapOrig && fotoBozzaPrev() === _prevBozzaSnapOrig;
function statoDopoModifica() {
  return statoDopoModificaUguale() ? _prevBozzaStatoOrig : 'bozza';
}
// (19/12, collaudo) L'indietro del telefono dentro i Preventivi: dalla modifica torna al preventivo (le modifiche restano
// salvate, come col tasto ‹), dal preventivo aperto torna all'elenco. Prima finiva nel Calendario con la modifica a metà.
function prevIndietro() {
  if ($('vista-preventivi').hidden) return false;
  if (_prevVista === 'anteprima') {
    const id = _prevEditId;
    tornaIndietroConBozza();
    if (id != null && preventivi.some(p => p.id === id)) apriPrevIntero(id); else window.scrollTo(0, 0);
    return true;
  }
  if (_prevVista === 'completo') { _prevVista = 'lista'; disegnaPreventivi(); window.scrollTo(0, 0); return true; }
  return false;
}
function tornaIndietroConBozza() {
  if (_prevBozzaVoci.length > 0) {
    salvaPrevBozza(statoDopoModifica(), false);
  } else { scartaPrev(); }
}
// (4/12) "Salva e genera PDF": salva e apre il documento pronto (Stampa / PDF, WhatsApp).
// Resta "Bozza" finché non lo mandi davvero: prima diventava "Mandato" anche se non usciva dal telefono.
let _prevUltimoSalvato = null;
function salvaPrevESaltiAPDF() {
  salvaPrevBozza(_prevEditId !== null ? statoDopoModifica() : 'bozza', false);   // cambiato dopo averlo mandato → di nuovo "Bozza"
  _prevCompletoId = _prevUltimoSalvato; _prevVista = 'completo'; disegnaPreventivi();
  window.scrollTo(0, 0);
  scaricaPdfPrev(_prevCompletoId);   // (4/12) "Salva e scarica PDF": il file finisce nei Download del telefono
}
// Stampa (icona piccola): anche questo vuol dire che il preventivo esce dal telefono
function stampaPrev(id) {
  const p = preventivi.find(x => x.id === id);
  window.print();
  // (19/12, collaudo) prima diventava "mandato" anche annullando la stampa: ora lo chiede
  if (p && p.stato !== 'inviato') avvisa('L’hai dato al cliente?', { etichetta: 'Sì, segna mandato', fai: () => { p.stato = 'inviato'; p.inviatoIl = tra(0); dbSalva(); disegnaPreventivi(); } });
}
// (4/12) Il PDF vero, scaricato nel telefono (Download). Il pezzo che crea il PDF (html2pdf) si carica solo la prima
// volta che serve (10/12: dal telefono stesso, prima da internet); se non si carica si usa la stampa (Android: "Salva come PDF").
let _html2pdf = null;
function caricaHtml2pdf() {
  if (window.html2pdf) return Promise.resolve(window.html2pdf);
  if (_html2pdf) return _html2pdf;
  _html2pdf = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = './vendor/html2pdf.bundle.min.js';   // (10/12) html2pdf 0.10.1, dentro l'app (prima da cdnjs)
    s.onload = () => window.html2pdf ? ok(window.html2pdf) : no(new Error('html2pdf'));
    s.onerror = () => { _html2pdf = null; no(new Error('rete')); };
    document.head.appendChild(s);
  });
  return _html2pdf;
}
function nomeFilePrev(p) {
  return `Preventivo ${String(p.numero).replace('/', '-')}${p.clienteNome ? ' ' + p.clienteNome : ''}`.replace(/[\\/:*?"<>|]+/g, '').trim() + '.pdf';
}
async function scaricaPdfPrev(id) {
  const p = preventivi.find(x => x.id === id); if (!p) return;
  const el = document.querySelector('#prev-corpo .prev-doc'); if (!el) return;
  const btn = $('prev-scarica'); if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Preparo…'; }
  // (19/12, collaudo) con la pagina scorsa in giù il PDF veniva tagliato (parte alta bianca, senza voci e totale):
  // si torna in cima per fare il PDF e poi si rimette la pagina dov'era
  const eraY = window.scrollY; window.scrollTo(0, 0);
  try {
    const h2p = await caricaHtml2pdf();
    await h2p().set({ margin: 10, filename: nomeFilePrev(p), image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4' } }).from(el).save();
    avvisa('PDF salvato nei Download');
  } catch (e) {
    avvisa('Il PDF non si è creato: usa la stampa (Salva come PDF)', { etichetta: 'Stampa', fai: () => stampaPrev(id) });   // (19/12) il pezzo del PDF è dentro l'app, internet non serve
  } finally {
    const b = $('prev-scarica'); if (b) { b.disabled = false; b.querySelector('span').textContent = 'PDF'; }
    if (eraY) window.scrollTo(0, eraY);
  }
}

function modificaPrev(id) {
  const p = preventivi.find(x => x.id === id); if (!p) return;
  _prevBozzaVoci = p.voci.map(v => ({ ...v })); _prevBozzaNote = p.note || '';
  _prevBozzaCliente = p.clienteNome || ''; _prevBozzaIndirizzo = p.clienteIndirizzo || ''; _prevBozzaValidita = p.validita || 30;
  _prevBozzaCondPag = p.condPagamento ?? null; _prevBozzaInizio = p.inizioLavori ?? null;
  _prevBozzaStatoOrig = p.stato || 'bozza';
  _prevBozzaSnapOrig = JSON.stringify({ voci: p.voci, note: p.note || '', cliente: p.clienteNome || '', indirizzo: p.clienteIndirizzo || '', validita: p.validita || 30, condPag: p.condPagamento ?? null, inizio: p.inizioLavori ?? null });
  _prevEditId = id; _prevVista = 'anteprima'; disegnaPreventivi();
}

function eliminaPrev(id) {
  const idx = preventivi.findIndex(x => x.id === id); if (idx < 0) return;
  const copia = preventivi.splice(idx, 1)[0];
  ricordaNumeroPrev(copia.numero);   // (1/1) il suo numero non si ridà al prossimo
  dbSalva(); disegnaPreventivi();
  avvisa('Preventivo eliminato', { etichetta: 'Annulla', fai: () => { preventivi.splice(idx, 0, copia); dbSalva(); disegnaPreventivi(); } });
}

function condividiPrevWhatsApp(id) {
  const p = preventivi.find(x => x.id === id); if (!p) return;
  if (!p.clienteNome) { avvisa('Aggiungi il nome del cliente prima di inviare'); return; }
  const bd = ivaBreakdown(p.voci, p.iva, p.regime);
  const ivaWa = bd.reduce((s,r) => s + r.iva, 0);
  const bolloWa = bolloDi(p.voci, p.iva, p.regime);
  const totale = p.totale + ivaWa + bolloWa;
  const righe = [
    datiAttivita.nome ? `*${datiAttivita.nome}*` : '',
    `Preventivo N° ${p.numero} — ${new Date(p.data + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    `Cliente: ${p.clienteNome}`,
    '',
    ...p.voci.map(v => `• ${maiuscola(v.descrizione)}: ${euro(v.importo)}`),
    '',
    ...(bd.length ? [`Imponibile: ${euro(p.totale)}`, ...bd.map(r => `IVA ${r.perc}%: ${euro(r.iva)}`)] : []),
    ...(bolloWa ? [`Lavori: ${euro(p.totale)}`, `Imposta di bollo: ${euro(bolloWa)}`] : []),
    `*Totale: ${euro(totale)}*`,
    p.note ? `\n_${p.note}_` : '',
  ].filter(r => r !== '');
  // (4/12) prima senza 39: WhatsApp lo leggeva come numero estero. (1/1) Con due numeri vale il primo (prima li incollava in uno solo)
  const tel = numeroWhatsApp(primoTel(extra[p.clienteNome]?.tel));
  const testo = encodeURIComponent(righe.join('\n'));
  window.open(tel ? `https://wa.me/${tel}?text=${testo}` : `https://wa.me/?text=${testo}`, '_blank', 'noopener');
  if (p.stato !== 'inviato') { p.stato = 'inviato'; p.inviatoIl = tra(0); dbSalva(); disegnaPreventivi(); }   // (4/12) "Mandato" solo quando parte davvero
}

function cercaClientePrev(input) {
  const q = normalizza(input.value);
  const lista = $('prev-cli-lista'); if (!lista) return;
  const nomi = nomiClienti().filter(n => !q || normalizza(n).includes(q));
  const aggiungi = q && !nomi.some(n => normalizza(n) === q);
  // (1/1) "nuovo cliente" lo crea davvero (prima non compariva in Clienti). In prova, oltre il limite dei clienti, il nome
  // vale solo per questo preventivo e la riga lo dice.
  const soloQui = aggiungi && typeof clienteNuovoFermo === 'function' && clienteNuovoFermo(input.value.trim());
  if (!nomi.length && !aggiungi) { lista.hidden = true; return; }
  lista.innerHTML = nomi.slice(0, 8).map(n => `<button type="button" class="nn-cli" data-nome="${sicuro(n)}"><span>${sicuro(n)}</span></button>`).join('')
    + (aggiungi ? `<button type="button" class="nn-cli prev-cli-nuovo" data-nome="${sicuro(input.value.trim())}"><span>${iconaLinea('piu')}Aggiungi "<b>${sicuro(input.value.trim())}</b>"</span><small>${soloQui ? 'solo su questo preventivo' : 'nuovo cliente'}</small></button>` : '');
  lista.querySelectorAll('button').forEach(b => {
    b.onmousedown = e => e.preventDefault();
    b.onclick = () => {
      const nome = b.dataset.nome;
      _prevBozzaCliente = nome;
      input.value = nome;
      lista.hidden = true;
      // Pre-compila indirizzo: prima dai lavori (campo dove), poi dai preventivi passati
      if (!_prevBozzaIndirizzo) {
        const ultimoLav = lavori.slice().reverse().find(l => normalizza(l.nome) === normalizza(nome) && l.dove);
        const ultimoPrev = !ultimoLav && preventivi.slice().reverse().find(p => normalizza(p.clienteNome) === normalizza(nome) && p.clienteIndirizzo);
        const indir = ultimoLav?.dove || ultimoPrev?.clienteIndirizzo || '';
        if (indir) { _prevBozzaIndirizzo = indir; const ind = $('prev-ind-input'); if (ind) ind.value = indir; }
      }
      // Aggiungi come nuovo cliente (col segno "registrato", come Nuovo cliente e Per iniziare)
      if (b.classList.contains('prev-cli-nuovo') && !soloQui && !(typeof clienteNuovoFermo === 'function' && clienteNuovoFermo(nome))) {
        const e = prendiExtra(nome); e.registrato = true;
        const t = typeof tipoDaNome === 'function' ? tipoDaNome(nome) : ''; if (t && !e.tipo) e.tipo = t;
        dbSalva();
      }
    };
  });
  lista.hidden = false;
}

// (13/12, scelta A di prove/ascolto-preventivi.html) Si ascolta nel riquadro "Ti ascolto" del Calendario, con le
// parole che compaiono mentre si parla. Prima cambiava solo il colore del tasto e non si capiva se ascoltava.
function avviaMicPrev() {
  const btn = $('prev-mic-btn'); if (!btn) return;
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { avvisa('Qui il microfono non funziona: scrivi invece di parlare.'); return; }
  if (fermaParla()) return;   // (24/12) cambiare le voci a voce è Parla: a prova finita sale il foglio
  if (!assistenteAttivo()) { apriEntra('Per parlare, entra.'); return; }
  if (btn.classList.contains('elabora')) return;
  avviaMicrofono('prev-voci', { bottone: 'prev-mic-btn', tornaCome: SVG_MIC, esempio: 'Di\' cosa cambiare. Per esempio: «togli lo smaltimento» o «la potatura 300 euro»', alFinale: testo => cambiaVociAVoce(btn, testo) });
}
// Dopo l'ascolto l'assistente cambia le voci: intanto sul tasto i tre puntini (sto pensando)
async function cambiaVociAVoce(btn, testo) {
  btn.classList.add('elabora'); btn.innerHTML = '<span class="mic-box-elabora"><span></span><span></span><span></span></span>';
  {
    try {
      const vociJson = JSON.stringify(_prevBozzaVoci.map(v => ({ descrizione: v.descrizione, importo: v.importo })));
      const raw = await chiamaClaude({ max_tokens: 600, attesa: 20000,
        system: 'Sei un assistente per preventivi di artigiani. Rispondi SOLO con JSON valido, nient’altro.',
        testo: `Voci preventivo attuali: ${vociJson}\n\nL\'artigiano ha detto: "${testo}"\n\nAggiorna le voci di conseguenza (modifica, aggiungi o togli voci). Rispondi SOLO con JSON: {"voci":[{"descrizione":"...","importo":0}]}` });
      const m = raw.match(/\{[\s\S]*\}/), ris = JSON.parse(m ? m[0] : 'null');
      if (ris?.voci?.length) {
        // (9/12) la cifra proposta dall'assistente resta attaccata alla voce: se la cambi a voce, l'app impara la correzione
        const prima = _prevBozzaVoci, stessa = prima.length === ris.voci.length;
        _prevBozzaVoci = ris.voci.map((v, i) => { const x = prima.find(p => p.descrizione === v.descrizione) || (stessa ? prima[i] : null); return x && x.proposto != null ? { ...v, proposto: x.proposto } : v; }); disegnaPrevVoci(); aggiornaTotalePrev(); avvisa('Voci aggiornate'); }
    } catch (err) { avvisa(perchePrevNo(err, 'Non è andato a buon fine')); }
    btn.classList.remove('elabora'); btn.innerHTML = SVG_MIC;
  }
}

// (17/12 sera, prova prove/preventivi-tutto approvata) Coi pezzi: righe al posto delle carte, divise per quello che
// devi fare; tenendo premuto la riga c'è il menu (WhatsApp, Apri, Modifica, Elimina); il nuovo preventivo coi campi
// a linea e Pagamento/Tempi con la spunta di Fatto; il preventivo intero col foglio com'è nel PDF.
const CF_PREV = '<svg class="cf-segno" viewBox="0 0 24 24" aria-hidden="true"><circle class="cf-anello" cx="12" cy="12" r="10.5"/><path class="cf-spunta" d="M7.2 12.4l3.2 3.2 6.4-6.6" pathLength="100"/></svg>';
const IC_PV = { scarica: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ic-linea" aria-hidden="true">' + ICONE['scarica'] + '</svg>', matita: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ic-linea" aria-hidden="true">' + ICONE['modifica'] + '</svg>' };
let _prevDecisiAperti = false, _prevSpuntaOra = '';
const totPrev = p => p.totale + ivaBreakdown(p.voci, p.iva, p.regime).reduce((s, r) => s + r.iva, 0) + bolloDi(p.voci, p.iva, p.regime);
function apriPrevIntero(id) { _prevCompletoId = id; _prevVista = 'completo'; disegnaPreventivi(); window.scrollTo(0, 0); }
// Tenendo premuto la riga: lo stesso menu della carta della home (19-menu-rapido.js)
function apriMenuPrev(id) {
  const p = preventivi.find(x => x.id === id); if (!p) return;
  apriMenuRapido(`N° ${p.numero}${p.clienteNome ? ' · ' + p.clienteNome : ''}`, null, [
    { ic: 'wa', t: p.stato === 'bozza' ? 'Manda su WhatsApp' : 'Rimanda su WhatsApp', sotto: p.clienteNome ? 'col testo del preventivo' : 'prima aggiungi il cliente', fai: () => condividiPrevWhatsApp(id) },
    { ic: 'apri', t: 'Apri il preventivo', sotto: euro(totPrev(p)), fai: () => apriPrevIntero(id) },
    { ic: 'modifica', t: 'Modifica', sotto: 'cliente, voci, prezzi', fai: () => modificaPrev(id) },
    { ic: 'cestino', t: 'Elimina', sotto: 'tieni premuto', rosso: true, fai: () => eliminaPrev(id) },
  ]);
}
// (1/1) Il numero interno di un preventivo dentro un onclick: scritto come valore (numero o testo tra virgolette) e ripulito.
// Con una copia dei dati preparata da un altro, prima finiva in pagina così com'era e poteva far girare codice.
const idPrevJs = p => sicuro(JSON.stringify(p.id ?? null));
function rigaPrev(p) {
  const voci = p.voci.slice(0, 2).map(v => maiuscola(v.descrizione)).join(' · ') + (p.voci.length > 2 ? ` · +${p.voci.length - 2}` : '');
  const stato = p.stato === 'bozza' ? '<em>Bozza</em>'
    : p.esito ? `<button type="button" class="pv-esito ${p.esito === 'accettato' ? 'si' : 'no'}" onclick="event.stopPropagation();segnaEsitoPrev(${idPrevJs(p)}, null)" aria-label="Togli la risposta">${p.esito === 'accettato' ? 'Accettato' : 'Rifiutato'}</button>`
    : '<em>Mandato</em>';
  const riga = `<div class="pv-riga" role="button" tabindex="0" data-id="${sicuro(p.id)}" onclick="apriPrevIntero(${idPrevJs(p)})" aria-label="Apri il preventivo N° ${sicuro(p.numero)}">
    <span class="due">${p.clienteNome ? `<b>${sicuro(p.clienteNome)}</b>` : '<b class="senza">Senza cliente</b>'}<small>N° ${sicuro(p.numero)} · ${dataBreve(p.data)} · ${sicuro(voci)}</small></span>
    <span class="tot"><b>${euro(totPrev(p))}</b>${stato}</span></div>`;
  if (p.stato === 'inviato' && !p.esito) return `<div class="pv-blocco">${riga}<div class="pv-risposta"><span>Il cliente ha risposto?</span><button type="button" class="si" onclick="segnaEsitoPrev(${idPrevJs(p)}, 'accettato')">Accettato</button><button type="button" class="no" onclick="segnaEsitoPrev(${idPrevJs(p)}, 'rifiutato')">Rifiutato</button></div></div>`;
  return riga;
}

function disegnaPreventivi() {
  const corpo = $('prev-corpo');
  const bar = $('prev-bar');
  // Barra per scrivere: solo nella lista (Parla è quello grande della barra in basso)
  if (bar) {
    bar.hidden = _prevVista !== 'lista' || (prevDati === null && !_prevSkipped);
    if (!bar.hidden) {
      const mic = $('prev-bar-mic'); if (mic && !mic.innerHTML.trim()) mic.innerHTML = SVG_MIC + ' Parla';
      aggiornaCaselleAI();
    }
  }
  // Tasto prezzi in alto: "Imposta prezzi" finché non li hai compilati, poi solo l'icona (si possono cambiare sempre)
  const hp = $('prev-hint-pill');
  if (hp) {
    const fatti = prevDati !== null;
    hp.hidden = !(_prevVista === 'lista' && (fatti || _prevSkipped));
    hp.className = fatti ? 'cal-top-ic prev-prezzi' : 'prev-prezzi prev-prezzi--invito';
  }
  $('vista-preventivi').dataset.vista = _prevVista;
  corpo.style.paddingBottom = '';

  if (_prevVista === 'completo') {
    const p = preventivi.find(x => x.id === _prevCompletoId);
    if (!p) { _prevVista = 'lista'; disegnaPreventivi(); return; }
    const bd = ivaBreakdown(p.voci, p.iva, p.regime);
    const ivaImporto = bd.reduce((s,r) => s + r.iva, 0);
    const bolloDoc = bolloDi(p.voci, p.iva, p.regime);
    const totaleFinale = p.totale + ivaImporto + bolloDoc;
    // (19/12) il testo del forfettario solo se il regime nel Profilo è davvero Forfettario: con 'Non lo so' un preventivo vecchio lo stampava lo stesso
    const regime = regimeDi(p.regime);
    const forfettario = !ivaArray(p.iva).some(r => r > 0) && regime === 'forfettario';
    const regimeIgnoto = !ivaArray(p.iva).some(r => r > 0) && regime !== 'forfettario' && regime !== 'ordinario';
    const datiOk = datiAttivita.nome && datiAttivita.piva;
    const stato = p.stato === 'bozza' ? 'Bozza: non l’hai ancora mandato'
      : p.esito ? `Mandato · <b class="${p.esito === 'accettato' ? 'si' : 'no'}">${p.esito === 'accettato' ? 'accettato' : 'rifiutato'}</b>` : `Mandato${p.inviatoIl ? ' il ' + dataBreve(p.inviatoIl) : ''} · <b class="aspetta">aspetta risposta</b>`;
    corpo.innerHTML = `
      <button class="prev-torna" onclick="_prevVista='lista';disegnaPreventivi()">${iconaLinea('indietro')}Preventivi</button>
      <h2 class="pv-titolo">Preventivo N° ${sicuro(p.numero)}</h2>
      <p class="pv-stato">${stato}</p>
      ${!datiOk ? `<p class="pv-consiglio">Sul foglio mancano il tuo nome e la P.IVA: aggiungili in Profilo › La tua attività.</p>` : ''}
      ${regimeIgnoto ? `<p class="pv-consiglio">Sul foglio non c’è scritto se l’IVA c’è o no: scegli il regime in Profilo › La tua attività.</p>` : ''}
      <label class="pv-campo"><span>Cliente</span><input id="prev-cliente-input" value="${sicuro(p.clienteNome || '')}" placeholder="Nome del cliente" autocomplete="off"></label>
      <div class="prev-doc">
        <div class="prev-doc-header${logoSulPreventivo() ? ' con-logo' : ''}">
          ${logoSulPreventivo() ? `<img class="prev-doc-logo${datiAttivita.logoForma === 'largo' ? ' largo' : ''}" src="${sicuro(datiAttivita.logo)}" alt="">` : ''}<div class="prev-doc-testa">
          <div class="prev-doc-azienda">${sicuro(datiAttivita.nome || 'La tua attività')}</div>
          <div class="prev-doc-info">${[datiAttivita.piva ? `P.IVA ${sicuro(datiAttivita.piva)}` : '', datiAttivita.telefono ? sicuro(datiAttivita.telefono) : '', datiAttivita.email ? sicuro(datiAttivita.email) : ''].filter(Boolean).join(' · ')}</div>
          ${datiAttivita.indirizzo ? `<div class="prev-doc-info">${sicuro(datiAttivita.indirizzo)}</div>` : ''}
        </div></div>
        <div class="prev-doc-titolo">PREVENTIVO N° ${sicuro(p.numero)}</div>
        <div class="prev-doc-data">${new Date(p.data + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}${p.validita ? ` · Valido per ${sicuro(p.validita)} giorni` : ''}</div>
        <div class="prev-doc-cliente">
          <div>Cliente: <b>${sicuro(p.clienteNome || '')}</b></div>
          ${p.clienteIndirizzo ? `<div class="prev-doc-indirizzo">${sicuro(p.clienteIndirizzo)}</div>` : ''}
        </div>
        <table class="prev-doc-voci">
          <thead><tr><th>Descrizione</th><th>Importo</th></tr></thead>
          <tbody>${p.voci.map(v => `<tr><td>${sicuro(maiuscola(v.descrizione))}</td><td>${euro(v.importo)}</td></tr>`).join('')}</tbody>
        </table>
        ${bd.length ? `<div class="prev-doc-tot-riga"><span>Imponibile</span><span>${euro(p.totale)}</span></div>
        ${bd.map(r => `<div class="prev-doc-tot-riga"><span>IVA ${r.perc}%${bd.length>1?` (su ${euro(r.imponibile)})`:''}  </span><span>${euro(r.iva)}</span></div>`).join('')}` : ''}
        ${bolloDoc ? `<div class="prev-doc-tot-riga"><span>Lavori</span><span>${euro(p.totale)}</span></div><div class="prev-doc-tot-riga"><span>Imposta di bollo</span><span>${euro(bolloDoc)}</span></div>` : ''}
        <div class="prev-doc-tot-riga prev-doc-tot-finale"><span>Totale</span><span>${euro(totaleFinale)}</span></div>
        ${forfettario ? `<div class="prev-doc-forfettario">Operazione in regime forfettario ai sensi dell'art. 1, cc. 54-89, L. 190/2014 – esente IVA</div>` : ''}
        ${(p.note || p.condPagamento || p.inizioLavori) ? `<div class="prev-doc-note">${[
          p.note ? `Note: ${sicuro(p.note)}` : '',
          p.condPagamento ? `Pagamento: ${sicuro(p.condPagamento)}` : '',
          p.inizioLavori ? `Tempi: ${sicuro(p.inizioLavori)}` : '',
        ].filter(Boolean).join('<br>')}</div>` : ''}
        ${pianoGratis() ? '<div class="prev-doc-fatto-con">Fatto con Dimmelo · dimmelo.app</div>' : ''}
      </div>
      <div class="pv-azioni">
        <button type="button" class="salva pv-wa" onclick="condividiPrevWhatsApp(${idPrevJs(p)})">${p.stato === 'bozza' ? 'Manda su WhatsApp' : 'Rimanda su WhatsApp'}</button>
        <div class="pv-tre">
        <button type="button" class="pv-r" id="prev-scarica" onclick="scaricaPdfPrev(${idPrevJs(p)})">${IC_PV.scarica}<span>PDF</span></button>
        <button type="button" class="pv-r" onclick="stampaPrev(${idPrevJs(p)})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE['stampa']}</svg><span>Stampa</span></button>
        <button type="button" class="pv-r" onclick="modificaPrev(${idPrevJs(p)})">${IC_PV.matita}<span>Modifica</span><small>voci e prezzi</small></button>
        </div>
      </div>
      ${p.stato === 'inviato' ? `<div class="pv-gruppo"><h3>Il cliente ha risposto?</h3><div class="segmenti pv-segm" role="radiogroup">${[['', 'Non ancora'], ['accettato', 'Accettato'], ['rifiutato', 'Rifiutato']].map(([v, t]) => `<button type="button" class="${(p.esito || '') === v ? 'attivo' : ''}" role="radio" aria-checked="${(p.esito || '') === v}" onclick="segnaEsitoPrev(${idPrevJs(p)}, ${v ? `'${v}'` : 'null'})">${t}</button>`).join('')}</div></div>` : ''}
      <button type="button" class="pericolo pv-elimina" id="prev-elimina">${iconaLinea('cestino')}Elimina preventivo <small>· tieni premuto</small></button>`;
    $('prev-cliente-input').onchange = e => {
      const idx = preventivi.findIndex(x => x.id === _prevCompletoId);
      if (idx >= 0) { preventivi[idx].clienteNome = e.target.value.trim(); dbSalva(); disegnaPreventivi(); }
    };
    tieniPremutoPer($('prev-elimina'), () => { _prevVista = 'lista'; eliminaPrev(p.id); window.scrollTo(0, 0); });
    return;
  }

  if (_prevVista === 'nuovo') { _prevVista = 'lista'; } // non esiste più, vai alla lista

  if (_prevVista === 'anteprima') {
    const tot = prevTotale(_prevBozzaVoci);
    const _bd0 = ivaBreakdown(_prevBozzaVoci, datiAttivita.iva);
    const ivaImporto = _bd0.reduce((s,r)=>s+r.iva,0) + bolloDi(_prevBozzaVoci, datiAttivita.iva);
    const _bollo0 = bolloDi(_prevBozzaVoci, datiAttivita.iva);
    const spunta = (k, attivo, nome, sotto) => `<button type="button" class="pv-spunta${attivo ? ' si' : ''}${_prevSpuntaOra === k ? ' ora' : ''}" id="prev-${k}-check" aria-pressed="${attivo}">${CF_PREV}<span>${nome}<small>${sotto}</small></span></button>`;
    corpo.innerHTML = `
      <button class="prev-torna" onclick="tornaIndietroConBozza()">${iconaLinea('indietro')}Preventivi</button>
      <h2 class="pv-titolo">${_prevEditId !== null ? 'Modifica preventivo' : 'Nuovo preventivo'}</h2>
      <div class="pv-campo prev-cerca-cliente inbox-cerca-cliente"><span>Cliente</span>
        <input id="prev-cli-input" value="${sicuro(_prevBozzaCliente)}" placeholder="Cerca o scrivi un nome nuovo" autocomplete="off"
          oninput="_prevBozzaCliente=this.value.trim();cercaClientePrev(this)" onfocus="cercaClientePrev(this)">
        <div class="inbox-cerca-risultati" id="prev-cli-lista" hidden></div>
      </div>
      <label class="pv-campo"><span>Indirizzo <small>· facoltativo</small></span><input id="prev-ind-input" value="${sicuro(_prevBozzaIndirizzo)}" placeholder="Es. Via Roma 12"
          oninput="_prevBozzaIndirizzo=this.value.trim()"></label>
      <div class="pv-gruppo"><h3>Voci</h3>
        <div class="prev-ant-voci" id="prev-ant-voci"></div>
        <div class="prev-ant-azioni">
          <button type="button" class="prev-aggiungi" onclick="prevAggiungiVoce()">${iconaLinea('piu')}Aggiungi voce</button>
          <button type="button" class="prev-mic-btn" id="prev-mic-btn" onclick="avviaMicPrev()" title="Cambia le voci a voce">${SVG_MIC}</button>
        </div>
      </div>
      <div class="prev-tot-riga">
        <span>${_bollo0 ? 'Totale con bollo 2 €' : !_bd0.length ? 'Totale' : _bd0.length===1 ? `Totale con IVA ${_bd0[0].perc}%` : 'Totale IVA inclusa'}</span>
        <b>${euro(tot + ivaImporto)}</b>
      </div>
      ${_prevBozzaNote ? `<p class="pv-consiglio">${sicuro(_prevBozzaNote)}</p>` : ''}
      <div class="prev-validita-riga">
        <span>Offerta valida per</span>
        <span class="pv-comandi"><button type="button" id="prev-validita-meno" aria-label="Meno giorni">−</button><output id="prev-validita-num">${_prevBozzaValidita} giorni</output><button type="button" id="prev-validita-piu" aria-label="Più giorni">+</button></span>
      </div>
      <div class="pv-gruppo"><h3>Da scrivere sul preventivo</h3>
        ${spunta('condpag', _prevBozzaCondPag !== null, 'Pagamento', 'come e quando ti paga')}
        ${_prevBozzaCondPag !== null ? `<label class="pv-campo pv-sotto"><input id="prev-condpag-txt" value="${sicuro(_prevBozzaCondPag)}" placeholder="Es. contanti, bonifico, 30% di acconto" aria-label="Pagamento"></label>` : ''}
        ${spunta('inizio', _prevBozzaInizio !== null, 'Tempi dei lavori', 'quando inizi e quanto ci metti')}
        ${_prevBozzaInizio !== null ? `<label class="pv-campo pv-sotto"><input id="prev-inizio-txt" value="${sicuro(_prevBozzaInizio)}" placeholder="Es. inizio entro 7 giorni, 2 giorni di lavoro" aria-label="Tempi dei lavori"></label>` : ''}
      </div>
      <div class="prev-azioni-ant">
        <button type="button" class="prev-stampa" onclick="salvaPrevESaltiAPDF()">Salva e scarica PDF</button>
        <button type="button" class="pericolo prev-annulla" id="prev-scarta">${iconaLinea('cestino')}Scarta il preventivo <small>· tieni premuto</small></button>
      </div>`;
    disegnaPrevVoci();
    $('prev-cli-input')?.addEventListener('blur', () => { setTimeout(() => { const r = $('prev-cli-lista'); if (r) r.hidden = true; }, 200); });
    const validi = d => { _prevBozzaValidita = Math.min(365, Math.max(5, _prevBozzaValidita + d)); $('prev-validita-num').textContent = `${_prevBozzaValidita} giorni`; };
    $('prev-validita-meno').onclick = () => validi(-5); $('prev-validita-piu').onclick = () => validi(5);
    const tocca = (k, leggi, scrivi) => { $(`prev-${k}-check`).onclick = () => { scrivi(leggi() === null ? '' : null); _prevSpuntaOra = leggi() !== null ? k : ''; disegnaPreventivi(); _prevSpuntaOra = ''; if (leggi() !== null) $(`prev-${k}-txt`)?.focus(); }; };
    tocca('condpag', () => _prevBozzaCondPag, v => { _prevBozzaCondPag = v; });
    tocca('inizio', () => _prevBozzaInizio, v => { _prevBozzaInizio = v; });
    $('prev-condpag-txt')?.addEventListener('input', e => { _prevBozzaCondPag = e.target.value; });
    $('prev-inizio-txt')?.addEventListener('input', e => { _prevBozzaInizio = e.target.value; });
    tieniPremutoPer($('prev-scarta'), () => { scartaPrev(); window.scrollTo(0, 0); avvisa('Preventivo eliminato'); }, 'Tieni premuto per scartarlo');
    return;
  }

  // Prima volta (3/12): solo l'invito a impostare i prezzi, con "Salta per ora". Niente casella né elenco.
  if (prevDati === null && !_prevSkipped) {
    corpo.innerHTML = `
      <div class="prev-benvenuto">
        <h2>Preventivi con i tuoi prezzi, in un minuto</h2>
        <p>Dimmi il lavoro a voce, l'assistente prepara il preventivo. Prima però deve sapere quanto chiedi tu.</p>
        <ol class="prev-benv-passi">
          <li><b>Imposti i tuoi prezzi</b><small>11 domande, circa 3 minuti</small></li>
          <li><b>Dici il lavoro</b><small>«Taglio prato da Bianchi, 500 metri»</small></li>
          <li><b>Controlli e lo mandi</b><small>PDF o WhatsApp</small></li>
        </ol>
        <button class="salva" onclick="apriPrevForm()">Imposta i prezzi</button>
        <button class="prev-salta" onclick="saltaPrevIntro()">Salta per ora</button>
      </div>`;
    return;
  }

  // Vista lista. Il nuovo preventivo si fa con Parla, il tasto grande in basso (scelta A, 3/12), o con "Scrivi il preventivo"
  const scrivi = `<button type="button" class="pv-scrivi" onclick="cambiaModoAI('prev', true)">${IC_PV.matita}Scrivi il preventivo</button>`;
  if (!preventivi.length) {
    corpo.innerHTML = `
      <div class="vuoto-dire prev-vuoto"><b>Nessun preventivo</b><p class="prev-vuoto-come">Tocca <b>Parla</b> qui sotto e descrivi il lavoro: l’assistente lo prepara coi tuoi prezzi.</p>${esempioDaDire('Preventivo per Bianchi: potatura di 20 metri di siepe', 'ai-mic')}</div>${scrivi}`;
    return;
  }

  const L = preventivi.slice().reverse();
  const bozze = L.filter(p => p.stato === 'bozza'), aspetta = L.filter(p => p.stato !== 'bozza' && !p.esito),
    si = L.filter(p => p.esito === 'accettato'), no = L.filter(p => p.esito === 'rifiutato');
  const gruppo = (t, righe) => righe.length ? `<div class="pv-gruppo"><h3>${t}</h3>${righe.map(rigaPrev).join('')}</div>` : '';
  // (19/12, prova prove/conti-preventivi-nuovo) In cima la carta con la linea che sfuma: quanto aspetta risposta
  const anno = String(OGGI.getFullYear());
  const mandatiAnno = L.filter(p => p.stato !== 'bozza' && String(p.data || '').startsWith(anno));
  const accAnno = mandatiAnno.filter(p => p.esito === 'accettato').length;
  const suAnno = mandatiAnno.length ? `quest’anno accettati ${accAnno} su ${mandatiAnno.length}` : '';
  const carta = aspetta.length
    ? `<div class="pv-carta"><small>Aspettano risposta</small><b>${euro(Math.round(aspetta.reduce((t, p) => t + totPrev(p), 0)))}</b><p>${aspetta.length === 1 ? '1 preventivo' : aspetta.length + ' preventivi'}${suAnno ? ' · ' + suAnno : ''}</p></div>`
    : mandatiAnno.length ? `<div class="pv-carta"><small>Quest’anno accettati</small><b>${accAnno} su ${mandatiAnno.length}</b><p>Nessun preventivo aspetta risposta</p></div>`
    : `<p class="pv-sotto">${preventivi.length} preventiv${preventivi.length === 1 ? 'o' : 'i'}${bozze.length ? ` · <b>${bozze.length} da mandare</b>` : ''}</p>`;
  const decisi = L.filter(p => p.esito);
  const valDecisi = [si.length ? (si.length === 1 ? '1 accettato' : si.length + ' accettati') : '', no.length ? (no.length === 1 ? '1 rifiutato' : no.length + ' rifiutati') : ''].filter(Boolean).join(' · ');
  const tendinaDecisi = decisi.length ? `<div class="pr-voce pv-decisi${_prevDecisiAperti ? ' aperta' : ''}"><button type="button" class="pr-riga" aria-expanded="${_prevDecisiAperti}" onclick="_prevDecisiAperti=!_prevDecisiAperti;disegnaPreventivi()"><span class="pr-nome">Già decisi</span><span class="pr-valore">${valDecisi}</span>${FRECCIA_RIGA}</button>${_prevDecisiAperti ? `<div class="pr-tendina">${decisi.map(rigaPrev).join('')}</div>` : ''}</div>` : '';
  corpo.innerHTML = `
    ${carta}
    ${scrivi}
    ${preventivi.length < 3 ? '<p class="pv-consiglio">Tocca <b>Parla</b> e descrivi il lavoro. Tieni premuto un preventivo per mandarlo o cambiarlo.</p>' : ''}
    ${gruppo('Aspettano risposta', aspetta)}
    ${gruppo('Bozze', bozze)}
    ${tendinaDecisi}`;
}

// (6/12) Il cliente ha detto sì o no: serve al report avanzato. Toccando l'etichetta si toglie (con Annulla).
function segnaEsitoPrev(id, esito) {
  const p = preventivi.find(x => x.id === id); if (!p) return;
  const prima = { esito: p.esito, esitoIl: p.esitoIl };
  if (esito) { p.esito = esito; p.esitoIl = tra(0); p.stato = 'inviato'; } else { delete p.esito; delete p.esitoIl; }
  dbSalva(); disegnaPreventivi();
  avvisa(esito ? `Segnato: ${esito}` : 'Risposta tolta', { etichetta: 'Annulla', fai: () => {
    if (prima.esito) Object.assign(p, prima); else { delete p.esito; delete p.esitoIl; }
    dbSalva(); disegnaPreventivi();
  } });
}

(async () => {
  await ARCHIVIO.apri();
  const letto = await dbCarica();
  // (21/12, dati al sicuro) Dati non letti: ci si ferma qui. Niente segnaPronto: così nessun salvataggio può coprire i dati veri.
  if (letto && letto.ok === false) { const av = document.getElementById('apertura'); if (av) av.remove(); datiNonLetti(letto); return; }
  if (letto && letto.senzaArchivio) strisciaNonSalva('Questo telefono non lascia salvare i dati: quello che scrivi si perde quando chiudi.', false);
  ARCHIVIO.copiaDiPrima().then(c => {   // i dati messi da parte all'ultimo ripristino: restano 30 giorni
    if (c && Date.now() - new Date(c.quando) > 30 * 86400000) return ARCHIVIO.buttaPrima();
    primaDelRipristino = c ? String(c.quando).slice(0, 10) : '';
  }).catch(() => {});
  if (aggiornaCondominiSemestrali() | aggiornaTipoAzienda()) await dbSalva();   // | e non ||: tutti e due gli aggiornamenti devono girare
  ARCHIVIO.segnaPronto();
  if (typeof soloLettura === 'function' && soloLettura()) dbSalva();   // (31/12, collaudo) in sola lettura: si fotografa com'è adesso, per riconoscere poi una modifica vera
  if (typeof rinfrescaEntra === 'function') rinfrescaEntra();
  // (21/12) i preventivi già fatti tengono il regime che avevano (vedi regimeDi): quelli di prima del 21/12 prendono quello di adesso
  // (fiscoAttivo sta in 20, che si carica dopo: si aspetta che la pagina sia tutta caricata)
  { const fissa = () => { if (typeof fiscoAttivo !== 'function') return; const reg = fiscoAttivo().regime || ''; let cambiati = 0; for (const p of preventivi) if (p && p.regime === undefined) { p.regime = reg; cambiati++; } if (cambiati) dbSalva(); };
    if (document.readyState === 'complete') fissa(); else addEventListener('load', fissa); }
  tutto();
  if (letto && letto.sistemati && letto.sistemati.length) { dbSalva(); setTimeout(() => avvisa('Alcuni dati erano rovinati: li ho sistemati. Quelli di prima sono da parte.'), 1500); }
  // Auto-resize textarea barra preventivi
  const barTxt = $('prev-bar-txt');
  if (barTxt) barTxt.addEventListener('input', () => { barTxt.style.height = 'auto'; barTxt.style.height = barTxt.scrollHeight + 'px'; });
  aggiornaBadge(); aggiornaBadgeNote(); // numeri dell'inbox e delle note ricaricati dal telefono
  if (zonaScelta) caricaMeteo();        // previsioni della tua zona (all'avvio erano partite con quella di prova)
  controllaCronometro(); disegnaAvvisiHome(); segnaAccesso();   // cronometro dimenticato acceso? prima controllo, poi segno l'accesso
  if (typeof riprendiFrasiInSospeso === 'function') riprendiFrasiInSospeso();   // (7/12) frasi rimaste a metà: in "Da controllare"
})();
