// ======== GUIDA COMPLETA (5/12, il manuale: prove/manuale.html) ========
// Impostazioni → Come si usa → Guida completa. Ogni funzione spiegata: In breve, passi, frasi da dire,
// cose da sapere, domande frequenti, collegamenti. Tutto dentro l'app: funziona anche senza internet.
// I testi stanno in 16/17/18-manuale-*.js (capitoli 1-7, 8-13, 14-19) e usano i piccoli aiuti qui sotto.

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

// ---- Dove sono gli articoli ----
const artManuale = id => { for (const c of MANUALE) { const a = c.art.find(x => x.id === id); if (a) return { c, a }; } return null; };
const testoSemplice = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const minutiLettura = a => Math.max(1, Math.round((testoSemplice(a.c).split(' ').length + (a.faq || []).flat().join(' ').split(' ').length) / 180));
const DOMANDE_TOP = [['pag-correggi', 'Ho sbagliato un pagamento', 'Correggerlo o toglierlo'], ['pb-parla', 'Parla non mi sente', 'Microfono e permessi'], ['lav-sposta', 'Spostare un lavoro', 'Per pioggia o imprevisti'], ['prev-whatsapp', 'Mandare un preventivo', 'PDF e WhatsApp']];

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

// ---- La finestra della guida ----
let _mnPila = [], _mnCerca = '', _mnDopo = null;
// artId: si apre direttamente su quell'articolo. dopo: cosa fare quando si chiude (il tutorial propone i clienti)
function apriManuale(artId, dopo = null) {
  _mnDopo = dopo;
  let el = $('manuale');
  if (!el) {
    el = document.createElement('div'); el.id = 'manuale'; el.className = 'foglio-sfondo';
    el.innerHTML = '<div class="foglio mn-foglio" role="dialog" aria-modal="true" aria-label="Guida completa"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-art]'), c = e.target.closest('[data-cap]');
      if (a) { vaiManuale({ v: 'art', id: a.dataset.art }); return; }
      if (c) { vaiManuale({ v: 'cap', id: c.dataset.cap }); return; }
      const u = e.target.closest('[data-utile]');
      if (u) { ricordaUtile(u.dataset.id, u.dataset.utile); disegnaManuale(); avvisa(u.dataset.utile === 'si' ? 'Grazie!' : 'Grazie: lo miglioreremo'); }
    });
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
function indietroManuale() { if (_mnPila.length > 1) { _mnPila.pop(); disegnaManuale(); } else chiudiManuale(); }
function utiliManuale() { try { return JSON.parse(localStorage.getItem('manualeUtile') || '{}'); } catch (e) { return {}; } }
function ricordaUtile(id, v) { const u = utiliManuale(); u[id] = v; try { localStorage.setItem('manualeUtile', JSON.stringify(u)); } catch (e) {} }

const IC_INDIETRO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
// i capitoli si numerano nell'ordine in cui si vedono (per gruppi), non in quello in cui sono scritti
const numeroCapitolo = c => GRUPPI_MANUALE.flatMap(g => MANUALE.filter(x => x.gruppo === g)).indexOf(c) + 1;
const icManuale = c =>`<span class="mn-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${c.ic}</svg></span>`;
function disegnaManuale() {
  const foglio = $('manuale').querySelector('.mn-foglio'), s = _mnPila[_mnPila.length - 1];
  const dietro = _mnPila.length > 1 ? (_mnPila[_mnPila.length - 2].v === 'indice' ? 'Guida completa' : _mnPila[_mnPila.length - 2].v === 'cap' ? MANUALE.find(c => c.id === _mnPila[_mnPila.length - 2].id)?.t : 'Indietro') : 'Impostazioni';
  let corpo = '';
  if (s.v === 'indice') {
    corpo = `<h1 class="mn-tit">Guida completa</h1><p class="mn-sotto">Tutto quello che l'app sa fare, spiegato passo per passo.</p>
      <label class="mn-cerca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="mn-q" type="search" placeholder='Cerca: "acconto", "sposta", "PDF"…' value="${sicuro(_mnCerca)}" autocomplete="off" enterkeyhint="search"></label>
      <div id="mn-risultati"></div>
      <div id="mn-normale"${_mnCerca ? ' hidden' : ''}>
        <div class="mn-gruppo">Le domande più fatte</div>
        <div class="mn-veloci">${DOMANDE_TOP.filter(([id]) => artManuale(id)).map(([id, t, s2]) => `<button type="button" class="mn-veloce" data-art="${id}">${t}<small>${s2}</small></button>`).join('')}</div>
        ${GRUPPI_MANUALE.map(g => { const caps = MANUALE.filter(c => c.gruppo === g); return caps.length ? `<div class="mn-gruppo">${g}</div>${caps.map(c => `<button type="button" class="mn-cap" data-cap="${c.id}">${icManuale(c)}<span class="mn-tx"><b>${numeroCapitolo(c)}. ${c.t}</b><small>${c.sotto}</small></span><span class="mn-n">${c.art.length}</span></button>`).join('')}` : ''; }).join('')}
        <p class="mn-piccolo">Aggiornata il ${MANUALE_AGGIORNATO} · ${MANUALE.reduce((t, c) => t + c.art.length, 0)} articoli</p>
      </div>`;
  } else if (s.v === 'cap') {
    const c = MANUALE.find(x => x.id === s.id);
    corpo = `${icManuale(c)}<h1 class="mn-tit">${c.t}</h1><p class="mn-sotto">${c.sotto}</p>
      ${c.art.map((a, i) => `<button type="button" class="mn-art-riga" data-art="${a.id}"><span class="mn-num">${i + 1}</span><span class="mn-tx"><b>${a.t}</b><small>${(a.breve || [])[0] ? testoSemplice(a.breve[0]) : ''}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`).join('')}`;
  } else {
    const r = artManuale(s.id);
    if (!r) { corpo = '<p class="mn-sotto">Articolo non trovato.</p>'; }
    else {
      const { c, a } = r, i = c.art.indexOf(a), dopo = c.art[i + 1], utile = utiliManuale()[a.id];
      corpo = `<article class="mn-art">
        <div class="mn-meta">${c.t} · lettura ${minutiLettura(a)} min</div>
        <h1 class="mn-tit">${a.t}</h1>
        ${a.breve && a.breve.length ? `<div class="mn-breve"><div class="mn-breve-t">In breve</div><ul>${a.breve.map(b => `<li>${b}</li>`).join('')}</ul></div>` : ''}
        <div class="mn-corpo">${a.c}</div>
        ${a.faq && a.faq.length ? `<h2>Domande frequenti</h2><div class="mn-faq">${a.faq.map(([q, r2]) => `<details><summary>${q}</summary><p>${r2}</p></details>`).join('')}</div>` : ''}
        ${a.vedi && a.vedi.length ? `<h2>Vedi anche</h2><div class="mn-vedi">${a.vedi.map(id => artManuale(id)).filter(Boolean).map(x => `<button type="button" data-art="${x.a.id}">${x.a.t}</button>`).join('')}</div>` : ''}
        <div class="mn-utile">${utile ? `<span>${utile === 'si' ? 'Ti è stato utile: grazie!' : 'Grazie del parere'}</span>` : `<span>Ti è stato utile?</span><span class="mn-utile-tasti"><button type="button" data-utile="no" data-id="${a.id}">No</button><button type="button" class="si" data-utile="si" data-id="${a.id}">Sì</button></span>`}</div>
        ${dopo ? `<button type="button" class="mn-dopo" data-art="${dopo.id}"><small>Articolo successivo</small><b>${dopo.t}</b></button>` : ''}
        <p class="mn-piccolo">Aggiornato il ${MANUALE_AGGIORNATO}</p></article>`;
    }
  }
  foglio.innerHTML = `<header class="mn-testa gutter"><button type="button" class="mn-indietro" id="mn-indietro">${IC_INDIETRO}<span>${sicuro(dietro || 'Indietro')}</span></button>
      <button type="button" class="chiudi" id="mn-chiudi" aria-label="Chiudi la guida"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></header>
    <div class="f-corpo gutter mn-scorre">${corpo}</div>`;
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
        ? `<div class="mn-gruppo">${r.length === 1 ? '1 articolo' : r.length + ' articoli'}</div>${r.map(({ c, a }) => `<button type="button" class="mn-art-riga" data-art="${a.id}">${icManuale(c)}<span class="mn-tx"><b>${a.t}</b><small>${c.t}</small></span></button>`).join('')}`
        : `<p class="mn-sotto">Non trovo niente per "${sicuro(q.value)}". Prova con un'altra parola, per esempio "pagamento" o "calendario".</p>`;
    };
    q.oninput = mostra;
    if (_mnCerca) mostra();
  }
}
