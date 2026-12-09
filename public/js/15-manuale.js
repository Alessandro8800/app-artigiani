// ======== GUIDA (5/12, il manuale: prove/manuale.html; rifatta il 7/12 come percorso: prove/guida-proposte.html, proposta A) ========
// Impostazioni → Come si usa → Guida completa. In cima "Le 10 cose da sapere" con una barra; sotto, il resto per argomento.
// Ogni articolo: due righe che dicono tutto, un disegnino se serve, e i dettagli chiusi che si aprono col dito.
// Tutto dentro l'app: funziona anche senza internet. I testi stanno in 16/17/18-manuale-*.js (capitoli 1-7, 8-13, 14-19).

const MANUALE = [];
const MANUALE_AGGIORNATO = '5 dicembre 2026';
const GRUPPI_MANUALE = ['Per cominciare', 'Tutti i giorni', 'I soldi', 'Impostazioni e dati', 'Aiuto'];

// ---- Piccoli aiuti per scrivere gli articoli ----
const mP = t => `<p>${t}</p>`;
const mH = t => `<h2>${t}</h2>`;
const mH3 = t => `<h3>${t}</h3>`;
// Titolo con icona (le sezioni di "Cosa capisce: tutte le frasi": prima era il foglio "Cosa puoi dire a Parla")
const ICONE_FRASI = {
  lavoro: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  ripete: '<path d="M4 12a8 8 0 0114-5.3M20 4v5h-5M20 12a8 8 0 01-14 5.3M4 20v-5h5"/>',
  pagamento: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  spesa: '<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  promemoria: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0"/>',
  sposta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  ore: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  preventivo: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  domanda: '<path d="M4 5h16v11H9l-5 4z"/><path d="M10 8.5a2 2 0 113 1.7c-.6.4-1 .8-1 1.5M12 13.5v.5"/>',
};
const mHIc = (ic, t) => `<h2 class="mn-h-ic"><span class="mn-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE_FRASI[ic]}</svg></span>${t}</h2>`;
const mPassi = (...l) => `<ol class="mn-passi">${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
const mElenco = (...l) => `<ul class="mn-elenco">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
const mVoce = (frase, cosa = '') => `<div class="mn-voce">"${frase}"${cosa ? `<small>${cosa}</small>` : ''}</div>`;
const mBox = tipo => t => `<div class="mn-box ${tipo}"><svg viewBox="0 0 24 24" aria-hidden="true">${{ info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>', att: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17v.5"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' }[tipo]}</svg><span>${t}</span></div>`;
const mInfo = mBox('info'), mAtt = mBox('att'), mOk = mBox('ok');
const mTab = (testa, ...righe) => `<table class="mn-tab"><tr>${testa.map(x => `<th>${x}</th>`).join('')}</tr>${righe.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const mT = t => `<span class="mn-tasto">${t}</span>`;
const mL = (id, testo) => `<button type="button" class="mn-link" data-art="${id}">${testo}</button>`;
const capitolo = c => { MANUALE.push(c); };


// ---- (7/12) Il percorso: le 10 cose da sapere, e il resto diviso per argomento ----
// Scelto dal titolare in prove/guida-proposte.html (proposta A): una barra sottile e una spunta su quelle lette,
// articoli corti con i dettagli chiusi, niente numeri grossi, niente "Articolo successivo".
const DIECI_COSE = ['inizio-cose', 'inizio-home', 'parla-come', 'parla-frasi', 'parla-male', 'conf-perche', 'lav-carta', 'pag-quando', 'sol-whatsapp', 'conti-numeri'];
const ARGOMENTI_MANUALE = [
  { id: 'a-parla', t: 'Parla e Conferme', sotto: 'dire le cose, controllarle', ic: 'mic', cap: ['parla', 'conferme'] },
  { id: 'a-giorni', t: 'Calendario e lavori', sotto: 'viste, lavori, ore, promemoria, avvisi', ic: 'lavoro', cap: ['calendario', 'lavori', 'tempo', 'promemoria', 'avvisi'] },
  { id: 'a-clienti', t: 'Clienti e solleciti', sotto: 'scheda, rubrica, messaggi', ic: 'persone', cap: ['clienti', 'solleciti'] },
  { id: 'a-soldi', t: 'Soldi', sotto: 'pagamenti, conti, spese, tasse', ic: 'pagamento', cap: ['pagamenti', 'conti', 'spese'] },
  { id: 'a-prev', t: 'Preventivi', sotto: 'prezzi, PDF, WhatsApp', ic: 'preventivo', cap: ['preventivi'] },
  { id: 'a-imp', t: 'Impostazioni e dati', sotto: 'primi passi, notifiche, copia dei dati', ic: 'ingranaggio', cap: ['inizio', 'notifiche', 'impostazioni', 'dati'] },
  { id: 'a-aiuto', t: 'Problemi e parole', sotto: 'quando qualcosa non va', ic: 'domanda', cap: ['problemi', 'glossario'] },
];
ICONE_FRASI.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>';
ICONE_FRASI.persone = '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 010 7M18 14c2 .6 3 2.6 3 6"/>';
ICONE_FRASI.ingranaggio = '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>';
const icPiccola = n => `<svg class="mn-icp" viewBox="0 0 24 24" aria-hidden="true">${ICONE_FRASI[n] || ''}</svg>`;

// Disegnini: il pezzo vero dell'app in piccolo, così si capisce al volo (niente foto da rifare a ogni cambiamento)
const DISEGNI_MANUALE = {
  avviso: '<div class="mn-dis"><div class="mn-d-avviso"><span>Rossi: taglio prato sab 5 alle 9 · 100 €</span><b>Annulla</b></div><small>il messaggio in basso: dice cosa ho fatto</small></div>',
  domanda: '<div class="mn-dis"><div class="mn-d-dom">Per quale cliente?<div><span>Rossi</span><span>Bianchi</span></div></div><small>se non è sicuro, chiede con dei tasti</small></div>',
  conferme: '<div class="mn-dis"><div class="mn-d-avviso"><span>Da confermare: manca il giorno</span></div><div class="mn-d-tasto">✓ Conferme <i>1</i></div><small>quello che non è sicuro aspetta qui</small></div>',
  carta: '<div class="mn-dis"><div class="mn-d-carta"><b>Rossi Mario</b><span>9:00 · Taglio prato · 100 €</span><div><i>Vai</i><i>▶ Inizia</i><i>✓ Fatto</i></div></div><small>la carta di un lavoro, sotto il calendario</small></div>',
  sollecito: '<div class="mn-dis"><div class="mn-d-carta"><b>Bruni Paolo <em>da 25 giorni</em></b><span>ti deve 240 €</span><div><i class="pieno">Manda il sollecito</i></div></div><small>arancione o rosso: è ora di chiedere</small></div>',
};
const DISEGNO_ART = { 'parla-come': 'avviso', 'parla-male': 'avviso', 'parla-frasi': 'domanda', 'conf-perche': 'conferme', 'lav-carta': 'carta', 'sol-whatsapp': 'sollecito' };

// ---- Dove sono gli articoli ----
const artManuale = id => { for (const c of MANUALE) { const a = c.art.find(x => x.id === id); if (a) return { c, a }; } return null; };
const testoSemplice = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const argomentoDi = c => ARGOMENTI_MANUALE.find(g => g.cap.includes(c.id));

// ---- Ricerca: titolo e testo, senza accenti; prima i titoli ----
function cercaManuale(q) {
  // senza l'ultima vocale: "acconto" trova anche "acconti", "lavoro" anche "lavori"
  const parole = normalizza(q).split(/\s+/).filter(p => p.length > 1).map(p => p.length > 4 ? p.replace(/[aeiou]$/, '') : p);
  if (!parole.length) return [];
  const out = [];
  for (const c of MANUALE) for (const a of c.art) {
    const tit = normalizza(a.t), tutto = normalizza(a.t + ' ' + (a.breve || []).join(' ') + ' ' + testoSemplice(a.c) + ' ' + (a.faq || []).flat().join(' ') + ' ' + (a.parole || ''));
    if (!parole.every(p => tutto.includes(p))) continue;
    const punti = parole.reduce((s, p) => s + (tit.includes(p) ? 10 : 0) + (normalizza((a.breve || []).join(' ')).includes(p) ? 3 : 0) + 1, 0);
    out.push({ c, a, punti });
  }
  return out.sort((x, y) => y.punti - x.punti).slice(0, 25);
}

// ---- Cosa ha già letto (solo su questo telefono) ----
function lettiManuale() { try { return new Set(JSON.parse(localStorage.getItem('manualeLetti') || '[]')); } catch (e) { return new Set(); } }
function segnaLetto(id) { const l = lettiManuale(); if (l.has(id)) return; l.add(id); try { localStorage.setItem('manualeLetti', JSON.stringify([...l])); } catch (e) { /* niente */ } }
function utiliManuale() { try { return JSON.parse(localStorage.getItem('manualeUtile') || '{}'); } catch (e) { return {}; } }
function ricordaUtile(id, v) { const u = utiliManuale(); u[id] = v; try { localStorage.setItem('manualeUtile', JSON.stringify(u)); } catch (e) {} }

// ---- Il testo dell'articolo: l'inizio sempre aperto, ogni titolo diventa una parte che si apre col dito ----
// Aperta da sola: la prima parte con dei passi ("Come si fa"), o l'unica parte. Il resto c'è tutto, ma chiuso.
function partiArticolo(html) {
  const pezzi = String(html).split(/(?=<h2[ >])/);
  const inizio = pezzi[0].startsWith('<h2') ? '' : pezzi.shift();
  const parti = pezzi.map(p => { const fine = p.indexOf('</h2>'); return { tit: p.slice(p.indexOf('>') + 1, fine), corpo: p.slice(fine + 5), ic: /mn-h-ic/.test(p.slice(0, 30)) }; });
  const aperta = parti.length === 1 ? 0 : parti.findIndex(p => p.corpo.includes('mn-passi'));
  return inizio + parti.map((p, i) => `<details class="mn-parte"${i === aperta ? ' open' : ''}><summary>${p.tit.replace(/<span class="mn-ic">/, '<span class="mn-ic mn-ic-p">')}</summary><div class="mn-parte-c">${p.corpo}</div></details>`).join('');
}

// ---- La finestra della guida ----
let _mnPila = [], _mnCerca = '', _mnDopo = null;
// artId: si apre direttamente su quell'articolo. dopo: cosa fare quando si chiude (il tutorial propone i clienti)
function apriManuale(artId, dopo = null) {
  _mnDopo = dopo;
  let el = $('manuale');
  if (!el) {
    // nasce nascosta: così quando si apre (hidden = false) il gesto "indietro" del telefono la vede anche la prima volta
    el = document.createElement('div'); el.id = 'manuale'; el.className = 'foglio-sfondo'; el.hidden = true;
    el.innerHTML = '<div class="foglio mn-foglio" role="dialog" aria-modal="true" aria-label="Guida"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-art]'), g = e.target.closest('[data-arg]'), c = e.target.closest('[data-cap]');
      if (a) { vaiManuale({ v: 'art', id: a.dataset.art }); return; }
      if (g) { vaiManuale({ v: 'arg', id: g.dataset.arg }); return; }
      if (c) { const arg = argomentoDi(MANUALE.find(x => x.id === c.dataset.cap) || {}); if (arg) vaiManuale({ v: 'arg', id: arg.id }); return; }
      const u = e.target.closest('[data-utile]');
      if (u) { ricordaUtile(u.dataset.id, u.dataset.utile); const p = u.parentElement; p.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === u)); }
    });
    scorriPerTornare(el);
  }
  _mnPila = [{ v: 'indice' }]; _mnCerca = '';
  if (artId) _mnPila.push({ v: 'art', id: artId });
  el.hidden = false; document.body.classList.add('bloccato');
  disegnaManuale();
}
function chiudiManuale() {
  const el = $('manuale'); if (el) el.hidden = true; document.body.classList.remove('bloccato');
  const dopo = _mnDopo; _mnDopo = null; if (dopo) setTimeout(dopo, 250);
}
function vaiManuale(s) { _mnPila.push(s); disegnaManuale(); }
function indietroManuale() { if (_mnPila.length > 1) { _mnPila.pop(); disegnaManuale(true); } else chiudiManuale(); }
// L'"indietro" del telefono (11-gesti): dentro la guida torna alla pagina di prima; chiude solo dalla prima pagina
function manualeTornaIndietro() {
  const el = $('manuale');
  if ((el && el.hidden === true) || _mnPila.length < 2) return false;
  indietroManuale(); return true;
}
// Dito da sinistra verso destra = indietro (non dal bordo: lì è già il gesto del telefono)
function scorriPerTornare(el) {
  let t0 = null;
  el.addEventListener('touchstart', e => {
    const t = e.touches[0];
    t0 = (t.clientX < 24 || e.target.closest('input, textarea, .mn-tab, .mn-tab-wrap')) ? null : { x: t.clientX, y: t.clientY, ms: Date.now() };
  }, { passive: true });
  el.addEventListener('touchend', e => {
    if (!t0) return;
    const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = Math.abs(t.clientY - t0.y), ms = Date.now() - t0.ms; t0 = null;
    if (dx > 70 && dx > dy * 2 && ms < 700) indietroManuale();
  }, { passive: true });
}

const IC_INDIETRO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const IC_AVANTI = '<svg class="mn-freccia" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const rigaArt = (a, letti, prossimo) => `<button type="button" class="mn-riga${prossimo ? ' prossimo' : ''}" data-art="${a.id}"><span class="mn-pallino${letti.has(a.id) ? ' letto' : ''}"></span><span class="mn-tx">${a.t}</span></button>`;
function disegnaManuale(tornando = false) {
  const foglio = $('manuale').querySelector('.mn-foglio'), s = _mnPila[_mnPila.length - 1], letti = lettiManuale();
  const prima = _mnPila[_mnPila.length - 2];
  const dietro = !prima ? 'Impostazioni' : prima.v === 'indice' ? 'Guida' : prima.v === 'arg' ? ARGOMENTI_MANUALE.find(g => g.id === prima.id)?.t : 'Indietro';
  let corpo = '';
  if (s.v === 'indice') {
    const dieci = DIECI_COSE.map(id => artManuale(id)).filter(Boolean).map(r => r.a);
    const fatti = dieci.filter(a => letti.has(a.id)).length, prossimo = dieci.find(a => !letti.has(a.id));
    corpo = `<h1 class="mn-tit">Guida</h1>
      <label class="mn-cerca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="mn-q" type="search" placeholder='Cerca: "acconto", "sposta"…' value="${sicuro(_mnCerca)}" autocomplete="off" enterkeyhint="search"></label>
      <div id="mn-risultati"></div>
      <div id="mn-normale"${_mnCerca ? ' hidden' : ''}>
        <div class="mn-gruppo">Le 10 cose da sapere</div>
        <div class="mn-prog"><span class="mn-prog-barra"><i style="width:${Math.round(fatti / dieci.length * 100)}%"></i></span><span>${fatti === dieci.length ? 'Tutte lette' : `${fatti} di ${dieci.length}`}</span></div>
        <div class="mn-righe">${dieci.map(a => rigaArt(a, letti, a === prossimo)).join('')}</div>
        <div class="mn-gruppo">Tutto il resto</div>
        <div class="mn-righe">${ARGOMENTI_MANUALE.map(g => `<button type="button" class="mn-riga" data-arg="${g.id}">${icPiccola(g.ic)}<span class="mn-tx">${g.t}<small>${g.sotto}</small></span>${IC_AVANTI}</button>`).join('')}</div>
      </div>`;
  } else if (s.v === 'arg') {
    const g = ARGOMENTI_MANUALE.find(x => x.id === s.id);
    const caps = g.cap.map(id => MANUALE.find(c => c.id === id)).filter(Boolean);
    const tutti = caps.flatMap(c => c.art), fatti = tutti.filter(a => letti.has(a.id)).length;
    corpo = `<h1 class="mn-tit">${g.t}</h1>
      <div class="mn-prog"><span class="mn-prog-barra"><i style="width:${Math.round(fatti / tutti.length * 100)}%"></i></span><span>${fatti} di ${tutti.length}</span></div>
      ${caps.map(c => `<div class="mn-gruppo">${c.t}</div><div class="mn-righe">${c.art.map(a => rigaArt(a, letti, false)).join('')}</div>`).join('')}`;
  } else {
    const r = artManuale(s.id);
    if (!r) { corpo = '<p class="mn-sotto">Articolo non trovato.</p>'; }
    else {
      const { a } = r, utile = utiliManuale()[a.id];
      segnaLetto(a.id);
      const vedi = (a.vedi || []).map(id => artManuale(id)).filter(Boolean).slice(0, 3);
      corpo = `<article class="mn-art">
        <h1 class="mn-tit">${a.t}</h1>
        ${a.breve && a.breve.length ? `<p class="mn-lead">${a.breve.join(' ')}</p>` : ''}
        ${DISEGNO_ART[a.id] ? DISEGNI_MANUALE[DISEGNO_ART[a.id]] : ''}
        <div class="mn-corpo">${partiArticolo(a.c)}
        ${a.faq && a.faq.length ? `<details class="mn-parte"><summary>Domande frequenti</summary><div class="mn-parte-c">${a.faq.map(([q, r2]) => `<p><b>${q}</b><br>${r2}</p>`).join('')}</div></details>` : ''}</div>
        ${vedi.length ? `<p class="mn-vedi">Vedi anche: ${vedi.map(x => `<button type="button" data-art="${x.a.id}">${x.a.t}</button>`).join(' · ')}</p>` : ''}
        <div class="mn-utile"><span>Ti è servito?</span><span class="mn-pollici">
          <button type="button" data-utile="si" data-id="${a.id}" class="${utile === 'si' ? 'on' : ''}" aria-label="Sì"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 012 2v4h5a2 2 0 012 2.3l-1.2 6A2 2 0 0116.8 20H7"/></svg></button>
          <button type="button" data-utile="no" data-id="${a.id}" class="${utile === 'no' ? 'on' : ''}" aria-label="No"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 13V4H4v9zM7 13l4 7a2 2 0 002-2v-4h5a2 2 0 002-2.3l-1.2-6A2 2 0 0016.8 4H7"/></svg></button></span></div></article>`;
    }
  }
  foglio.innerHTML = `<header class="mn-testa gutter"><button type="button" class="mn-indietro" id="mn-indietro">${IC_INDIETRO}<span>${sicuro(dietro || 'Indietro')}</span></button>
      <button type="button" class="chiudi" id="mn-chiudi" aria-label="Chiudi la guida"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></header>
    <div class="f-corpo gutter mn-scorre${tornando ? ' mn-da-sx' : ' mn-da-dx'}">${corpo}</div>`;
  foglio.querySelector('.mn-scorre').scrollTop = 0;
  $('mn-indietro').onclick = indietroManuale;
  $('mn-chiudi').onclick = chiudiManuale;
  const q = $('mn-q');
  if (q) {
    const mostra = () => {
      _mnCerca = q.value;
      const r = cercaManuale(q.value), box = $('mn-risultati');
      $('mn-normale').hidden = !!q.value.trim();
      box.innerHTML = !q.value.trim() ? '' : r.length
        ? `<div class="mn-gruppo">${r.length === 1 ? '1 articolo' : r.length + ' articoli'}</div><div class="mn-righe">${r.map(({ c, a }) => `<button type="button" class="mn-riga" data-art="${a.id}"><span class="mn-pallino${letti.has(a.id) ? ' letto' : ''}"></span><span class="mn-tx">${a.t}<small>${c.t}</small></span></button>`).join('')}</div>`
        : `<p class="mn-sotto">Non trovo niente per "${sicuro(q.value)}". Prova con un'altra parola, per esempio "pagamento" o "calendario".</p>`;
    };
    q.oninput = mostra;
    if (_mnCerca) mostra();
  }
}
