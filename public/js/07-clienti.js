// Parte 07 di 11: clienti
// Qui dentro: Elenco clienti, rubrica del telefono, solleciti, pagamenti e scheda cliente.

// ======== COMUNI E TELEFONI ========
function disegnaComuni() {
  const pezzi = pezziCosa().map(normalizza);
  const principali = lavoriPrincipali();
  // (30/12) Piano gratis: a un tocco restano i primi; gli altri sono dietro il lucchetto (a mano si scrive sempre tutto)
  const chiusi = typeof pianoGratis === 'function' && pianoGratis();
  const altri = chiusi ? [] : LAVORI_COMUNI.filter(l => !principali.includes(l));
  const lucchetto = chiusi && LAVORI_COMUNI.length > principali.length ? `<button type="button" class="chip chip-lucchetto" data-piano-blocco="comuni">${IC_LUCCHETTO}Altri ${LAVORI_COMUNI.length - principali.length}</button>` : '';
  const chipHtml = l => {
    const lungo = l.length > 11, attivo = pezzi.includes(normalizza(l));
    return `<button type="button" class="chip${attivo ? ' attivo' : ''}${lungo ? ' scorri' : ''}" data-l="${sicuro(l)}"><span class="cht">${sicuro(l)}</span></button>`;
  };
  const espandiBtn = altri.length
    ? `<button type="button" class="chip chip-espandi${_comuniEspansi ? ' aperto' : ''}" id="f-comuni-espandi" aria-expanded="${_comuniEspansi}">${_comuniEspansi ? 'Meno' : icona('altro') + 'Altri ' + altri.length}</button>`
    : '';
  $('f-comuni').innerHTML =
    principali.map(chipHtml).join('') + espandiBtn + lucchetto +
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
const ICONA_FILTRI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONE['filtri'] + '</svg>';
// (17/12 sera, prova prove/clienti-tutto) L'ordine si sceglie in un foglio dal basso, a righe con la spunta
function apriMenuOrdine() {
  chiudiMenuOrdine();
  const m = document.createElement('div');
  m.className = 'foglio-sfondo'; m.id = 'c-filtro-menu';
  m.innerHTML = `<div class="foglio cl-ordine" role="dialog" aria-modal="true" aria-labelledby="c-ordine-tit">
    <header class="f-testa gutter"><h2 id="c-ordine-tit">Ordina chi ti deve</h2><button class="chiudi" id="c-ordine-chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['chiudi']}</svg></button></header>
    <div class="gutter cl-ordine-corpo">${pSpunte('ordine', Object.entries(ORDINI_CLIENTI), [cFiltro])}<p class="p-nota">Il telefono si ricorda la scelta.</p></div></div>`;
  m.onclick = e => {
    if (e.target === m || e.target.closest('#c-ordine-chiudi')) return chiudiMenuOrdine();
    const b = e.target.closest('[data-v]'); if (!b) return;
    cFiltro = b.dataset.v; try { localStorage.setItem('clienti-ordine', cFiltro); } catch (err) {}
    vibra(); chiudiMenuOrdine(); disegnaClienti();
  };
  document.body.appendChild(m); document.body.classList.add('bloccato');
  $('c-filtro')?.setAttribute('aria-expanded', 'true');
}
function chiudiMenuOrdine() {
  if (!$('c-filtro-menu')) return;
  $('c-filtro-menu').remove(); $('c-filtro')?.setAttribute('aria-expanded', 'false');
  if ([...document.querySelectorAll('.foglio-sfondo')].every(x => x.hidden)) document.body.classList.remove('bloccato');
}
let cFiltro = (() => { try { const v = localStorage.getItem('clienti-ordine'); return ORDINI_CLIENTI[v] ? v : 'ritardo-desc'; } catch (e) { return 'ritardo-desc'; } })();
// ======== ELENCO CLIENTI ========
function disegnaClienti() {
  const t = normalizza($('c-cerca').value);
  const tutti = clientiConosciuti().map(c => {
    const k = contoDelRidisegno(c.nome);   // (1/1) dentro un ridisegno generale il conto è già fatto (dagli Avvisi): non si rifà
    const fatti = lavori.filter(l => l.nome === c.nome && l.fatto).map(l => l.data).sort();
    return { ...c, dovuto: k.dovuto, lavori: k.daPagare.length, giorni: k.giorni, rit: etichettaRitardo(k), k, ultimo: fatti[fatti.length - 1] || '' };
  });
  const sortCli = arr => { switch(cFiltro) { case 'ritardo-asc': return [...arr].sort((a,b)=>a.giorni-b.giorni||a.dovuto-b.dovuto); case 'importo-desc': return [...arr].sort((a,b)=>b.dovuto-a.dovuto); case 'importo-asc': return [...arr].sort((a,b)=>a.dovuto-b.dovuto); default: return [...arr].sort((a,b)=>b.giorni-a.giorni||b.dovuto-a.dovuto); } };
  const devono = sortCli(tutti.filter(c => c.dovuto > 0));
  const saldati = tutti.filter(c => c.dovuto === 0).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const totale = arrotonda(devono.reduce((s, c) => s + c.dovuto, 0));   // (19/12) stessa cifra dei Conti, coi centesimi

  contaNumero($('c-totale'), 'clienti-totale', totale);   // dopo un "Pagato" il numero scende contando
  // (17/12 sera, prova prove/clienti-tutto) Sotto "Ti devono", i totali per tipo in una riga di testo
  const PLURALI_TIPO = { Privato: 'Privati', Condominio: 'Condomini', Azienda: 'Aziende' };
  const cpt = $('c-per-tipo');
  // (19/12, collaudo) ogni tipo resta intero sulla sua riga: prima "Condomini 2.722 €" andava a capo spezzato
  if (cpt) cpt.innerHTML = [...TIPI, ...new Set(devono.map(c => c.tipo).filter(t => !TIPI.includes(t)))]
    .map(tp => [tp, devono.filter(c => (c.tipo || TIPI[0]) === tp).reduce((x, c) => x + c.dovuto, 0)])
    .filter(([, v]) => v > 0)
    .map(([tp, v]) => `<span class="cpt-v">${sicuro(PLURALI_TIPO[tp] || tp)} ${euro(v)}</span>`).join(' · ');

  const filtro = c => !t || normalizza(c.nome).includes(t) || normalizza(c.dove || '').includes(t);
  const d = devono.filter(filtro), r = saldati.filter(filtro);
  const ultimo = s => s ? 'ultimo lavoro ' + new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(daIso(s)) : '';

  // Dentro "Tutto pagato" e "Altri clienti" i clienti sono divisi per tipo (una scritta piccola: "Privati · 4")
  // I clienti con un tipo che non è nell'elenco (es. arrivato dalla voce) vanno in "Altri tipi", così non spariscono
  const perTipo = (elenco, riga) => [...TIPI, null].map(tp => {
    const g = tp ? elenco.filter(c => c.tipo === tp) : elenco.filter(c => !TIPI.includes(c.tipo));
    return g.length ? `<p class="cl-sotto">${tp ? sicuro(PLURALI_TIPO[tp] || tp) : 'Altri tipi'} · ${g.length}</p>${g.map(riga).join('')}` : '';
  }).join('');
  // Tondo con le iniziali del cliente (bordo del suo colore, se ne ha uno)
  // (1/1) il colore passa da sicuro(): con una copia dei dati preparata da un altro usciva dallo style
  const tondo = c => { const cl = sicuro(coloreCli(c)); return `<span class="cl-tondo"${cl ? ` style="--c:${cl}"` : ''} aria-hidden="true">${sicuro(iniziali(c.nome))}</span>`; };
  // (17/12 sera, richiesta del titolare) Pagato è la stessa spunta di Fatto sul calendario
  const rigaDeve = c => `<div class="cl-riga" data-nome="${sicuro(c.nome)}">
      <button type="button" class="cl-apri" data-nome="${sicuro(c.nome)}">${tondo(c)}
        <span class="cl-testi"><b>${sicuro(c.nome)}</b><small><span class="rit${c.rit.classe}">${c.rit.testo}</span> · ${c.lavori === 1 ? '1 lavoro' : `${c.lavori} lavori`}</small></span>
        <span class="cl-soldi">${euro(c.dovuto)}</span>
      </button>
      <button type="button" class="cl-paga" aria-label="Segna come pagato tutto quello che deve ${sicuro(c.nome)}"><svg class="cf-segno" viewBox="0 0 24 24" aria-hidden="true"><circle class="cf-anello" cx="12" cy="12" r="10.5"/><path class="cf-spunta" d="M7.2 12.4l3.2 3.2 6.4-6.6" pathLength="100"/></svg>Pagato</button>
    </div>`;
  const rigaSaldato = c => `<div class="cl-riga"><button type="button" class="cl-apri" data-nome="${sicuro(c.nome)}">${tondo(c)}<span class="cl-testi"><b>${sicuro(c.nome)}</b>${c.ultimo ? `<small>${ultimo(c.ultimo)}</small>` : ''}</span></button></div>`;
  // (4/12) Chi non ha ancora un lavoro fatto non è "tutto pagato": è un cliente e basta, in fondo sotto "Altri clienti"
  const pagati = r.filter(c => c.ultimo), altri = r.filter(c => !c.ultimo);

  const sollecitare = d.filter(c => c.rit.classe), inRegola = d.filter(c => !c.rit.classe);
  // L'icona dei filtri sta sul primo titolo di chi ti deve; colorata se l'ordine non è quello di partenza
  const tastoFiltri = d.length > 1 ? `<button type="button" class="cl-filtri${cFiltro !== 'ritardo-desc' ? ' attivo' : ''}" id="c-filtro" aria-haspopup="dialog" aria-label="Ordina chi ti deve. Adesso: ${ORDINI_CLIENTI[cFiltro]}">${ICONA_FILTRI}</button>` : '';
  const gruppo = (titolo, destra, dentro) => `<div class="cl-gr"><div class="cl-gr-tit"><h2>${titolo}</h2>${destra}</div>${dentro}</div>`;
  $('c-elenco').innerHTML =
    (sollecitare.length ? gruppo('Chi deve pagare', tastoFiltri, sollecitare.map(rigaDeve).join('')) : '')   // (13/12) un elenco solo, nell'ordine scelto
    + (inRegola.length ? gruppo('Ti devono', sollecitare.length ? `<span>${inRegola.length}</span>` : tastoFiltri, inRegola.map(rigaDeve).join('')) : '')
    + (pagati.length ? gruppo('Tutto pagato', `<span>${pagati.length}</span>`, perTipo(pagati, rigaSaldato)) : '')
    + (altri.length ? gruppo('Altri clienti', `<span>${altri.length}</span>`, perTipo(altri, rigaSaldato)) : '')
    + (!d.length && !r.length ? `<p class="cl-vuoto">${$('c-cerca').value.trim()
        ? `Nessun cliente trovato con «${sicuro($('c-cerca').value)}»`
        : 'Ancora nessun cliente. Aggiungilo col tasto in alto, a voce o dalla rubrica.'}</p>` : '');

  chiudiMenuOrdine();
  if ($('c-filtro')) $('c-filtro').onclick = e => { e.stopPropagation(); apriMenuOrdine(); };
  $('c-elenco').querySelectorAll('.cl-apri').forEach(b => { b.onclick = () => apriScheda(b.dataset.nome); });
  $('c-elenco').querySelectorAll('.cl-paga').forEach(b => { b.onclick = () => segnaPagato(b.closest('.cl-riga')); });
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
    // (17/12 sera, prova prove/clienti-tutto) righe col pallino del colore e, sotto, l'indirizzo
    html += gr.map(c => { const cl = sicuro(coloreCli(c)); return `<button type="button" class="apri cl-riga" data-nome="${sicuro(c.nome)}"><span class="cl-pallino"${cl ? ` style="--c:${cl}"` : ''}></span><span class="cl-testi"><b>${sicuro(c.nome)}</b>${c.dove ? `<small>${sicuro(c.dove)}</small>` : ''}</span></button>`; }).join('');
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
  // (24/12) Il conto di fine lavoro: non è un sollecito, ma si scrive e si salva come loro (Impostazioni › Conto al cliente)
  { id: 'conto', nome: 'Conto di fine lavoro', testo: 'Buongiorno, ho finito {lavoro}. Il totale è {importo}. Grazie, {firma}' },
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
  // (1/1) un giorno solo: niente "dal 4 dicembre al 4 dicembre" (un lavoro nuovo più il debito di prima, o più lavori lo stesso giorno)
  if (veri[0].data === veri[veri.length - 1].data) return veri.length === 1 ? `il lavoro del ${giornoMese(veri[0].data)} e i lavori già svolti` : `i ${lista.length} lavori del ${giornoMese(veri[0].data)}`;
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
  const e = prendiExtra(nome), prima = e.sollecito ? { ...e.sollecito } : null;
  e.sollecito = { ...(e.sollecito || {}), [quale]: tra(0) };
  dbSalva();
  // (19/12, collaudo) toccato per sbaglio? Tornando nell'app c'è Annulla (prima restava segnato per sempre)
  const nomeQ = { primo: '1° messaggio', secondo: '2° messaggio', chiama: 'Telefonata', ultimo: 'Ultimo avviso' }[quale];
  let detto = false;
  const dillo = () => {
    if (detto || document.visibilityState !== 'visible') return;
    detto = true; document.removeEventListener('visibilitychange', dillo);
    avvisa(`${nomeQ} segnato`, { etichetta: 'Annulla', fai: () => { const x = prendiExtra(nome); if (prima) x.sollecito = prima; else delete x.sollecito; dbSalva(); tutto(); if (!$('scheda').hidden && schedaNome === nome) disegnaScheda(); } });
  };
  document.addEventListener('visibilitychange', dillo); setTimeout(dillo, 1500);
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
const linkWhatsApp = (c, testo) => `https://wa.me/${numeroWhatsApp(primoTel(c.tel))}?text=${encodeURIComponent(testo)}`;
// (24/12) Il conto di fine lavoro: un messaggio WhatsApp corto col totale, da mandare al cliente appena il lavoro è Fatto.
// È il "messaggio zero" prima dei solleciti. L'invio lo fa sempre lui (WhatsApp si apre col testo scritto).
// Mandarlo NON segna pagato: il lavoro resta in "Ti devono" come sempre.
const CONTO_OPZ = [['mai', 'Mai'], ['chiedo', 'Chiedo io'], ['sempre', 'Sempre']];
function restaDelLavoro(l) {
  if (!l || l.memo || !l.fatto || !(l.prezzo > 0)) return 0;
  const v = (conto(l.nome).daPagare || []).find(x => String(x.id) === String(l.id));
  return v ? (v.resta ?? v.prezzo ?? 0) : 0;   // non è tra quelli da pagare: già coperto da un acconto o da un pagamento
}
// Il testo lo sceglie lui (messaggioDi('conto')). {importo} è il prezzo del lavoro; se c'è già un acconto dice anche quanto resta.
function testoConto(l) {
  const resta = restaDelLavoro(l);
  const importo = resta < l.prezzo ? `${euro(l.prezzo)} (tolto quello già pagato restano ${euro(resta)})` : euro(l.prezzo);
  return riempiMessaggio(messaggioDi('conto'), { nome: l.nome, lavoro: fraseLavori([l]), importo, resta: euro(resta), firma: firma || datiAttivita.nome || '' });
}
// L'esempio dell'occhio in Impostazioni: come arriva a un cliente finto (Rossi, siepe, 120 €)
const anteprimaConto = tpl => riempiMessaggio(tpl, { nome: 'Rossi', lavoro: `il lavoro di taglio siepe del ${_fmtGiornoMese.format(new Date(OGGI))}`, importo: euro(120), resta: euro(120), firma: firma || datiAttivita.nome || '' });
function mandaConto(l) {
  const c = datiCliente(l.nome), t = testoConto(l);
  window.open(c && primoTel(c.tel) ? linkWhatsApp(c, t) : 'https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
}
// Il secondo tasto dell'avviso dopo Fatto. Niente tasto se non c'è niente da chiedere (senza prezzo, o già pagato).
// (30/12, scelta del titolare) Il conto al cliente è di Dimmelo Pro: nel gratis il tasto non c'è, né dopo Fatto né a voce
const tastoConto = l => !(typeof pianoGratis === 'function' && pianoGratis()) && restaDelLavoro(l) > 0 ? { etichetta: 'Manda il conto', fai: () => mandaConto(l) } : null;
const ETICHETTE_SOLLECITO = { primo: 'Manda il 1° messaggio', secondo: 'Manda il 2° messaggio', ultimo: 'Manda l’ultimo avviso' };
// (6/12) Un solo tasto per sollecitare: quello che l'app consiglia. sol = il messaggio che parte (per ricordarlo)
function azioneSollecito(c, k, quale = passoSollecito(c, k)) {
  if (!quale) return null;
  if (quale === 'chiama') return { etichetta: 'Chiama', link: 'tel:' + cifreTel(c.tel), tipo: 'tel', sol: { nome: c.nome, quale } };
  // (30/12) Piano gratis: il promemoria su WhatsApp si vede ma non parte (la telefonata sì: è il suo telefono)
  if (typeof pianoGratis === 'function' && pianoGratis()) return { etichetta: 'Manda con Pro', tipo: 'pro', chi: c.nome, fai: () => apriFoglioPiano('solleciti', c.nome) };
  return { etichetta: ETICHETTE_SOLLECITO[quale], link: linkWhatsApp(c, testoSollecito(c, k, quale)), tipo: 'wa', sol: { nome: c.nome, quale } };
}
const attributiSollecito = a => a && a.sol ? ` data-sol-nome="${sicuro(a.sol.nome)}" data-sol-quale="${a.sol.quale}"` : '';
const htmlTastoSollecito = a => a.tipo === 'pro' ? `<a class="sol-unico pro" href="#" role="button" data-piano-blocco="solleciti" data-piano-chi="${sicuro(a.chi)}">${IC_LUCCHETTO}${a.etichetta}</a>` : `<a class="sol-unico ${a.tipo}" href="${a.link}"${a.tipo === 'wa' ? ' target="_blank" rel="noopener"' : ''}${attributiSollecito(a)}>${a.tipo === 'tel' ? IC_CHIAMA : IC_WHATSAPP}${a.etichetta}</a>`;
// Nella scheda del cliente: il tasto del passo di adesso (se si aspetta, nessun tasto: la riga dice cosa è già partito)
function tastiSollecito(c, k) {
  const q = passoSollecito(c, k);
  return q ? htmlTastoSollecito(azioneSollecito(c, k, q)) : '';
}
// "il 16 dic", ma "l’8 dic" e "l’11 dic" (1/1: anche "l’1 dic", prima "il 1 dic")
const ilGiorno = d => { const t = dataBreve(d); return (/^(1|8|11) /.test(t) ? 'l’' : 'il ') + t; };
// Cosa dice la riga sopra i tasti, nella scheda del cliente
function testoPassoSollecito(c, k) {
  const q = passoSollecito(c, k), fatti = sollecitiMandati(c.nome, k);
  const mandato = fatti.ultimo ? `Ultimo avviso mandato ${ilGiorno(fatti.ultimo)}` : fatti.chiama ? `Chiamato ${ilGiorno(fatti.chiama)}` : fatti.secondo ? `2° messaggio mandato ${ilGiorno(fatti.secondo)}` : fatti.primo ? `1° messaggio mandato ${ilGiorno(fatti.primo)}` : '';
  if (q === 'chiama') return mandato ? `${mandato} · è ora di telefonare` : 'È ora di telefonare';
  if (q === 'ultimo') return mandato ? `${mandato} · non ha ancora pagato: è ora dell’ultimo avviso` : 'È ora dell’ultimo avviso';
  if (q) return mandato ? `${mandato} · è ora del 2°` : 'È ora di mandare un messaggio';
  if (fatti.chiama && !fatti.ultimo) { const g = GIORNI_DOPO_CHIAMATA - giorniDiLavoroDa(fatti.chiama); return `${mandato} · se non paga, l’ultimo avviso tra ${g === 1 ? '1 giorno' : g + ' giorni'} di lavoro`; }
  return mandato;
}
// Toccando un tasto del sollecito (scheda, avvisi), l'app si ricorda che quel messaggio è partito, o che hai chiamato
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-sol-quale]');
  if (a) segnaSollecito(a.dataset.solNome, a.dataset.solQuale);
});

// Registra un pagamento e restituisce la funzione per annullarlo. lavoro = id del lavoro pagato (facoltativo)
// (1/1) dalPiuVecchio = l'ha scelto lui nella scheda ("Dal più vecchio"): niente aggancio al lavoro con la stessa cifra
function registraPagamento(nome, importo, lavoro = null, nota = '', dalPiuVecchio = false) {
  // (4/12) Cifre senza senso (negative, zero, lettere, oltre un milione) non entrano mai nei conti
  importo = Math.round(Number(importo) * 100) / 100;
  // (12/12) oltre un milione solo se è proprio quello che deve (debiti vecchi già grandi): prima scartava in silenzio e l'avviso diceva "pagato"
  if (!(importo > 0) || (importo > 1e6 && importo > conto(nome).dovuto + 0.005)) return () => {};
  // (4/12) Senza lavoro indicato: se la cifra è esattamente il prezzo di un lavoro fatto e non pagato, è per quel lavoro
  // (il più recente). "Rossi mi ha dato 60 €" paga il taglio erba da 60, non un pezzo del debito vecchio:
  // così il sollecito dopo non dice più "150 € per 2 lavori".
  if (lavoro == null && !dalPiuVecchio) {
    const k = conto(nome);
    const giusto = (k.daPagare || []).filter(l => !l.iniziale && Number(l.prezzo) === Number(importo)).sort((a, b) => b.data.localeCompare(a.data))[0];
    if (giusto) lavoro = giusto.id;
  }
  const p = { nome, data: tra(0), importo };
  if (nota) p.nota = String(nota).trim().slice(0, 60);   // (4/12) "acconto", "in contanti"…: si vede nei Pagamenti della scheda
  if (lavoro != null) p.lavoro = lavoro;
  pagamentoAggiungi(p);
  dbSalva();   // (19/12, collaudo) prima si salvava solo chiudendo la scheda: ricaricando la pagina il pagamento spariva
  return () => { pagamentoRimuovi(p); dbSalva(); };
}

// "Pagato" dalla lista: il cliente paga tutto quello che deve
function segnaPagato(riga) {
  const nome = riga.dataset.nome;
  const { dovuto } = conto(nome);
  if (!dovuto || riga.classList.contains('fatto')) return;   // tocchi ripetuti: ignorati
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (1/1) in sola lettura sale il foglio: prima diceva "pagato" senza salvare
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
const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">' + ICONE['posizione'] + '</svg>';

// (18/12, prova prove/clienti-nuovo) Pagamenti e Lavori a tendina, come nel Profilo: una riga col totale; toccandola
// si apre sotto di sé, una alla volta, con la linea luminosa. schedaAperta = 'pag' | 'lav' | null
let schedaAperta = null;
const tendinaScheda = (id, nome, valore, dentro) => `<div class="pr-voce${schedaAperta === id ? ' aperta' : ''}"><button type="button" class="pr-riga" data-tendina="${id}" aria-expanded="${schedaAperta === id}"><span class="pr-nome">${nome}</span><span class="pr-valore">${valore}</span>${FRECCIA_RIGA}</button>${schedaAperta === id ? `<div class="pr-tendina cl-tendina">${dentro}</div>` : ''}</div>`;

// ======== SCHEDA CLIENTE ========
// (1/1, controllo generale) Una nota lunghissima spingeva giù tutta la scheda: oltre 4 righe si taglia e sotto c'è "Mostra tutto" /
// "Mostra meno" (come gli elenchi che si allungano; resta aperta finché non la chiudi). Le note fino a 4 righe restano com'erano, senza tasto.
// Si misura a schermo (la classe "corta" taglia a 4 righe: se ne resta fuori, è lunga).
const notaScheda = (lunga, aperta) => ({ corta: lunga && !aperta, tasto: lunga, testo: aperta ? 'Mostra meno' : 'Mostra tutto' });
function sistemaNotaScheda() {
  const p = $('cl-note'), b = $('cl-note-tasto'); if (!p || !b || !p.classList) return;
  const chiave = 'scheda-nota:' + schedaNome;
  p.classList.add('corta');
  const stato = notaScheda(p.scrollHeight > p.clientHeight + 1, _elenchiAperti.has(chiave));
  p.classList.toggle('corta', stato.corta);
  b.hidden = !stato.tasto; b.textContent = stato.testo; b.setAttribute('aria-expanded', !stato.corta);
  b.onclick = () => {
    if (_elenchiAperti.has(chiave)) _elenchiAperti.delete(chiave); else _elenchiAperti.add(chiave);
    sistemaNotaScheda();
    if (!_elenchiAperti.has(chiave)) b.scrollIntoView({ block: 'nearest' });   // chiudendo, il tasto resta sotto gli occhi
  };
}
function apriScheda(nome) {
  if (fermaEliminato(nome)) return;
  if (nome !== schedaNome) schedaAperta = null;
  schedaNome = nome;
  disegnaScheda();
  $('scheda').hidden = false; document.body.classList.add('bloccato');
  sistemaNotaScheda();   // (1/1) si misura adesso che la scheda si vede
  $('s-corpo').scrollTop = 0;
}
// (19/12, controllo) aperta dal lavoro: chiudendola si torna al lavoro (prima l'indietro lo saltava e si finiva nel calendario)
let lavoroDaRiaprire = null;
function chiudiScheda() {
  const torna = lavoroDaRiaprire; lavoroDaRiaprire = null;
  $('scheda').hidden = true; document.body.classList.remove('bloccato'); tutto();
  if (torna != null && lavoroDaId(torna)) apriLavoro(torna);
}

// (4/12) Correggere o cancellare un pagamento (prima non si poteva: un "15.000" sbagliato restava per sempre).
// Cifra, giorno, nota e per quale lavoro; si salva con "Salva". Elimina: tieni premuto, poi "Annulla".
function apriPagamento(p) {
  if (!p) return;
  // (1/1) In sola lettura (prova finita, account fermato) il pagamento si APRE per rileggerlo: caselle ferme, niente Elimina;
  // toccando una scelta sale il foglio che spiega. Prima non si apriva nemmeno.
  const guarda = typeof soloLettura === 'function' && !!soloLettura();
  if (fermaEliminato(p.nome)) return;
  let el = $('pag-pop');
  if (!el) { el = document.createElement('div'); el.id = 'pag-pop'; el.className = 'foglio-sfondo'; el.onclick = e => { if (e.target === el) chiudiPagamento(); }; document.body.appendChild(el); }
  const suoi = lavori.filter(l => !l.memo && l.nome === p.nome).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  let lav = p.lavoro != null ? String(p.lavoro) : '';
  let data = p.data;
  // (17/12 sera, prova prove/clienti-tutto) Il titolo dice quale pagamento è; campi a linea, Giorno è una riga,
  // "Per quale lavoro" sono righe con la spunta; un solo tasto pieno (Salva) ed Elimina in fondo tenendo premuto
  const rigaLav = l => `<button type="button" class="p-opz${lav === String(l.id) ? ' si' : ''}" data-lav="${sicuro(l.id)}"><span class="t"><b>${sicuro(l.cosa || 'Lavoro')} · ${dataBreve(l.data)}</b><small>${l.fatto ? 'fatto' : 'da fare'}</small></span>${P_ICONA.spunta}</button>`;
  el.innerHTML = `<div class="foglio pag-foglio" role="dialog" aria-modal="true" aria-labelledby="pag-tit">
    <header class="f-testa gutter"><h2 id="pag-tit">Pagamento del ${sicuro(dataBreve(p.data))}</h2><button class="chiudi" id="pag-chiudi" aria-label="Chiudi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICONE['chiudi']}</svg></button></header>
    <div class="f-corpo gutter cl-pag">
      <p class="p-nota cl-pag-chi">${sicuro(p.nome)}</p>
      ${pCampo('Quanto', `<span class="euro"><input id="pag-importo" inputmode="decimal" autocomplete="off" value="${cifraRotella(+p.importo || 0)}"${guarda ? ' readonly' : ''}><em>€</em></span>`)}
      ${pRiga({ nome: 'Giorno', valore: sicuro(nomeGiorno(p.data)), attr: 'id="pag-giorno"' })}
      ${pCampo('Nota', `<input id="pag-nota" autocomplete="off" value="${sicuro(p.nota || '')}" placeholder="Es. acconto, in contanti"${guarda ? ' readonly' : ''}>`)}
      <span class="cl-etich">Per quale lavoro</span>
      <div class="p-opzioni" id="pag-lavori"><button type="button" class="p-opz${lav === '' ? ' si' : ''}" data-lav=""><span class="t"><b>Dal più vecchio</b></span>${P_ICONA.spunta}</button>${(() => {   // (6/12) 3 + "Mostra altri"; il lavoro già scelto si deve vedere
        const chiave = 'pag-lav:' + pagamenti.indexOf(p);
        if (lav !== '' && suoi.findIndex(l => String(l.id) === lav) >= ELENCO_VISIBILI) _elenchiAperti.add(chiave);
        return elencoEspandibile(chiave, suoi.map(rigaLav));
      })()}</div>
      ${guarda ? '' : `<button type="button" class="p-tasto elimina pag-elimina" id="pag-elimina">${iconaLinea('cestino')}Elimina pagamento <small>· tieni premuto</small></button>`}
    </div></div>`;
  el.hidden = false; document.body.classList.add('bloccato');
  // (30/12) Niente tasto Salva: ogni modifica si salva da sola, come nel resto dell'app. Alla chiusura, se è cambiato qualcosa, c'è "Annulla".
  if (guarda) {
    $('pag-chiudi').onclick = () => { el.hidden = true; if ($('scheda').hidden) document.body.classList.remove('bloccato'); };
    $('pag-lavori').querySelectorAll('[data-lav]').forEach(b => { b.onclick = () => fermaSegnare(); });
    $('pag-giorno').onclick = () => fermaSegnare();
    return;
  }
  const prima = { ...p };
  const applica = () => {
    const v = leggiImporto($('pag-importo').value);
    if (v > 0) p.importo = v;                       // una cifra vuota o zero non si salva: resta quella di prima
    p.data = data;
    const nota = $('pag-nota').value.trim(); if (nota) p.nota = nota; else delete p.nota;
    if (lav) p.lavoro = isNaN(+lav) ? lav : +lav; else delete p.lavoro;
    dbSalva();
  };
  $('pag-importo').onchange = applica; $('pag-nota').onchange = applica;
  $('pag-chiudi').onclick = () => {
    applica(); chiudiPagamento();
    if (JSON.stringify(p) !== JSON.stringify(prima)) avvisa('Pagamento corretto', { etichetta: 'Annulla', fai: () => { Object.keys(p).forEach(x => delete p[x]); Object.assign(p, prima); chiudiPagamento(); } });
  };
  $('pag-lavori').querySelectorAll('[data-lav]').forEach(b => { b.onclick = () => { lav = b.dataset.lav; $('pag-lavori').querySelectorAll('[data-lav]').forEach(x => x.classList.toggle('si', x === b)); applica(); }; });
  $('pag-giorno').onclick = () => scegliGiorno(data, d => { data = d; $('pag-giorno').querySelector('.valore').textContent = nomeGiorno(d); applica(); }, { titolo: 'Giorno del pagamento' });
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
  $('s-nome').innerHTML = sicuro(c.nome);   // il nome si legge grande nella testa della scheda, accanto al tondo

  const { testo: ritardo, classe } = etichettaRitardo(k);
  // Parte già pagata dei lavori ancora aperti (acconti)
  const lordo = arrotonda(k.daPagare.reduce((s, l) => s + l.prezzo, 0));
  const acconto = arrotonda(lordo - k.dovuto);
  // (4/12) Pagato più di tutti i lavori fatti (es. "15.000" invece di "150" confermato due volte): si vede
  const totPagato = arrotonda(pagamenti.filter(p => p.nome === schedaNome).reduce((s, p) => s + p.importo, 0));
  // (1/1) "in più" è quello che avanza davvero (conto().inPiu): un acconto per un lavoro da fare non è un credito
  const credito = k.inPiu || 0;
  // (17/12 sera, prova prove/clienti-tutto) "Ti deve" senza riquadro: la cifra, un tasto pieno (Pagato tutto) e "In parte"
  // col bordo; il sollecito sotto, col passo giusto. "In parte" apre la casella della cifra e, con più lavori, per quale.
  // (18/12, prova prove/clienti-nuovo) Col passo "Chiama" niente tasto grosso: il telefono in alto si illumina e,
  // toccandolo, l'app si ricorda che hai chiamato. I messaggi (1°, 2°, ultimo avviso) restano col loro tasto WhatsApp.
  const qSol = classe ? passoSollecito(c, k) : null, oraChiama = qSol === 'chiama' && telefoniDi(c.tel).length > 0;
  const passo = classe ? testoPassoSollecito(c, k) : '', tastoSol = classe && !oraChiama ? tastiSollecito(c, k) : '';
  const dovuto = k.dovuto
    ? `<div class="cl-deve">
        <div class="cl-deve-riga"><span>Ti deve</span><span class="rit${classe}">${ritardo}</span></div>
        <strong>${euro(k.dovuto)}</strong>
        <small>${k.daPagare.length === 1 ? '1 lavoro da pagare' : `${k.daPagare.length} lavori da pagare`}${acconto ? ` · su questi ha già dato ${euro(acconto)}` : ''}</small>
        <div class="cl-due" id="s-tasti"><button type="button" class="p-tasto pieno" id="s-tutto">Pagato tutto</button><button type="button" class="p-tasto bordo" id="s-apri-parte">In parte</button></div>
        <div class="cl-parte" id="s-parte" hidden>
          ${pCampo('Quanto ti ha dato?', `<span class="euro"><input id="s-importo" inputmode="decimal" autocomplete="off" placeholder="Es. 100"><em>€</em></span>`)}
          <p class="cl-errore" id="s-errore" hidden></p>
          ${k.daPagare.length > 1 ? `<span class="cl-etich">Per quale lavoro?</span><div class="p-opzioni" id="s-per">${elencoEspandibile('scheda-per:' + schedaNome, [
            `<button type="button" class="p-opz si" data-l=""><span class="t"><b>Dal più vecchio</b></span>${P_ICONA.spunta}</button>`,
            ...k.daPagare.map(l => `<button type="button" class="p-opz" data-l="${sicuro(l.id)}"><span class="t"><b>${sicuro(l.cosa || 'Lavoro')} · ${dataBreve(l.data)}</b><small>${euro(l.resta != null ? l.resta : l.prezzo)}</small></span>${P_ICONA.spunta}</button>`)])}</div>` : ''}
          <button type="button" class="p-tasto pieno" id="s-segna">Segna pagato</button>
          <button type="button" class="p-link" id="s-lascia">Lascia stare</button>
        </div>
        ${(passo || tastoSol) && !oraChiama ? `<div class="cl-sol" id="s-sollecito"><p>${passo}</p>${tastoSol}</div>` : ''}
      </div>`
    : `<div class="cl-ok">${P_ICONA.spunta}<span>Tutto pagato${credito > 0 ? ` <small>· ha dato ${euro(credito)} in più</small>` : ''}</span></div>`;
  // (4/12) I pagamenti, uno per uno. (15/12) solo l'ultimo + Mostra altri. Toccandone uno si corregge o si toglie
  const suoiPag = pagamenti.filter(p => p.nome === schedaNome).sort((a, b) => b.data.localeCompare(a.data));
  const pagHtml = suoiPag.length ? tendinaScheda('pag', 'Pagamenti', `${euro(totPagato)} · ${suoiPag.length}`,
    elencoEspandibile('scheda-pag:' + schedaNome, suoiPag.map(p => `<button type="button" class="cl-voce" data-pag="${pagamenti.indexOf(p)}" aria-label="Correggi il pagamento del ${dataBreve(p.data)}"><span class="sx"><b>${dataBreve(p.data)}${p.nota ? ` · ${sicuro(p.nota)}` : ''}</b>${copertoDa(k, p)}</span><span class="dx"><b>${euro(p.importo)}</b></span>${P_ICONA.freccia}</button>`), { visibili: 3 })) : '';

  // Storico: tutti i lavori fatti, i più recenti in alto.
  // Per ognuno: data, lavoro, euro e dopo quanti giorni ha pagato (dal giorno del lavoro).
  const giorniTra = (da, a) => Math.round((daIso(a) - daIso(da)) / 86400000);
  const dopo = g => g <= 0 ? 'pagato subito' : g === 1 ? 'pagato dopo 1 giorno' : `pagato dopo ${g} giorni`;
  const stato = l => {
    const s = k.saldati.find(x => x.id === l.id);
    if (s) return `<small class="ok">${dopo(giorniTra(l.data, s.pagatoIl))}</small>`;
    const a = k.daPagare.find(x => x.id === l.id);
    if (!a) return '<small>senza prezzo</small>';
    const g = Math.max(0, giorniTra(l.data, tra(0)));   // (1/1) mai "da -3 giorni" (lavoro di un giorno futuro segnato fatto)
    const cl = g > soglie.rosso ? 'alto' : g > soglie.arancio ? 'medio' : '';
    return a.resta < a.prezzo
      ? `<small class="${cl}">pagati ${euro(arrotonda(a.prezzo - a.resta))} · restano ${euro(a.resta)}</small>`
      : `<small class="${cl}">da pagare · ${g === 0 ? 'da oggi' : g === 1 ? 'da 1 giorno' : `da ${g} giorni`}</small>`;
  };
  const fatti = lavori.filter(l => l.nome === schedaNome && l.fatto).sort((a, b) => b.data.localeCompare(a.data));
  const daFare = lavori.filter(l => l.nome === schedaNome && !l.fatto).sort((a, b) => a.data.localeCompare(b.data));
  const storico = fatti.map(l => {
    const u = utileDi(l);
    return `<button type="button" class="cl-voce" data-id="${sicuro(l.id)}" data-fatto="1"><span class="sx"><b>${sicuro(l.cosa || 'Lavoro')}${l.iniziale ? ' <span class="cl-etichetta">debito di prima</span>' : ''}</b><small>${dataBreve(l.data)}${l.oreVere != null ? ` · ${fmtDurata(l.oreVere)}` : ''}${u != null ? ` · guadagno ${euro(u)}` : ''}</small></span>
      <span class="dx"><b>${euro(l.prezzo || 0)}</b>${stato(l)}</span></button>`;
  });
  const righeDF = daFare.map(l => `<button type="button" class="cl-voce" data-id="${sicuro(l.id)}"><span class="sx"><b>${sicuro(l.cosa || 'Lavoro')}</b><small>${dataBreve(l.data)}${k.acconti && k.acconti[l.id] ? ` · acconto ${euro(k.acconti[l.id])}${l.prezzo ? `, restano ${euro(Math.max(0, l.prezzo - k.acconti[l.id]))}` : ''}` : ''}</small></span><span class="dx"><b>${l.prezzo ? euro(l.prezzo) : '—'}</b><small class="dafare">da fare</small></span></button>`);   // (4/12) acconto messo da parte
  const tutteRighe = [...righeDF, ...storico];
  // Con questo cliente: quanto valgono i lavori fatti, quanto sono costati, quanto resta (una riga di tre numeri)
  const conCosti = fatti.filter(l => costiDi(l) != null);
  const ricavi = arrotonda(fatti.reduce((t, l) => t + (l.prezzo || 0), 0));
  // (19/12) sulla riga Lavori il totale di tutti i lavori: pagati, ancora da pagare e da fare (prima solo i fatti, ma il numero li contava tutti)
  // (19/12, titolare) i lavori fatti e quelli da fare fino a oggi: senza i ripetuti dei prossimi mesi (prima 1.590 € · 53 per un cliente da 30 €)
  const finoOggi = [...fatti, ...daFare.filter(l => l.data <= tra(0))];
  const totLavori = arrotonda(finoOggi.reduce((t, l) => t + (l.prezzo || 0), 0));
  const spese = arrotonda(conCosti.reduce((t, l) => t + costiDi(l), 0));
  // (17/12 sera, report occhi nuovi) Senza costi segnati solo "Lavori": niente caselle "—" e niente frase da leggere
  const resa = fatti.length ? `<div class="cl-resa"><div><small>Lavori</small><b>${euro(ricavi)}</b></div>${conCosti.length ? `<div><small>Costi</small><b>${euro(spese)}</b></div><div><small>Guadagno</small><b class="${ricavi - spese < 0 ? 'perdita' : 'utile'}">${euro(arrotonda(ricavi - spese))}</b></div>` : ''}</div>
    ${conCosti.length && conCosti.length < fatti.length ? pNota(`Costi su ${conCosti.length} lavor${conCosti.length === 1 ? 'o' : 'i'} di ${fatti.length}`) : ''}` : '';

  // (17/12 sera, richiesta del titolare) Il bagliore sfumato in cima: arancione se è in ritardo, rosso se molto,
  // il colore dell'app se è in regola, verde se ha pagato tutto
  const luce = !k.dovuto ? 'pagato' : classe.trim() || 'regola';
  const cl = sicuro(coloreCli(c));   // (1/1) ripulito, come nell'elenco
  const bElimina = $('s-elimina');   // Elimina cliente sta in fondo alla scheda (vocabolario 17): si sposta, non si ricrea
  $('s-corpo').innerHTML = `
    <div class="cl-alto ${luce}">
      <div class="cl-eroe"><span class="cl-tondo grande"${cl ? ` style="--c:${cl}"` : ''} aria-hidden="true">${sicuro(iniziali(c.nome))}</span>
        <div class="cl-eroe-testi"><b>${sicuro(c.nome)}</b>${c.tipo !== TIPI[0] || c.dove ? `<small>${c.tipo !== TIPI[0] ? sicuro(c.tipo) + (c.dove ? ' · ' : '') : ''}${sicuro(c.dove || '')}</small>` : ''}</div></div>
      <div class="cl-info">
        ${telefoniDi(c.tel).map((t, n) => `<div class="cl-tel"><span>${sicuro(t)}${oraChiama && !n ? `<small class="cl-ora-chiama">${passo}</small>` : ''}</span><a class="chiama${oraChiama && !n ? ' ora' : ''}" href="tel:${t.replace(/[^\d+]/g, '')}"${oraChiama && !n ? attributiSollecito({ sol: { nome: c.nome, quale: 'chiama' } }) : ''} aria-label="Chiama ${sicuro(t)}">${IC_CHIAMA}</a><a class="wa" href="https://wa.me/${numeroWhatsApp(t)}" target="_blank" rel="noopener" aria-label="Scrivi su WhatsApp a ${sicuro(t)}">${IC_WHATSAPP}</a></div>`).join('')}
        ${c.ripeti && c.ripeti !== 'no' ? `<div class="cl-tel cl-dato"><span class="cl-dato-n">Si ripete</span><span>${c.ripeti.startsWith('custom:') ? 'Si ripete, personalizzato' : sicuro(RIPETI[c.ripeti]?.nome || c.ripeti)}${c.ripetiFino && chiedeFinoA(c.ripeti) ? ' fino al ' + dataBreve(c.ripetiFino) : ''}</span></div>` : ''}
        ${c.note ? `<p class="cl-note" id="cl-note">${sicuro(c.note)}</p><button type="button" class="esp-tasto cl-note-tasto" id="cl-note-tasto" aria-expanded="false" hidden>Mostra tutto</button>` : ''}
      </div>
      ${dovuto}
    </div>
    <div class="cl-tendine">${pagHtml}${tendinaScheda('lav', 'Lavori', `${totLavori ? euro(totLavori) + ' · ' : ''}${finoOggi.length}`, resa + (tutteRighe.length ? elencoEspandibile('scheda-lav:' + schedaNome, tutteRighe, { visibili: 3 }) : '<p class="cl-vuoto">Ancora nessun lavoro</p>'))}</div>`;
  $('scheda').querySelector('.foglio').dataset.luce = luce;
  sistemaNotaScheda();
  if (bElimina) $('s-corpo').appendChild(bElimina);
  $('s-corpo').querySelectorAll('[data-tendina]').forEach(b => { b.onclick = () => {
    schedaAperta = schedaAperta === b.dataset.tendina ? null : b.dataset.tendina; disegnaScheda();
    const r = $('s-corpo').querySelector(`[data-tendina="${schedaAperta}"]`);
    if (r) setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  }; });
  $('s-corpo').querySelectorAll('.cl-voce[data-id]').forEach(b => { b.onclick = () => apriLavoro(+b.dataset.id, b.dataset.fatto ? 'report' : undefined); });
  contaNumero(document.querySelector('#scheda .cl-deve strong'), 'scheda:' + schedaNome, k.dovuto);   // "Ti deve" scende contando

  document.querySelectorAll('#scheda .cl-voce[data-pag]').forEach(b => { b.onclick = () => apriPagamento(pagamenti[+b.dataset.pag]); });   // (4/12) un pagamento si corregge o si cancella
  if (!k.dovuto) return;
  $('s-tutto').onclick = () => pagaTutto($('s-tutto'));
  const parte = aperta => {
    $('s-parte').hidden = !aperta; $('s-tasti').hidden = aperta;
    if ($('s-sollecito')) $('s-sollecito').hidden = aperta;
    if (aperta) setTimeout(() => $('s-importo').focus(), 50);
  };
  $('s-apri-parte').onclick = () => parte(true);
  $('s-lascia').onclick = () => { $('s-errore').hidden = true; parte(false); };
  $('s-segna').onclick = pagaParte;
  pagaPer = null;
  if ($('s-per')) $('s-per').querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { pagaPer = b.dataset.l === '' ? null : +b.dataset.l; $('s-per').querySelectorAll('[data-l]').forEach(x => x.classList.toggle('si', x === b)); }; });
}

function pagaTutto(b) {
  if (b.disabled) return;                       // tocchi ripetuti: ignorati
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (1/1) in sola lettura sale il foglio: prima diceva "pagato 150 €" senza salvare
  const nome = schedaNome, { dovuto } = conto(nome);
  vibraConferma();
  const annulla = registraPagamento(nome, dovuto);
  disegnaScheda();
  avvisa(`${nome}: pagato ${euro(dovuto)}`, { etichetta: 'Annulla', fai: () => { annulla(); if (schedaNome === nome) disegnaScheda(); disegnaClienti(); } });
}

let pagaPer = null;   // lavoro scelto in "Pagato in parte" (null = dal più vecchio)
function pagaParte() {
  if (typeof fermaSegnare === 'function' && fermaSegnare()) return;   // (1/1) come Pagato tutto
  const nome = schedaNome, { dovuto } = conto(nome);
  const importo = leggiPrezzo($('s-importo').value);
  const errore = !(importo > 0) ? 'Scrivi quanto ti ha dato (es. 100)'
    : importo > dovuto ? `È più di quanto deve (${euro(dovuto)})` : '';
  $('s-errore').textContent = errore; $('s-errore').hidden = !errore;
  if (errore) return;
  const annulla = registraPagamento(nome, importo, pagaPer, '', pagaPer == null);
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

// (28/12, il titolare) Eliminare un cliente NON toglie dai Conti i soldi che ti ha già dato: quelli sono guadagnati e restano.
// - Ha pagato tutto: si elimina subito, senza domande (con Annulla nell'avviso).
// - Ti deve ancora dei soldi: l'app lo ricorda e chiede. Se lo elimini, quello che non ha pagato non si conta più.
// Come: i suoi lavori fatti e pagati restano nei dati col segno `eliminato` (per la parte pagata), e così i suoi pagamenti.
// Chi ha solo lavori col segno non è più un cliente (clientiConosciuti li salta). Via i lavori da fare e quelli mai pagati.
// (28/12 sera, il titolare) Quello che resta cambia nome: "Cliente eliminato #1", poi #2, #3… Così il nome vero sparisce dall'app,
// e un cliente nuovo con lo stesso nome parte da zero.
function nomeClienteEliminato() {
  let n = 0;
  for (const x of [...lavori, ...pagamenti]) { const m = /^Cliente eliminato #(\d+)$/.exec(x.nome || ''); if (m) n = Math.max(n, +m[1]); }
  return 'Cliente eliminato #' + (n + 1);
}
async function eliminaCliente() {
  const nome = schedaNome;
  const k = conto(nome), deve = arrotonda(k.dovuto || 0);
  if (deve > 0) {
    const ok = await chiediConferma({ titolo: `${nome} ti deve ancora ${euro(deve)}`, si: 'Elimina lo stesso', no: 'Tienilo',
      testo: 'Se lo elimini, questi soldi non si contano più e l’app non te li ricorda. Quelli che ti ha già dato restano nei Conti.' });
    if (!ok || schedaNome !== nome) return;
  }
  const nLav = lavori.filter(l => l.nome === nome).length;
  const cronoSalvato = cronometro && cronometro.nome === nome ? cronometro : null;   // il cronometro acceso su di lui si spegne
  if (cronoSalvato) cronometro = null;
  const jobsSalvati = lavori.filter(l => l.nome === nome);
  const extraSalvato = extra[nome] ? { ...extra[nome] } : null;
  // quello che resta per i Conti: i lavori pagati, e di quelli pagati a metà solo la parte pagata
  const resta = new Map(k.daPagare.map(l => [l.id, arrotonda(l.prezzo - l.resta)]));
  const storia = jobsSalvati.filter(l => l.fatto && l.prezzo && !l.memo && (!resta.has(l.id) || resta.get(l.id) > 0))
    .map(l => ({ ...l, eliminato: true, ...(resta.has(l.id) ? { prezzo: resta.get(l.id) } : {}) }));
  const nuovoNome = storia.length || pagamenti.some(p => p.nome === nome) ? nomeClienteEliminato() : '';   // senza storia non si consuma un numero
  // i dati della persona non restano: telefono, colore e note stanno in `extra` (cancellato sotto); dai lavori via indirizzo e note
  for (const l of storia) { l.nome = nuovoNome; l.dove = ''; delete l.note; }

  lavoriRimuoviDi(nome);
  lavoriRipristina(storia);
  if (nuovoNome) pagamentiRinominaCliente(nome, nuovoNome);
  delete extra[nome];

  chiudiScheda();
  avvisa(`${nome} eliminato${nLav ? ` (${nLav === 1 ? '1 lavoro' : nLav + ' lavori'})` : ''}`, {
    etichetta: 'Annulla',
    fai: () => {
      if (nuovoNome) { lavoriRimuoviDi(nuovoNome); pagamentiRinominaCliente(nuovoNome, nome); }
      lavoriRimuoviDi(nome);
      lavoriRipristina(jobsSalvati);
      if (extraSalvato) extra[nome] = extraSalvato;
      if (cronoSalvato && !cronometro) cronometro = cronoSalvato;
      tutto();
    }
  });
}
$('c-cerca').addEventListener('input', disegnaClienti);

// ---- Scheda del lavoro ----
let lavoroAperto = null; let lavoroModo = 'modifica';