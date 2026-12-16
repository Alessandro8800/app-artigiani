// Parte 07 di 11: clienti
// Qui dentro: Elenco clienti, rubrica del telefono, solleciti, pagamenti e scheda cliente.

// ======== COMUNI E TELEFONI ========
function disegnaComuni() {
  const pezzi = pezziCosa().map(normalizza);
  const principali = lavoriPrincipali();
  const altri = LAVORI_COMUNI.filter(l => !principali.includes(l));
  const chipHtml = l => {
    const lungo = l.length > 11, attivo = pezzi.includes(normalizza(l));
    return `<button type="button" class="chip${attivo ? ' attivo' : ''}${lungo ? ' scorri' : ''}" data-l="${sicuro(l)}"><span class="cht">${sicuro(l)}</span></button>`;
  };
  const espandiBtn = altri.length
    ? `<button type="button" class="chip chip-espandi${_comuniEspansi ? ' aperto' : ''}" id="f-comuni-espandi" aria-label="${_comuniEspansi ? 'Comprimi' : 'Mostra tutti'}">···</button>`
    : '';
  $('f-comuni').innerHTML =
    principali.map(chipHtml).join('') + espandiBtn +
    (_comuniEspansi && altri.length ? `<div class="comuni-extra">${altri.map(chipHtml).join('')}</div>` : '');
  $('f-comuni').querySelectorAll('.chip[data-l]').forEach(b => {
    b.onclick = e => {
      e.preventDefault();
      const l = b.dataset.l, pezzi = pezziCosa();
      const i = pezzi.findIndex(p => normalizza(p) === normalizza(l));
      if (i >= 0) pezzi.splice(i, 1); else pezzi.push(pezzi.length ? l.toLowerCase() : l);
      $('f-cosa').value = pezzi.join(', ');
      if ($('f-cosa').value) $('f-cosa').value = maiuscola($('f-cosa').value);
      disegnaComuni();
    };
  });
  const eb = $('f-comuni-espandi');
  if (eb) eb.onclick = () => { _comuniEspansi = !_comuniEspansi; disegnaComuni(); };
}
$('f-cosa').addEventListener('input', disegnaComuni);
function aggiornaPlusTel() {
  const wrap = $('f-tel-wrap');
  const righe = wrap.querySelectorAll('.tel-riga');
  const max = righe.length >= 3;
  righe.forEach((riga, i) => {
    let btn = riga.querySelector('.tel-piu');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'tel-piu'; btn.textContent = '+';
      btn.onclick = () => { const r = aggiungiTelInput(); if (r) r.focus(); };
      riga.appendChild(btn);
    }
    btn.hidden = max || i < righe.length - 1;
  });
}
function aggiungiTelInput() {
  const wrap = $('f-tel-wrap');
  if (wrap.querySelectorAll('.tel-riga').length >= 3) return null;
  const riga = document.createElement('div');
  riga.className = 'tel-riga';
  const inp = document.createElement('input');
  inp.type = 'text'; inp.inputMode = 'tel'; inp.autocomplete = 'off';
  inp.placeholder = 'Es. 333 123 4567';
  riga.appendChild(inp);
  wrap.appendChild(riga);
  aggiornaPlusTel();
  return inp;
}
function leggiTelefoni() {
  return Array.from($('f-tel-wrap').querySelectorAll('.tel-riga input'))
    .map(i => i.value.trim()).filter(Boolean).join('\n');
}
$('f-tel-add').onclick = () => { const r = aggiungiTelInput(); if (r) r.focus(); };
aggiornaPlusTel();
$('f-salva').onclick = salva;
$('f-chiudi').onclick = chiudiFoglio;
$('foglio').addEventListener('click', e => { if (e.target === $('foglio')) chiudiFoglio(); });

// ---- Sezione Clienti ----
// Un cliente "deve" i lavori fatti e non pagati. Il ritardo si conta dal lavoro non pagato più vecchio.
// (13/12) Rimesso l'ordine di chi ti deve (era stato tolto il 2/12 nel ritocco della pagina): si ricorda la scelta
// (13/12, scelta del titolare) Si sceglie dall'icona dei filtri a destra di "Da sollecitare", come nelle altre app
const ORDINI_CLIENTI = { 'ritardo-desc': 'In ritardo da più tempo', 'ritardo-asc': 'In ritardo da meno tempo', 'importo-desc': 'Devono più soldi', 'importo-asc': 'Devono meno soldi' };
const ICONA_FILTRI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
function apriMenuOrdine(btn) {
  chiudiMenuOrdine();
  const r = btn.getBoundingClientRect(), m = document.createElement('div');
  m.className = 'c-filtro-menu'; m.id = 'c-filtro-menu'; m.setAttribute('role', 'menu');
  m.style.top = Math.round(r.bottom + 6) + 'px'; m.style.right = Math.round(innerWidth - r.right) + 'px';
  m.innerHTML = '<b>Ordina chi ti deve</b>' + Object.entries(ORDINI_CLIENTI).map(([k, n]) =>
    `<button type="button" role="menuitemradio" aria-checked="${k === cFiltro}" data-k="${k}"${k === cFiltro ? ' class="si"' : ''}><span>${n}</span>${k === cFiltro ? iconaLinea('ok') : ''}</button>`).join('');
  m.onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    cFiltro = b.dataset.k; try { localStorage.setItem('clienti-ordine', cFiltro); } catch (err) {}
    vibra(); chiudiMenuOrdine(); disegnaClienti();
  };
  document.body.appendChild(m); btn.setAttribute('aria-expanded', 'true');
  setTimeout(() => { document.addEventListener('pointerdown', _fuoriMenuOrdine, true); addEventListener('scroll', chiudiMenuOrdine, { capture: true, once: true }); }, 0);
}
function _fuoriMenuOrdine(e) { if (!e.target.closest('#c-filtro-menu, #c-filtro')) chiudiMenuOrdine(); }
function chiudiMenuOrdine() {
  $('c-filtro-menu')?.remove(); $('c-filtro')?.setAttribute('aria-expanded', 'false');
  document.removeEventListener('pointerdown', _fuoriMenuOrdine, true);
}
let cFiltro = (() => { try { const v = localStorage.getItem('clienti-ordine'); return ORDINI_CLIENTI[v] ? v : 'ritardo-desc'; } catch (e) { return 'ritardo-desc'; } })();
// ======== ELENCO CLIENTI ========
function disegnaClienti() {
  const t = normalizza($('c-cerca').value);
  const tutti = clientiConosciuti().map(c => {
    const k = conto(c.nome);
    const fatti = lavori.filter(l => l.nome === c.nome && l.fatto).map(l => l.data).sort();
    return { ...c, dovuto: k.dovuto, lavori: k.daPagare.length, giorni: k.giorni, rit: etichettaRitardo(k), k, ultimo: fatti[fatti.length - 1] || '' };
  });
  const sortCli = arr => { switch(cFiltro) { case 'ritardo-asc': return [...arr].sort((a,b)=>a.giorni-b.giorni||a.dovuto-b.dovuto); case 'importo-desc': return [...arr].sort((a,b)=>b.dovuto-a.dovuto); case 'importo-asc': return [...arr].sort((a,b)=>a.dovuto-b.dovuto); default: return [...arr].sort((a,b)=>b.giorni-a.giorni||b.dovuto-a.dovuto); } };
  const devono = sortCli(tutti.filter(c => c.dovuto > 0));
  const saldati = tutti.filter(c => c.dovuto === 0).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const totale = devono.reduce((s, c) => s + c.dovuto, 0);

  contaNumero($('c-totale'), 'clienti-totale', totale);   // dopo un "Pagato" il numero scende contando
  // "In ritardo" = chi ha l'etichetta arancione o rossa (non tutti quelli che devono)
  const PLURALI_TIPO = { Privato: 'Privati', Condominio: 'Condomini', Azienda: 'Aziende' };
  const cpt = $('c-per-tipo');
  if (cpt) cpt.innerHTML = [...TIPI, ...new Set(devono.map(c => c.tipo).filter(t => !TIPI.includes(t)))]
    .map(tp => [tp, devono.filter(c => (c.tipo || TIPI[0]) === tp).reduce((x, c) => x + c.dovuto, 0)])
    .filter(([, v]) => v > 0)
    .map(([tp, v]) => `<span class="chip-tipo"><b>${sicuro(PLURALI_TIPO[tp] || tp)}</b> ${euro(v)}</span>`).join('');

  const filtro = c => !t || normalizza(c.nome).includes(t) || normalizza(c.dove || '').includes(t);
  const d = devono.filter(filtro), r = saldati.filter(filtro);
  const ultimo = s => s ? 'ultimo lavoro ' + new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(daIso(s)) : 'nessun lavoro fatto';

  // Dentro ogni parte, i clienti sono divisi per tipo: prima i privati, poi condomini, poi fabbriche
  const PLURALI = { Privato: 'Privati', Condominio: 'Condomini', Azienda: 'Aziende' };
  const plurale = t => PLURALI[t] || t;   // tipi nuovi: si usa il nome così com'è
  // I clienti con un tipo che non è nell'elenco (es. arrivato dalla voce) vanno in "Altri", così non spariscono
  const perTipo = (elenco, riga, contenitore) => [...TIPI, null].map(tp => {
    const g = tp ? elenco.filter(c => c.tipo === tp) : elenco.filter(c => !TIPI.includes(c.tipo));
    return g.length ? `<div class="gruppo-tipo"><span>${tp ? plurale(tp) : 'Altri tipi'}</span><span>${g.length}</span></div>${contenitore(g.map(riga).join(''))}` : '';
  }).join('');
  // Tondo con le iniziali del cliente (bordo del suo colore, se ne ha uno)
  const tondo = c => { const cl = coloreCli(c); return `<span class="iniziali"${cl ? ` style="--c:${cl}"` : ''} aria-hidden="true">${sicuro(iniziali(c.nome))}</span>`; };
  const rigaDeve = c => `<div class="cliente" data-nome="${sicuro(c.nome)}">
      ${tondo(c)}
      <button class="apri" data-nome="${sicuro(c.nome)}">
        <span class="nome">${sicuro(c.nome)}</span>
        <span class="info"><span class="rit-testo${c.rit.classe}">${c.rit.testo}</span> · ${c.lavori === 1 ? '1 lavoro' : `${c.lavori} lavori`}</span>
        <span class="soldi"><strong>${euro(c.dovuto)}</strong></span>
      </button>
      <button class="spunta" aria-label="Segna come pagato tutto quello che deve ${sicuro(c.nome)}">
        <svg class="anelli" viewBox="0 0 62 62"><circle class="anello-base" cx="31" cy="31" r="28"/><circle class="anello" cx="31" cy="31" r="28" pathLength="100"/></svg>
        <svg class="segno-svg" width="24" height="24" viewBox="0 0 24 24"><path class="segno" d="M5 12.5l4.5 4.5L19 7.5" pathLength="100"/></svg>
        <small>Pagato</small>
      </button>
    </div>`;
  const rigaSaldato = c => `<button class="apri" data-nome="${sicuro(c.nome)}">${tondo(c)}<span class="nome">${sicuro(c.nome)}</span>${c.ultimo ? `<small>${ultimo(c.ultimo)}</small>` : ''}</button>`;
  // (4/12) Chi non ha ancora un lavoro fatto non è "tutto pagato": è un cliente e basta, in fondo sotto "Altri clienti"
  const pagati = r.filter(c => c.ultimo), altri = r.filter(c => !c.ultimo);

  const sollecitare = d.filter(c => c.rit.classe), inRegola = d.filter(c => !c.rit.classe);
  // L'icona dei filtri sta sul primo titolo di chi ti deve; colorata se l'ordine non è quello di partenza
  const tastoFiltri = d.length > 1 ? `<button type="button" class="c-filtro${cFiltro !== 'ritardo-desc' ? ' attivo' : ''}" id="c-filtro" aria-haspopup="menu" aria-expanded="false" aria-label="Ordina chi ti deve. Adesso: ${ORDINI_CLIENTI[cFiltro]}">${ICONA_FILTRI}</button>` : '';
  $('c-elenco').innerHTML =
    (sollecitare.length ? `<div class="c-titolo"><h2>Da sollecitare</h2>${tastoFiltri}</div>
      <div class="lista">${sollecitare.map(rigaDeve).join('')}</div>` : '')   // (13/12) un elenco solo, nell'ordine scelto (non diviso per tipo)
    + (inRegola.length ? `<div class="c-titolo"><h2>In regola</h2><span class="c-titolo-destra">${inRegola.length}${sollecitare.length ? '' : tastoFiltri}</span></div>
      <div class="lista">${inRegola.map(rigaDeve).join('')}</div>` : '')
    + (pagati.length ? `<div class="c-titolo"><h2>Tutto pagato</h2><span>${pagati.length}</span></div>
      ${perTipo(pagati, rigaSaldato, x => `<div class="in-regola">${x}</div>`)}` : '')
    + (altri.length ? `<div class="c-titolo"><h2>Altri clienti</h2><span>${altri.length}</span></div>
      ${perTipo(altri, rigaSaldato, x => `<div class="in-regola">${x}</div>`)}` : '')
    + (!d.length && !r.length ? `<div class="vuoto" style="margin-top:16px">${$('c-cerca').value.trim()
        ? `Nessun cliente trovato con «${sicuro($('c-cerca').value)}»`
        : 'Ancora nessun cliente. Aggiungilo con "Nuovo", a voce o dalla rubrica.'}</div>` : '');

  chiudiMenuOrdine();
  if ($('c-filtro')) $('c-filtro').onclick = e => { e.stopPropagation(); $('c-filtro-menu') ? chiudiMenuOrdine() : apriMenuOrdine(e.currentTarget); };
  $('c-elenco').querySelectorAll('.apri').forEach(b => {
    b.onclick = () => apriScheda(b.dataset.nome);
  });
  $('c-elenco').querySelectorAll('.cliente .spunta').forEach(b => { b.onclick = () => segnaPagato(b.closest('.cliente')); });
}

// Le iniziali di un nome: "Luca Bassi" → "LB", "Sig. Rossi" → "R", "Villa Verdi" → "VV"
function iniziali(nome) {
  const parole = String(nome || '').split(/\s+/).filter(p => p && !/^(sig|sig\.ra|sigra|dott|dr|ing)\.?$/i.test(p));
  const lettere = parole.slice(0, 2).map(p => p.replace(/[^\p{L}\p{N}]/gu, '')[0] || '').join('').toUpperCase();
  return lettere || '?';
}


// Rubrica clienti (bottom sheet A-Z)
// ======== RUBRICA (contatti del telefono) ========
function apriRubrica() {
  const inp = $('rubrica-search');
  if (inp) inp.value = '';
  disegnaRubrica('');
  $('rubrica').hidden = false;
  document.body.classList.add('bloccato');
}
function chiudiRubrica() { $('rubrica').hidden = true; document.body.classList.remove('bloccato'); }
function filtraRubrica(q) { disegnaRubrica(q); }

function disegnaRubrica(filtroQ = '') {
  const ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const q = normalizza(filtroQ);
  const fonte = clientiConosciuti().sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const tutti = q ? fonte.filter(c => normalizza(c.nome).includes(q) || normalizza(c.dove || '').includes(q)) : fonte;
  const letterePresenti = new Set(tutti.map(c => normalizza(c.nome[0] || '').toUpperCase()));

  // Indice alfabetico: tutte le 26 lettere, disabilitate se non ci sono clienti
  const lista = $('rubrica-lista');
  $('rubrica-alfa').innerHTML = ALFA.map(l =>
    `<button ${!letterePresenti.has(l) ? 'disabled' : `onclick="(function(){var el=document.getElementById('rs-${l}');if(el)el.scrollIntoView({behavior:'smooth'})})()"`}>${l}</button>`
  ).join('');

  // Lista clienti raggruppata per lettera
  let html = '';
  for (const l of ALFA) {
    const gr = tutti.filter(c => normalizza(c.nome[0] || '').toUpperCase() === l);
    if (!gr.length) continue;
    html += `<div class="rubrica-sez" id="rs-${l}">${l}</div>`;
    html += `<div class="in-regola">${gr.map(c => { const cl = coloreCli(c); return `<button class="apri" data-nome="${sicuro(c.nome)}"><span class="nome">${cl ? `<span class="punto" style="--c:${cl}"></span>` : ''}${sicuro(c.nome)}</span></button>`; }).join('')}</div>`;
  }
  if (!tutti.length) html = `<div class="vuoto" style="padding-top:24px">${q ? `Nessun cliente trovato per «${sicuro(filtroQ)}»` : 'Nessun cliente ancora.'}</div>`;
  lista.innerHTML = html;
  lista.querySelectorAll('.apri').forEach(b => { b.onclick = () => { chiudiRubrica(); apriScheda(b.dataset.nome); }; });
}

// Mic dalla pagina Clienti: stesso percorso AI degli altri
document.addEventListener('DOMContentLoaded', () => {
  const cb = $('c-btn-mic');
  if (cb) cb.onclick = () => avviaMicrofono('clienti');
});

// ======== SOLLECITI (16/12, scelta del titolare) ========
// Una scaletta sola, in Profilo › Ritardo nei pagamenti: 1° messaggio (arancione), 2° messaggio, telefonata (rosso).
// Testi col "Lei", come un professionista (ricerca su modelli italiani: saluto, chi sei, il lavoro con la data, la cifra,
// la richiesta, "resto a disposizione", saluti). Dopo la telefonata, nella scheda c'è anche l'ultimo avviso.
let firma = '';
const MESSAGGI_DEFAULT = [
  { id: 'primo', nome: '1° messaggio', testo: 'Buongiorno {nome}, sono {firma}. La contatto per {lavoro}: le ricordo che il saldo di {importo} risulta ancora da pagare. Se ha già provveduto, non tenga conto di questo messaggio. Resto a disposizione per qualsiasi chiarimento. Cordiali saluti.' },
  { id: 'secondo', nome: '2° messaggio', testo: 'Buongiorno {nome}, faccio seguito al mio messaggio del {inviato} per {lavoro}. Il saldo di {importo} non risulta ancora pagato: le chiedo cortesemente di provvedere entro {scadenza}. Se ci fosse qualche difficoltà mi contatti pure, troveremo una soluzione. Cordiali saluti, {firma}' },
  { id: 'ultimo', nome: 'Ultimo avviso', testo: 'Gentile {nome}, nonostante i precedenti solleciti, il pagamento di {importo} per {lavoro} risulta ancora in sospeso. La invito a saldarlo entro e non oltre {scadenza}. In mancanza, dovrò procedere con una richiesta formale di pagamento. Distinti saluti, {firma}' },
];
// I testi di base di prima (fino al 16/12): chi non li aveva cambiati prende quelli nuovi
const MESSAGGI_VECCHI = ['Ciao {nome}, ti ricordo il pagamento di {importo} per {lavoro}. Grazie! {firma}', 'Gentile {nome}, il pagamento di {importo} per {lavoro} è ancora in sospeso. Ti chiedo di provvedere. {firma}'];
let messaggi = MESSAGGI_DEFAULT.map(m => ({ ...m }));
const messaggioDi = id => (messaggi.find(m => m.id === id) || MESSAGGI_DEFAULT.find(m => m.id === id)).testo;
// Dai dati salvati. Prima del 16/12 erano 2 senza id (Leggero, Urgente): un testo di base vecchio prende quello nuovo,
// uno cambiato a mano resta (Leggero → 1° messaggio, Urgente → 2° messaggio)
function caricaMessaggi(s) {
  messaggi = MESSAGGI_DEFAULT.map(m => ({ ...m }));
  if (!s) return;
  if (Array.isArray(s.messaggi) && s.messaggi.some(m => m && m.id)) {
    for (const m of s.messaggi) { const x = m && messaggi.find(d => d.id === m.id); if (x && m.testo) x.testo = m.testo; }
  } else if (Array.isArray(s.messaggi)) {
    s.messaggi.slice(0, 2).forEach((m, i) => { const t = m && (m.testo || '').trim(); if (t && t !== MESSAGGI_VECCHI[i]) messaggi[i].testo = t; });
  } else if (s.modelloSollecito && s.modelloSollecito !== MESSAGGI_VECCHI[0]) messaggi[0].testo = s.modelloSollecito;   // dati ancora più vecchi
}
// Il 2° messaggio sta tra il 1° e la telefonata (anche se le altre due soglie sono state cambiate)
const sogliaSecondo = () => soglie.secondo > soglie.arancio && soglie.secondo < soglie.rosso ? soglie.secondo : Math.round((soglie.arancio + soglie.rosso) / 2);
const _fmtGiornoMese = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });
const _fmtScadenza = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const giornoMese = s => s ? _fmtGiornoMese.format(daIso(s)) : '';
const GIORNI_PER_PAGARE = 7;   // "entro venerdì 23 dicembre": una settimana da oggi
// Il lavoro, con l'articolo e la data: va bene dopo "per" in tutti i testi
// ("per il lavoro di taglio siepe del 12 novembre", "per i lavori del 3 e del 10 dicembre", "per i 4 lavori dal… al…")
function fraseLavori(lista) {
  const veri = lista.filter(l => !l.iniziale).sort((a, b) => (a.data || '').localeCompare(b.data || ''));
  const del = l => l.data ? ` del ${giornoMese(l.data)}` : '';
  // (4/12) il debito segnato all'inizio non si chiama "da prima dell'app" nel messaggio al cliente
  if (!veri.length) return 'i lavori già svolti';
  if (veri.length === 1 && lista.length === 1) { const l = veri[0], cosa = (l.cosa || '').trim().toLowerCase(); return `il lavoro${cosa ? ' di ' + cosa : ''}${del(l)}`; }
  if (veri.length && !veri.every(l => l.data)) return `${lista.length} lavori`;
  if (veri.length === 2 && lista.length === 2) return `i lavori del ${giornoMese(veri[0].data)} e del ${giornoMese(veri[1].data)}`;
  return `i ${lista.length} lavori dal ${giornoMese(veri[0].data)} al ${giornoMese(veri[veri.length - 1].data)}`;
}
// Quali messaggi hai già mandato a questo cliente (data per tipo). Valgono solo per il debito di adesso:
// se tutto era stato pagato e il nuovo debito è di dopo, si riparte dal 1°.
function sollecitiMandati(nome, k) {
  const e = extra[nome], s = e && e.sollecito; if (!s) return {};
  const primo = (k.daPagare || []).map(l => l.data).filter(Boolean).sort()[0] || '';
  const r = {}; for (const q of ['primo', 'secondo', 'chiama', 'ultimo']) if (s[q] && s[q] >= primo) r[q] = s[q];
  return r;
}
function segnaSollecito(nome, quale) {
  if (!nome || !['primo', 'secondo', 'chiama', 'ultimo'].includes(quale)) return;
  const e = prendiExtra(nome); e.sollecito = { ...(e.sollecito || {}), [quale]: tra(0) };
  dbSalva();
  if (typeof tutto === 'function') setTimeout(() => { tutto(); if (!$('scheda').hidden && schedaNome === nome) disegnaScheda(); }, 400);
}
function testoSollecito(c, k, quale = 'primo') {
  const fatti = sollecitiMandati(c.nome, k), scad = new Date(OGGI); scad.setDate(scad.getDate() + GIORNI_PER_PAGARE);
  const valori = { nome: c.nome, importo: euro(k.dovuto), lavoro: fraseLavori(k.daPagare || []), firma: firma || datiAttivita.nome || '',
    scadenza: _fmtScadenza.format(scad), inviato: giornoMese(fatti.primo || fatti.secondo || tra(0)), data: (k.daPagare || []).length ? giornoMese([...k.daPagare].map(l => l.data).sort()[0]) : '' };
  return riempiMessaggio(messaggioDi(quale), valori);
}
function riempiMessaggio(tpl, valori) {
  if (!valori.firma) tpl = tpl.replace(/,\s*sono \{firma\}\./, '.').replace(/,?\s*\{firma\}/g, '');   // senza firma né nome dell'attività
  return tpl.replace(/\{(\w+)\}/g, (t, n) => n in valori ? valori[n] : t).replace(/\s+/g, ' ').trim();
}
// L'esempio dell'occhio in Profilo: il messaggio come arriva a un cliente finto (Rossi, 120 €)
function anteprimaMessaggio(tpl) {
  const g = n => { const d = new Date(OGGI); d.setDate(d.getDate() + n); return d; };
  return riempiMessaggio(tpl, { nome: 'Rossi', importo: euro(120), lavoro: `il lavoro di taglio siepe del ${_fmtGiornoMese.format(g(-soglie.arancio - 3))}`,
    firma: firma || datiAttivita.nome || '', scadenza: _fmtScadenza.format(g(GIORNI_PER_PAGARE)), inviato: _fmtGiornoMese.format(g(-3)), data: '' });
}
// (16/12) L'ultimo avviso arriva 5 giorni di lavoro dopo la telefonata (l'app non può sapere se il cliente ha risposto:
// sa solo che hai toccato Chiama; se dopo 5 giorni di lavoro non ha ancora pagato, è ora dell'ultimo avviso)
const GIORNI_DOPO_CHIAMATA = 5;
function giorniDiLavoroDa(s) {
  const d = daIso(s), oggi = daIso(tra(0)); let n = 0;
  for (d.setDate(d.getDate() + 1); d <= oggi; d.setDate(d.getDate() + 1)) if (giorniLavoro[(d.getDay() + 6) % 7]) n++;
  return n;
}
// Il passo di adesso: 'primo', 'secondo', 'chiama', 'ultimo', o null (già fatto: si aspetta il passo dopo)
function passoSollecito(c, k) {
  if (!(k.dovuto > 0) || !(k.giorni > soglie.arancio)) return null;
  const fatti = sollecitiMandati(c.nome, k);
  if (k.giorni > soglie.rosso) {
    if (fatti.ultimo) return null;
    if (fatti.chiama) return giorniDiLavoroDa(fatti.chiama) >= GIORNI_DOPO_CHIAMATA ? 'ultimo' : null;
    if (cifreTel(c.tel)) return 'chiama';
    return !fatti.primo ? 'primo' : !fatti.secondo ? 'secondo' : 'ultimo';   // senza numero non si può chiamare: restano i messaggi
  }
  if (!fatti.primo) return 'primo';
  if (k.giorni > sogliaSecondo() && !fatti.secondo) return 'secondo';
  return null;
}
// L'occhio di Profilo › Chi deve pagare: aperto = guarda come arriva, sbarrato = torna al testo
const _anteprimaSoll = new Set();
const OCCHIO_APERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OCCHIO_CHIUSO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 005.4-1.6"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/></svg>';
const linkWhatsApp = (c, testo) => `https://wa.me/${numeroWhatsApp(primoTel(c.tel))}?text=${encodeURIComponent(testo)}`;
const ETICHETTE_SOLLECITO = { primo: 'Manda il 1° messaggio', secondo: 'Manda il 2° messaggio', ultimo: 'Manda l’ultimo avviso' };
// (6/12) Un solo tasto per sollecitare: quello che l'app consiglia. sol = il messaggio che parte (per ricordarlo)
function azioneSollecito(c, k, quale = passoSollecito(c, k)) {
  if (!quale) return null;
  if (quale === 'chiama') return { etichetta: 'Chiama', link: 'tel:' + cifreTel(c.tel), tipo: 'tel', sol: { nome: c.nome, quale } };
  return { etichetta: ETICHETTE_SOLLECITO[quale], link: linkWhatsApp(c, testoSollecito(c, k, quale)), tipo: 'wa', sol: { nome: c.nome, quale } };
}
const attributiSollecito = a => a && a.sol ? ` data-sol-nome="${sicuro(a.sol.nome)}" data-sol-quale="${a.sol.quale}"` : '';
const htmlTastoSollecito = a => `<a class="sol-unico ${a.tipo}" href="${a.link}"${a.tipo === 'wa' ? ' target="_blank" rel="noopener"' : ''}${attributiSollecito(a)}>${a.tipo === 'tel' ? IC_CHIAMA : IC_WHATSAPP}${a.etichetta}</a>`;
// Nella scheda del cliente: il tasto del passo di adesso (se si aspetta, nessun tasto: la riga dice cosa è già partito)
function tastiSollecito(c, k) {
  const q = passoSollecito(c, k);
  return q ? htmlTastoSollecito(azioneSollecito(c, k, q)) : '';
}
// "il 16 dic", ma "l’8 dic" e "l’11 dic"
const ilGiorno = d => { const t = dataBreve(d); return (/^(8|11) /.test(t) ? 'l’' : 'il ') + t; };
// Cosa dice la riga sopra i tasti, nella scheda del cliente
function testoPassoSollecito(c, k) {
  const q = passoSollecito(c, k), fatti = sollecitiMandati(c.nome, k);
  const mandato = fatti.ultimo ? `Ultimo avviso mandato ${ilGiorno(fatti.ultimo)}` : fatti.chiama ? `Chiamato ${ilGiorno(fatti.chiama)}` : fatti.secondo ? `2° messaggio mandato ${ilGiorno(fatti.secondo)}` : fatti.primo ? `1° messaggio mandato ${ilGiorno(fatti.primo)}` : '';
  if (q === 'chiama') return mandato ? `${mandato} · è ora di telefonare` : 'È ora di telefonare';
  if (q === 'ultimo') return mandato ? `${mandato} · non ha ancora pagato: è ora dell’ultimo avviso` : 'È ora dell’ultimo avviso';
  if (q) return mandato ? `${mandato} · è ora del 2°` : 'È ora di mandare un messaggio';
  if (fatti.chiama && !fatti.ultimo) return `${mandato} · se non paga, l’ultimo avviso tra ${GIORNI_DOPO_CHIAMATA - giorniDiLavoroDa(fatti.chiama)} giorni di lavoro`;
  return mandato;
}
// Toccando un tasto del sollecito (scheda, avvisi), l'app si ricorda che quel messaggio è partito, o che hai chiamato
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-sol-quale]');
  if (a) segnaSollecito(a.dataset.solNome, a.dataset.solQuale);
});

// Registra un pagamento e restituisce la funzione per annullarlo. lavoro = id del lavoro pagato (facoltativo)
function registraPagamento(nome, importo, lavoro = null, nota = '') {
  // (4/12) Cifre senza senso (negative, zero, lettere, oltre un milione) non entrano mai nei conti
  importo = Math.round(Number(importo) * 100) / 100;
  // (12/12) oltre un milione solo se è proprio quello che deve (debiti vecchi già grandi): prima scartava in silenzio e l'avviso diceva "pagato"
  if (!(importo > 0) || (importo > 1e6 && importo > conto(nome).dovuto + 0.005)) return () => {};
  // (4/12) Senza lavoro indicato: se la cifra è esattamente il prezzo di un lavoro fatto e non pagato, è per quel lavoro
  // (il più recente). "Rossi mi ha dato 60 €" paga il taglio erba da 60, non un pezzo del debito vecchio:
  // così il sollecito dopo non dice più "150 € per 2 lavori".
  if (lavoro == null) {
    const k = conto(nome);
    const giusto = (k.daPagare || []).filter(l => !l.iniziale && Number(l.prezzo) === Number(importo)).sort((a, b) => b.data.localeCompare(a.data))[0];
    if (giusto) lavoro = giusto.id;
  }
  const p = { nome, data: tra(0), importo };
  if (nota) p.nota = String(nota).trim().slice(0, 60);   // (4/12) "acconto", "in contanti"…: si vede nei Pagamenti della scheda
  if (lavoro != null) p.lavoro = lavoro;
  pagamentoAggiungi(p);
  return () => pagamentoRimuovi(p);
}

// "Pagato" dalla lista: il cliente paga tutto quello che deve
function segnaPagato(riga) {
  const nome = riga.dataset.nome;
  const { dovuto } = conto(nome);
  if (!dovuto || riga.classList.contains('fatto')) return;   // tocchi ripetuti: ignorati
  const annulla = registraPagamento(nome, dovuto);
  riga.classList.add('fatto');
  vibraConferma();
  setTimeout(() => riga.classList.add('via'), 800);
  setTimeout(() => {
    disegnaClienti();
    avvisa(`${nome}: pagato ${euro(dovuto)}`, { etichetta: 'Annulla', fai: () => { annulla(); disegnaClienti(); } });
  }, 1250);
}

// ---- Scheda cliente ----
let schedaNome = null;
const fmtData = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
const fmtDataAnno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
const dataBreve = s => (daIso(s).getFullYear() === OGGI.getFullYear() ? fmtData : fmtDataAnno).format(daIso(s));
const PIN = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

// ======== SCHEDA CLIENTE ========
function apriScheda(nome) {
  schedaNome = nome;
  disegnaScheda();
  $('scheda').hidden = false; document.body.classList.add('bloccato');
  $('s-corpo').scrollTop = 0;
}
function chiudiScheda() { $('scheda').hidden = true; document.body.classList.remove('bloccato'); tutto(); }

// (4/12) Correggere o cancellare un pagamento (prima non si poteva: un "15.000" sbagliato restava per sempre).
// Cifra, giorno, nota e per quale lavoro; si salva con "Salva". Elimina: tieni premuto, poi "Annulla".
function apriPagamento(p) {
  if (!p) return;
  let el = $('pag-pop');
  if (!el) { el = document.createElement('div'); el.id = 'pag-pop'; el.className = 'foglio-sfondo'; el.onclick = e => { if (e.target === el) chiudiPagamento(); }; document.body.appendChild(el); }
  const suoi = lavori.filter(l => !l.memo && l.nome === p.nome).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  let lav = p.lavoro != null ? String(p.lavoro) : '';
  let data = p.data;
  const chipLav = l => `<button type="button" class="chip${lav === String(l.id) ? ' attivo' : ''}" data-lav="${l.id}">${sicuro(l.cosa || 'Lavoro')} · ${dataBreve(l.data)}<small>${l.fatto ? 'fatto' : 'da fare'}</small></button>`;
  el.innerHTML = `<div class="foglio pag-foglio" role="dialog" aria-modal="true" aria-labelledby="pag-tit">
    <header class="f-testa gutter"><h2 id="pag-tit">Pagamento</h2><button class="chiudi" id="pag-chiudi" aria-label="Chiudi"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></header>
    <div class="f-corpo gutter">
      <p class="imp-testo">${sicuro(p.nome)}</p>
      <label class="campo"><span>Quanto</span><span class="con-euro"><input class="imp-input" id="pag-importo" inputmode="decimal" value="${String(p.importo).replace('.', ',')}"></span></label>
      <div class="campo"><span>Giorno</span><button type="button" class="secondario" id="pag-giorno">${iconaLinea('calendario')}${sicuro(nomeGiorno(p.data))}</button></div>
      <label class="campo"><span>Nota</span><input class="imp-input" id="pag-nota" value="${sicuro(p.nota || '')}" placeholder="Es. acconto, in contanti"></label>
      <div class="campo"><span>Per quale lavoro</span><div class="per-lavoro-chips" id="pag-lavori"><button type="button" class="chip${lav === '' ? ' attivo' : ''}" data-lav="">Dal più vecchio</button>${(() => {   // (6/12) 3 + "+N"; il lavoro già scelto si deve vedere
        const chiave = 'pag-lav:' + pagamenti.indexOf(p);
        if (lav !== '' && suoi.findIndex(l => String(l.id) === lav) >= ELENCO_VISIBILI) _elenchiAperti.add(chiave);
        return elencoEspandibile(chiave, suoi.map(chipLav), { chip: true });
      })()}</div></div>
      <button type="button" class="salva" id="pag-salva">Salva</button>
      <button type="button" class="pericolo pag-elimina" id="pag-elimina">${iconaLinea('cestino')}Elimina pagamento <small>· tieni premuto</small></button>
    </div></div>`;
  el.hidden = false; document.body.classList.add('bloccato');
  $('pag-chiudi').onclick = chiudiPagamento;
  $('pag-lavori').querySelectorAll('[data-lav]').forEach(b => { b.onclick = () => { lav = b.dataset.lav; $('pag-lavori').querySelectorAll('.chip').forEach(x => x.classList.toggle('attivo', x === b)); }; });
  $('pag-giorno').onclick = () => scegliGiorno(data, d => { data = d; $('pag-giorno').innerHTML = iconaLinea('calendario') + sicuro(nomeGiorno(d)); }, { titolo: 'Giorno del pagamento' });
  $('pag-salva').onclick = () => {
    const v = leggiImporto($('pag-importo').value);
    if (!(v > 0)) { avvisa('Scrivi la cifra'); return; }
    const prima = { ...p };
    Object.assign(p, { importo: v, data, nota: $('pag-nota').value.trim() });
    if (!p.nota) delete p.nota;
    if (lav) p.lavoro = isNaN(+lav) ? lav : +lav; else delete p.lavoro;
    chiudiPagamento();
    avvisa('Pagamento corretto', { etichetta: 'Annulla', fai: () => { Object.keys(p).forEach(x => delete p[x]); Object.assign(p, prima); chiudiPagamento(); } });
  };
  tieniPremutoPer($('pag-elimina'), () => {
    const i = pagamenti.indexOf(p); if (i < 0) return;
    pagamenti.splice(i, 1); chiudiPagamento();
    avvisa(`Pagamento di ${euro(p.importo)} eliminato`, { etichetta: 'Annulla', fai: () => { pagamenti.splice(i, 0, p); chiudiPagamento(); } });
  });
}
function chiudiPagamento() {
  const el = $('pag-pop'); if (el) el.hidden = true;
  dbSalva(); tutto();
  if (!$('scheda').hidden) disegnaScheda(); else document.body.classList.remove('bloccato');
}
// (4/12) Cosa ha pagato un pagamento: "→ Semina prato, Trattamento prato, parte di Manutenzione" / "acconto per Impianto irrigazione"
function copertoDa(k, p) {
  const c = (k.coperture && k.coperture.get(p)) || [];
  if (!c.length) return '';
  const pezzi = c.map(x => x.inPiu ? `${euro(x.inPiu)} in più` : x.acconto ? `acconto per ${sicuro((x.cosa || 'lavoro').toLowerCase())} (${dataBreve(x.data)})` : `${x.intero ? '' : 'parte di '}${sicuro((x.cosa || 'lavoro').toLowerCase())}`);
  const testo = pezzi.length > 3 ? pezzi.slice(0, 3).join(', ') + (pezzi.length === 4 ? ' e un altro' : ` e altri ${pezzi.length - 3}`) : pezzi.join(', ');
  return `<small>→ ${maiuscola(testo)}</small>`;
}
function disegnaScheda() {
  const c = datiCliente(schedaNome);
  const k = conto(schedaNome);
  $('s-nome').innerHTML = sicuro(c.nome);   // il colore del cliente si vede nel tondo con le iniziali

  const { testo: ritardo, classe } = etichettaRitardo(k);
  // Parte già pagata dei lavori ancora aperti (acconti)
  const lordo = arrotonda(k.daPagare.reduce((s, l) => s + l.prezzo, 0));
  const acconto = arrotonda(lordo - k.dovuto);
  // (4/12) Pagato più di tutti i lavori fatti (es. "15.000" invece di "150" confermato due volte): si vede
  const totPagato = arrotonda(pagamenti.filter(p => p.nome === schedaNome).reduce((s, p) => s + p.importo, 0));
  const credito = arrotonda(totPagato - lavori.filter(l => l.nome === schedaNome && l.fatto && l.prezzo).reduce((s, l) => s + l.prezzo, 0));
  const dovuto = k.dovuto
    ? `<div class="riepilogo s-dovuto">
        <div class="riga-tit"><span>Ti deve</span><span class="ritardo${classe}">${ritardo}</span></div>
        <strong>${euro(k.dovuto)}</strong>
        <div class="s-tasti">
          <button class="salva" id="s-tutto">Pagato tutto</button>
          <button class="secondario" id="s-apri-parte">Pagato in parte</button>
        </div>
        <div class="s-acconto">${k.daPagare.length === 1 ? '1 lavoro da pagare' : `${k.daPagare.length} lavori da pagare`}${acconto ? ` · su questi ha già dato <b>${euro(acconto)}</b>` : ''}</div>
        ${classe && (testoPassoSollecito(c, k) || tastiSollecito(c, k)) ? `<div class="s-sollecito"><span>${testoPassoSollecito(c, k)}</span>${tastiSollecito(c, k)}</div>` : ''}
        <div class="s-parte" id="s-parte" hidden>
          ${k.daPagare.length > 1 ? `<span>Per quale lavoro?</span><div class="chips piccoli" id="s-per"><button type="button" class="chip attivo" data-l="">Dal più vecchio</button>${elencoEspandibile('scheda-per:' + schedaNome, k.daPagare.map(l => `<button type="button" class="chip" data-l="${l.id}">${sicuro(l.cosa || 'Lavoro')} · ${dataBreve(l.data)}</button>`), { chip: true })}</div>` : ''}
          ${htmlRotella({ idValore: 's-importo', etichetta: 'Quanto ti ha dato?', riempi: true, grande: true, sugg: 'scheda' })}
          <button class="salva" id="s-segna">Segna pagato</button>
          <p class="errore" id="s-errore" hidden></p>
        </div>
      </div>`
    : `<div class="s-ok-riga"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Tutto pagato${credito > 0 ? ` · <b>ha dato ${euro(credito)} in più</b>` : ''}</div>`;
  // (4/12) I pagamenti, uno per uno: prima non si vedevano mai ("ha pagato 500 €" spariva dentro i lavori)
  const suoiPag = pagamenti.filter(p => p.nome === schedaNome).sort((a, b) => b.data.localeCompare(a.data));
  const pagHtml = suoiPag.length ? `<div class="s-pagamenti"><div class="s-pag-testa"><h3>Pagamenti</h3><span>${euro(totPagato)} in tutto</span></div>
      ${elencoEspandibile('scheda-pag:' + schedaNome, suoiPag.map(p => `<button type="button" class="s-pag" data-pag="${pagamenti.indexOf(p)}" aria-label="Correggi il pagamento del ${dataBreve(p.data)}"><span class="s-pag-sx"><span>${dataBreve(p.data)}${p.nota ? ` · ${sicuro(p.nota)}` : ''}</span>${copertoDa(k, p)}</span><b>${euro(p.importo)}</b></button>`), { visibili: 1 })}</div>` : '';   // (15/12) solo l'ultimo pagamento + Mostra altri (prima 3)

  // Storico: tutti i lavori fatti, i più recenti in alto.
  // Per ognuno: data, lavoro, euro e dopo quanti giorni ha pagato (dal giorno del lavoro).
  const giorniTra = (da, a) => Math.round((daIso(a) - daIso(da)) / 86400000);
  const dopo = g => g <= 0 ? 'pagato subito' : g === 1 ? 'pagato dopo 1 giorno' : `pagato dopo ${g} giorni`;
  const stato = l => {
    const s = k.saldati.find(x => x.id === l.id);
    if (s) return `<small class="ok">${dopo(giorniTra(l.data, s.pagatoIl))}</small>`;
    const a = k.daPagare.find(x => x.id === l.id);
    if (!a) return '<small>senza prezzo</small>';
    const g = giorniTra(l.data, tra(0));
    const cl = g > soglie.rosso ? 'alto' : g > soglie.arancio ? 'medio' : '';
    return a.resta < a.prezzo
      ? `<small class="${cl}">pagati ${euro(arrotonda(a.prezzo - a.resta))} · restano ${euro(a.resta)}</small>`
      : `<small class="${cl}">da pagare · ${g === 0 ? 'da oggi' : g === 1 ? 'da 1 giorno' : `da ${g} giorni`}</small>`;
  };
  const fatti = lavori.filter(l => l.nome === schedaNome && l.fatto).sort((a, b) => b.data.localeCompare(a.data));
  const daFare = lavori.filter(l => l.nome === schedaNome && !l.fatto).sort((a, b) => a.data.localeCompare(b.data));
  const storico = fatti.map(l => {
    const u = utileDi(l);
    return `<button type="button" class="s-riga" data-id="${l.id}" data-fatto="1"><span class="cosa">${sicuro(l.cosa || 'Lavoro')}${l.iniziale ? ' <span class="etichetta">debito di prima</span>' : ''}</span><small>${dataBreve(l.data)}${l.oreVere != null ? ` · ${fmtDurata(l.oreVere)}` : ''}${u != null ? ` · <b class="${u < 0 ? 'perdita' : 'utile'}">guadagno ${euro(u)}</b>` : ''}</small>
      <span class="importo">${l.prezzo ? euro(l.prezzo) : '—'}${stato(l)}</span></button>`;
  });
  const righeDF = daFare.map(l => `<button type="button" class="s-riga" data-id="${l.id}"><span class="cosa">${sicuro(l.cosa || 'Lavoro')} <span class="etichetta arancio">da fare</span></span><small>${dataBreve(l.data)}${k.acconti && k.acconti[l.id] ? ` · <b class="s-acc">acconto ${euro(k.acconti[l.id])}${l.prezzo ? `, restano ${euro(Math.max(0, l.prezzo - k.acconti[l.id]))}` : ''}</b>` : ''}</small><span class="importo">${l.prezzo ? euro(l.prezzo) : '—'}</span></button>`);   // (4/12) acconto messo da parte
  const tutteRighe = [...righeDF, ...storico];
  // Con questo cliente: quanto valgono i lavori fatti, quanto sono costati, quanto resta
  const conCosti = fatti.filter(l => costiDi(l) != null);
  const ricavi = arrotonda(fatti.reduce((t, l) => t + (l.prezzo || 0), 0));
  const spese = arrotonda(conCosti.reduce((t, l) => t + costiDi(l), 0));
  const resa = fatti.length ? `<div class="s-resa"><span>Lavori <b>${euro(ricavi)}</b></span><span>Costi <b>${conCosti.length ? euro(spese) : '—'}</b></span><span>Guadagno <b class="${ricavi - spese < 0 ? 'perdita' : 'utile'}">${conCosti.length ? euro(arrotonda(ricavi - spese)) : '—'}</b></span></div>
    ${conCosti.length < fatti.length ? `<p class="s-nota-costi">${conCosti.length ? `Costi segnati su ${conCosti.length === 1 ? "1 lavoro" : conCosti.length + " lavori"} di ${fatti.length}. Tocca un lavoro per aggiungere i costi.` : "Nessun costo segnato. Tocca un lavoro per aggiungere i costi."}</p>` : ''}` : '';

  const bElimina = $('s-elimina');   // Elimina cliente sta in fondo alla scheda (vocabolario 17): si sposta, non si ricrea
  $('s-corpo').innerHTML = `
    <div class="s-hero">
    <span class="iniziali grande"${coloreCli(c) ? ` style="--c:${coloreCli(c)}"` : ''} aria-hidden="true">${sicuro(iniziali(c.nome))}</span>
    <div class="s-info">
      ${c.tipo !== TIPI[0] ? `<span class="etichetta">${c.tipo}</span>` : ''}
      ${c.dove ? `<span>${PIN}${sicuro(c.dove)}</span>` : ''}
      ${telefoniDi(c.tel).map(t => `<span class="s-tel"><span class="s-tel-num">${sicuro(t)}</span><a class="s-tel-ic chiama" href="tel:${t.replace(/[^\d+]/g, '')}" aria-label="Chiama ${sicuro(t)}">${IC_CHIAMA}</a><a class="s-tel-ic wa" href="https://wa.me/${numeroWhatsApp(t)}" target="_blank" rel="noopener" aria-label="Scrivi su WhatsApp a ${sicuro(t)}">${IC_WHATSAPP}</a></span>`).join('')}
      ${c.ripeti && c.ripeti !== 'no' ? `<span>${iconaLinea('ripeti')}${c.ripeti.startsWith('custom:') ? 'Si ripete, personalizzato' : (RIPETI[c.ripeti]?.nome || c.ripeti)}${c.ripetiFino && chiedeFinoA(c.ripeti) ? ' fino al ' + dataBreve(c.ripetiFino) : ''}</span>` : ''}
      ${c.note ? `<span class="s-note">${sicuro(c.note)}</span>` : ''}
    </div>
    </div>
    ${dovuto}
    ${pagHtml}
    <div class="s-sezione"><h3>Lavori</h3><span>${(fatti.length + daFare.length) || ''}</span></div>
    ${resa}
    <div class="s-righe">${tutteRighe.length ? elencoEspandibile('scheda-lav:' + schedaNome, tutteRighe) : '<div class="s-vuoto">Ancora nessun lavoro</div>'}</div>`;
  if (bElimina) $('s-corpo').appendChild(bElimina);
  $('s-corpo').querySelectorAll('.s-riga[data-id]').forEach(b => { b.onclick = () => apriLavoro(+b.dataset.id, b.dataset.fatto ? 'report' : undefined); });
  contaNumero(document.querySelector('#scheda .s-dovuto strong'), 'scheda:' + schedaNome, k.dovuto);   // "Ti deve" scende contando

  document.querySelectorAll('#scheda .s-pag[data-pag]').forEach(b => { b.onclick = () => apriPagamento(pagamenti[+b.dataset.pag]); });   // (4/12) un pagamento si corregge o si cancella
  if (!k.dovuto) return;
  $('s-tutto').onclick = () => pagaTutto($('s-tutto'));
  $('s-apri-parte').onclick = () => {
    $('s-parte').hidden = false; $('s-apri-parte').hidden = true;
    montaRotelle($('s-parte')); // la rotella parte da quanto deve: si gira verso il basso
  };
  $('s-segna').onclick = pagaParte;
  pagaPer = null;
  if ($('s-per')) $('s-per').querySelectorAll('.chip').forEach(b => { b.onclick = () => { pagaPer = b.dataset.l === '' ? null : +b.dataset.l; $('s-per').querySelectorAll('.chip').forEach(x => x.classList.toggle('attivo', x === b)); }; });
}

function pagaTutto(b) {
  if (b.disabled) return;                       // tocchi ripetuti: ignorati
  const nome = schedaNome, { dovuto } = conto(nome);
  vibraConferma();
  const annulla = registraPagamento(nome, dovuto);
  disegnaScheda();
  avvisa(`${nome}: pagato ${euro(dovuto)}`, { etichetta: 'Annulla', fai: () => { annulla(); if (schedaNome === nome) disegnaScheda(); disegnaClienti(); } });
}

let pagaPer = null;   // lavoro scelto in "Pagato in parte" (null = dal più vecchio)
function pagaParte() {
  const nome = schedaNome, { dovuto } = conto(nome);
  const importo = leggiPrezzo($('s-importo').value);
  const errore = !(importo > 0) ? 'Scrivi quanto ti ha dato (es. 100)'
    : importo > dovuto ? `È più di quanto deve (${euro(dovuto)})` : '';
  $('s-errore').textContent = errore; $('s-errore').hidden = !errore;
  if (errore) return;
  const annulla = registraPagamento(nome, importo, pagaPer);
  vibraConferma();
  disegnaScheda();
  const resta = arrotonda(dovuto - importo);
  avvisa(resta ? `Ricevuti ${euro(importo)}, restano ${euro(resta)}` : `${nome}: pagato tutto`,
    { etichetta: 'Annulla', fai: () => { annulla(); if (schedaNome === nome) disegnaScheda(); disegnaClienti(); } });
}

$('s-chiudi').onclick = chiudiScheda;
$('s-modifica').onclick = () => apriModifica(schedaNome);
$('s-nuovo-job').onclick = () => apriFoglio(null, schedaNome);
// (il tasto Elimina si usa tenendolo premuto: vedi tieniPremutoPer, più in basso)

function eliminaCliente() {
  const nome = schedaNome;
  const nLav = lavori.filter(l => l.nome === nome).length;
  const jobsSalvati = lavori.filter(l => l.nome === nome);
  const pagSalvati  = pagamenti.filter(p => p.nome === nome);
  const extraSalvato = extra[nome] ? { ...extra[nome] } : null;

  lavoriRimuoviDi(nome);
  pagamentiRimuoviDi(nome);
  delete extra[nome];

  chiudiScheda();
  avvisa(`${nome} eliminato${nLav ? ` (${nLav === 1 ? '1 lavoro' : nLav + ' lavori'})` : ''}`, {
    etichetta: 'Annulla',
    fai: () => {
      lavoriRipristina(jobsSalvati);
      pagamentiRipristina(pagSalvati);
      if (extraSalvato) extra[nome] = extraSalvato;
      tutto();
    }
  });
}
$('c-cerca').addEventListener('input', disegnaClienti);

// ---- Scheda del lavoro ----
let lavoroAperto = null; let lavoroModo = 'modifica';