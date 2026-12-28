// 11-gesti-e-animazioni.js — Gesti con il dito e animazioni.

// ===== GESTI (23/11) =====
// 1. "Indietro" del telefono (gesto dal bordo dello schermo o tasto indietro):
//    chiude il foglio o la finestra aperta in cima; se non ce ne sono, torna al Calendario;
//    se si è già sul Calendario, il telefono esce dall'app come sempre.
//    Come funziona: per ogni cosa aperta l'app aggiunge un passo alla "cronologia" del browser;
//    l'indietro del telefono toglie un passo e qui chiudiamo la cosa in cima.
const SEL_SOPRA = '.foglio-sfondo:not([hidden]), .q-pop:not([hidden]), #mic-box:not([hidden]), .rp-foglio:not([hidden]), .piano-velo, #entra:not([hidden])';   // (12/12) anche report e tasse: prima l'indietro li lasciava aperti
const sopraAperti = () => [...document.querySelectorAll(SEL_SOPRA)];
function livelliAperti() {
  const altraVista = ['clienti', 'conti', 'preventivi', 'impostazioni', 'profilo'].some(v => { const el = document.getElementById('vista-' + v); return el && !el.hidden; });
  const paginaProfilo = !$('vista-profilo')?.hidden && !$('profilo-pagina')?.hidden;   // (16/12) una voce del Profilo aperta come pagina
  return sopraAperti().length + (altraVista ? 1 : 0) + (paginaProfilo ? 1 : 0);
}
function chiudiSopra(el) {
  const b = el.querySelector('.chiudi, [id$="-chiudi"], [aria-label^="Chiudi"], [aria-label^="Torna"]');
  if (b && b.offsetParent !== null) b.click();                                       // il suo tasto ✕ / ‹ (fa anche le sue pulizie)
  else if (el.getAttribute('onclick')) el.dispatchEvent(new MouseEvent('click', { bubbles: true }));   // tocco sullo sfondo
  if (!el.hidden) el.hidden = true;                                                   // per sicurezza
  if (!sopraAperti().some(x => x.classList.contains('foglio-sfondo'))) document.body.classList.remove('bloccato');
}
function cimaAperta() {
  // la finestra più in alto: z-index più alto, a parità quella che viene dopo nella pagina
  return sopraAperti().sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)).pop();
}
let passiStoria = 0, ignoraIndietro = 0, _sincStoria = null, _livelliPrima = 0, chiusoAlle = 0;
history.replaceState({ app: 0 }, '');
function sincronizzaStoria() {
  const n = livelliAperti();
  if (n > passiStoria) { for (let i = passiStoria; i < n; i++) history.pushState({ app: i + 1 }, ''); passiStoria = n; }
  else if (n < passiStoria) { const togli = passiStoria - n; passiStoria = n; ignoraIndietro++; history.go(-togli); }
  if (n < _livelliPrima) chiusoAlle = Date.now();   // (19/12) una finestra si è appena chiusa: vedi il tasto Parla (06)
  _livelliPrima = n;   // chiuso con un tasto: tolgo i passi in più
}
new MutationObserver(() => { clearTimeout(_sincStoria); _sincStoria = setTimeout(sincronizzaStoria, 0); })
  .observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
// (18/12, collaudo) Anche le finestre create al volo la prima volta (menu "tieni premuto", Promemoria): nascono già
// aperte, senza che cambi "hidden", e l'indietro del telefono non le vedeva (rischiava di chiudere l'app)
new MutationObserver(() => { clearTimeout(_sincStoria); _sincStoria = setTimeout(sincronizzaStoria, 0); })
  .observe(document.body, { childList: true });
window.addEventListener('popstate', () => {
  if (ignoraIndietro) { ignoraIndietro--; return; }
  if (passiStoria === 0) return;
  passiStoria--;
  const cima = cimaAperta();
  // (7/12) dentro la Guida l'indietro torna alla pagina di prima (e la Guida resta aperta: rimetto il passo)
  if (cima && cima.id === 'manuale' && typeof manualeTornaIndietro === 'function' && manualeTornaIndietro()) {
    history.pushState({ app: passiStoria + 1 }, ''); passiStoria++; return;
  }
  // (17/12 sera) nel lavoro aperto su una riga (Orario, Prezzo…) l'indietro torna al lavoro
  if (cima && cima.id === 'lavoro' && typeof chiudiPaginaLavoro === 'function' && chiudiPaginaLavoro()) {
    history.pushState({ app: passiStoria + 1 }, ''); passiStoria++; return;
  }
  if (!cima && typeof prevIndietro === 'function' && prevIndietro()) { history.pushState({ app: passiStoria + 1 }, ''); passiStoria++; return; }
  if (cima && cima.id === 'entra' && typeof chiudiEntra === 'function') chiudiEntra();   // (28/12) prima restava aperta e sotto cambiava la pagina
  else if (cima) chiudiSopra(cima);
  else if (!$('vista-profilo').hidden && !$('profilo-pagina').hidden) chiudiPaginaProfilo();   // dalla pagina di una voce torna all'elenco del Profilo
  else if (!$('vista-impostazioni').hidden && !$('i-pagina').hidden) chiudiPaginaImp();   // (17/12 sera) lo stesso nelle Impostazioni
  else tornaAlCalendario();
});

// 2. Trascinare giù un foglio (dalla maniglia o dal titolo) per chiuderlo
let _trascina = null;
document.addEventListener('touchstart', e => {
  const f = e.target.closest && e.target.closest('.foglio');
  if (!f || e.target.closest('input, textarea, select')) return;
  const t = e.touches[0];
  if (t.clientY - f.getBoundingClientRect().top > 64) return;   // solo la parte alta: il resto del foglio scorre normalmente
  _trascina = { f, y0: t.clientY, dy: 0, t0: Date.now() };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!_trascina) return;
  _trascina.dy = Math.max(0, e.touches[0].clientY - _trascina.y0);
  if (_trascina.dy > 6) { _trascina.f.style.transition = 'none'; _trascina.f.style.transform = `translateY(${_trascina.dy}px)`; }
}, { passive: true });
document.addEventListener('touchend', () => {
  if (!_trascina) return;
  const { f, dy, t0 } = _trascina; _trascina = null;
  const veloce = dy / Math.max(1, Date.now() - t0) > 0.6;
  if (dy > 120 || (veloce && dy > 40)) {
    f.style.transition = 'transform .2s ease-in'; f.style.transform = 'translateY(100%)';
    setTimeout(() => { f.style.transition = ''; f.style.transform = ''; const s = f.closest('.foglio-sfondo'); if (s) chiudiSopra(s); }, 190);
  } else if (dy > 0) {
    f.style.transition = 'transform .3s cubic-bezier(.3, 1.4, .5, 1)'; f.style.transform = '';
    setTimeout(() => { f.style.transition = ''; }, 310);
  }
});

// 3. Scorrere il calendario a destra / sinistra per cambiare mese
(() => {
  const cal = document.querySelector('#vista-calendario .calendario');
  if (!cal) return;
  let inizio = null;
  cal.addEventListener('touchstart', e => { const t = e.touches[0]; inizio = { x: t.clientX, y: t.clientY }; }, { passive: true });
  cal.addEventListener('touchend', e => {
    if (!inizio) return;
    const t = e.changedTouches[0], dx = t.clientX - inizio.x, dy = t.clientY - inizio.y;
    inizio = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;   // non era uno scorrimento di lato
    if (templateCalendario === 'rotella') return; // la striscia scorre da sola, non interferire
    (dx < 0 ? $('mese-dopo') : $('mese-prima')).click();
    const g = $('griglia');
    g.classList.remove('scorri-sx', 'scorri-dx'); void g.offsetWidth; g.classList.add(dx < 0 ? 'scorri-sx' : 'scorri-dx');
  }, { passive: true });
})();

// 4. Tenere premuto un lavoro (mezzo secondo): menu rapido con Fatto, Sposta, Chiama, Mappa
// (13/12) Scorrere di lato i lavori sotto il calendario = giorno dopo / prima. Prima la pagina si ridisegnava di colpo
// e saltava ("sfarfalla"): ora la carta segue il dito, esce di lato, entra quella del giorno nuovo, e l'altezza resta ferma.
// Se il dito va più in su/giù che di lato, è uno scorrimento normale della pagina e non succede niente.
(() => {
  const agenda = $('agenda');
  let g = null;
  const carta = () => agenda.querySelector('.pan-card');
  agenda.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea, select')) { g = null; return; }
    g = { x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, lato: null };
  }, { passive: true });
  agenda.addEventListener('touchmove', e => {
    if (!g) return;
    const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
    if (g.lato === null && Math.hypot(dx, dy) > 12) g.lato = Math.abs(dx) > Math.abs(dy) * 1.5;   // si decide una volta sola
    if (g.lato === false) { g = null; return; }
    if (!g.lato) return;
    if (e.cancelable) e.preventDefault();   // la pagina non scorre né rimbalza mentre sposto la carta
    g.dx = dx;
    const c = carta(); if (c) { c.style.transition = 'none'; c.style.transform = `translateX(${dx * 0.6}px)`; c.style.opacity = String(1 - Math.min(0.4, Math.abs(dx) / 600)); }
  }, { passive: false });
  const fine = () => {
    if (!g) return;
    const { dx, lato } = g; g = null;
    const c = carta(); if (!c || !lato) return;
    if (Math.abs(dx) < 60) {   // poco: torna al suo posto
      c.style.transition = 'transform .2s ease, opacity .2s ease'; c.style.transform = ''; c.style.opacity = '';
      return;
    }
    const verso = dx < 0 ? 1 : -1;
    c.style.transition = 'transform .14s ease-in, opacity .14s ease-in';
    c.style.transform = `translateX(${-verso * 40}%)`; c.style.opacity = '0';
    setTimeout(() => {
      agenda.style.minHeight = agenda.offsetHeight + 'px';   // l'altezza non salta mentre cambia il contenuto
      spostaAgendaGiorno(verso);
      const n = carta();
      if (n) { n.style.transition = 'none'; n.style.transform = `translateX(${verso * 30}%)`; n.style.opacity = '0';
        void n.offsetWidth;
        n.style.transition = 'transform .22s cubic-bezier(.22, 1, .36, 1), opacity .18s ease'; n.style.transform = ''; n.style.opacity = ''; }
      setTimeout(() => { agenda.style.minHeight = ''; }, 260);
    }, 140);
  };
  agenda.addEventListener('touchend', fine);
  agenda.addEventListener('touchcancel', () => { g = null; const c = carta(); if (c) { c.style.transform = ''; c.style.opacity = ''; } });
})();
// (17/12 sera) Tenere premuta la carta: ci pensa il menu rapido (19-menu-rapido.js), che ora ha anche Fatto e Sposta
// Swipe orizzontale su card nel pannello giorno → apre lo stesso menu azioni
(() => {
  let _sw = null;
  document.body.addEventListener('touchstart', e => {
    const c = e.target.closest('#gp-corpo .gp-card');
    if (!c) return;
    const t = e.touches[0];
    _sw = { c, x: t.clientX, y: t.clientY, annullato: false };
  }, { passive: true });
  document.body.addEventListener('touchmove', e => {
    if (!_sw || _sw.annullato) return;
    const t = e.touches[0];
    if (Math.abs(t.clientY - _sw.y) > Math.abs(t.clientX - _sw.x) + 8) _sw.annullato = true;
  }, { passive: true });
  document.body.addEventListener('touchend', e => {
    if (!_sw || _sw.annullato) { _sw = null; return; }
    const t = e.changedTouches[0];
    const dx = Math.abs(t.clientX - _sw.x);
    const dy = Math.abs(t.clientY - _sw.y);
    const c = _sw.c; _sw = null;
    if (dx > 48 && dx > dy * 1.5) apriMenuLavoro(c);
  }, { passive: true });
  document.body.addEventListener('touchcancel', () => { _sw = null; }, { passive: true });
})();
// (17/12 sera, prova prove/home-tutto) Un solo menu: anche lo scorrimento nel pannello del giorno apre il menu rapido
function apriMenuLavoro(carta) {
  const l = lavoroDaId(carta.dataset.id);
  if (!l || l.memo) return;
  apriMenuRapido(l.nome, l);
}

// ===== ANIMAZIONI (23/11) — decise con il titolare: "si vedono ma non disturbano" =====
// Numeri che scorrono: quando un importo cambia (es. dopo "Pagato") il numero va dal vecchio al nuovo
// (la memoria sta sulla funzione stessa: può essere chiamata anche prima che questo pezzo di script sia letto)
function contaNumero(el, chiave, valore) {
  if (!el) return;
  const memoria = contaNumero.memoria || (contaNumero.memoria = {});
  // si parte dal numero che si vede adesso (anche se stava ancora contando), non da quello finale
  const prima = memoria['ora:' + chiave] ?? memoria[chiave];
  memoria[chiave] = valore; memoria['ora:' + chiave] = valore;
  if (prima == null || prima === valore || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = euro(arrotonda(valore)); return; }
  const t0 = performance.now(), DURATA = 700;
  cancelAnimationFrame(memoria['raf:' + chiave]);           // se stava già contando, quel conteggio si ferma
  const passo = t => {
    const p = Math.min(1, (t - t0) / DURATA), e = 1 - Math.pow(1 - p, 3);
    const ora = p < 1 ? Math.round(prima + (valore - prima) * e) : valore;
    memoria['ora:' + chiave] = ora;
    el.textContent = euro(p < 1 ? ora : arrotonda(valore));
    if (p < 1) memoria['raf:' + chiave] = requestAnimationFrame(passo);
  };
  memoria['raf:' + chiave] = requestAnimationFrame(passo);
  el.classList.remove('cambia'); void el.offsetWidth; el.classList.add('cambia');
}

// Eliminare tenendo premuto: all'inizio si riempie veloce (si capisce subito cosa succede),
// poi rallenta per dare il tempo di decidere; se si lascia prima, si svuota e non succede niente.
function tieniPremutoPer(btn, azione, testo = 'Tieni premuto per eliminare') {
  if (!btn) return;
  btn.onclick = null;
  btn.classList.add('tieni');
  btn.insertAdjacentHTML('afterbegin', '<i class="tieni-pieno" aria-hidden="true"></i>');
  const pieno = btn.querySelector('.tieni-pieno'), DURATA = 1300;
  const curva = p => p < 0.25 ? p / 0.25 * 0.45 : 0.45 + (p - 0.25) / 0.75 * 0.55;
  let raf = 0, timer = 0;
  const svuota = () => { pieno.style.transition = 'transform .25s ease-out'; pieno.style.transform = 'scaleY(0)'; };
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    const t0 = performance.now(); pieno.style.transition = 'none';
    const passo = t => {                                   // solo il disegno del riempimento
      const p = Math.min(1, (t - t0) / DURATA);
      pieno.style.transform = `scaleY(${curva(p)})`;
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    timer = setTimeout(() => {                             // l'azione dipende dall'orologio, non dal disegno
      timer = 0; cancelAnimationFrame(raf); pieno.style.transform = 'scaleY(1)';
      vibraElimina(); azione(); setTimeout(svuota, 300);
    }, DURATA);
  });
  const lascia = () => {
    cancelAnimationFrame(raf);
    if (!timer) return;               // già finito o mai partito
    clearTimeout(timer); timer = 0;
    svuota(); avvisa(testo);
  };
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, lascia));
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
tieniPremutoPer($('s-elimina'), eliminaCliente);
$('s-elimina').setAttribute('aria-label', 'Elimina cliente (tieni premuto)');

// Cambio schermata dalla barra: la nuova entra dal lato giusto (verso destra = sezioni dopo)
(() => {
  const ORDINE = ['calendario', 'clienti', 'conti', 'preventivi'];
  let da = 0;
  const barra = document.querySelector('.barra');
  barra.addEventListener('click', e => {               // prima dei tasti: quale schermata c'era?
    if (!e.target.closest('button[data-vista]')) return;
    da = Math.max(0, ORDINE.findIndex(v => !$('vista-' + v).hidden));
  }, true);
  barra.addEventListener('click', e => {               // dopo: animo quella nuova
    const b = e.target.closest('button[data-vista]');
    if (!b) return;
    const a = ORDINE.indexOf(b.dataset.vista);
    if (a < 0 || a === da) return;
    const sez = $('vista-' + b.dataset.vista);
    sez.classList.remove('entra-dx', 'entra-sx'); void sez.offsetWidth; sez.classList.add(a > da ? 'entra-dx' : 'entra-sx');
  });
})();

// Barre "scrivi o parla" (Calendario e Preventivi, stessa grafica).
// Di base: tasto grande "Parla" (il principale) + matita piccola.
// Tocco la matita → compare la casella per scrivere; il tasto piccolo diventa il microfono (per tornare a parlare)
// e, appena scrivo qualcosa, la freccia per inviare.
function barreAI() { return {
  home: { testo: 'ai-testo-input', parla: 'ai-mic', invia: 'ai-testo-invia', cambia: 'ai-scrivi' },
  prev: { testo: 'prev-bar-txt', parla: 'prev-bar-mic', invia: 'prev-bar-invia', cambia: 'prev-bar-scrivi' },
}; }  // (funzione e non costante: può servire anche mentre l'app si sta ancora caricando)
function cambiaModoAI(quale, scrivi) {
  const b = barreAI()[quale], box = $(b.testo) && $(b.testo).closest('.casella-ai');
  if (!box) return;
  const ora = scrivi ?? !box.classList.contains('modo-testo');
  box.classList.toggle('modo-testo', ora);
  aggiornaCaselleAI();
  if (ora) $(b.testo).focus();
}
function aggiornaCaselleAI() {
  Object.values(barreAI()).forEach(({ testo: t, parla: m, invia: i, cambia: c }) => {
    const casella = $(t), mic = $(m), invia = $(i), cambia = $(c);
    if (!casella || !mic || !invia || !cambia) return;
    const scrivi = casella.closest('.casella-ai').classList.contains('modo-testo');
    const pieno = casella.value.trim() !== '';
    casella.hidden = !scrivi;                 // la casella c'è solo in modalità "scrivi"
    if (!mic.closest('.barra')) mic.hidden = scrivi;   // Parla nella barra in basso resta sempre
    invia.hidden = !(scrivi && pieno);        // freccia: solo se c'è qualcosa da inviare
    cambia.hidden = scrivi && pieno;          // matita (in "parla") oppure microfono (in "scrivi", casella vuota)
    // sui disegni (SVG) ".hidden" non funziona: serve l'attributo vero
    cambia.querySelector('.ic-matita')?.toggleAttribute('hidden', scrivi);
    cambia.querySelector('.ic-mic')?.toggleAttribute('hidden', !scrivi);
    cambia.setAttribute('aria-label', scrivi ? 'Torna al microfono' : 'Scrivi invece di parlare');
    const pb = casella.closest('#prev-bar'); if (pb) pb.classList.toggle('chiusa', !scrivi);   // (3/12) in Preventivi si parte da Parla: la casella compare solo mentre scrivi o dopo aver parlato
    // cresce in verticale se scrivi tanto (si misura solo quando si vede: nascosta l'altezza verrebbe 0)
    if (casella.offsetParent) { casella.style.height = 'auto'; casella.style.height = casella.scrollHeight + 'px'; }
    else casella.style.height = '';
  });
}
document.addEventListener('input', e => { if (e.target.id === 'ai-testo-input' || e.target.id === 'prev-bar-txt') aggiornaCaselleAI(); });
{ const m = $('prev-bar-mic'); if (m && !m.innerHTML.trim()) m.innerHTML = SVG_MIC + ' Parla'; }
aggiornaCaselleAI();

// Numerini (badge) che saltano quando aumentano
document.querySelectorAll('.ai-badge, .nr-badge').forEach(b => {
  let prima = parseInt(b.textContent, 10) || 0;
  new MutationObserver(() => {
    const ora = parseInt(b.textContent, 10) || 0;
    if (ora > prima && !b.hidden) { b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta'); }
    prima = ora;
  }).observe(b, { childList: true, characterData: true, subtree: true });
});
caricaMeteo();
_doveAvviaAutocomplete();

// ---- Resto della pagina ----
// Frecce: nei giorni cambiano mese, nei mesi cambiano anno
const spostaHome = n => { meseVisto = (vistaHome === 'mesi' || templateCalendario === 'anno') ? new Date(meseVisto.getFullYear() + n, meseVisto.getMonth(), 1) : new Date(meseVisto.getFullYear(), meseVisto.getMonth() + n, 1); if (templateCalendario === 'agenda' && !agendaMeseIntero) scelto = iso(new Date(meseVisto)); disegnaCalendario(); };
$('mese-prima').onclick = () => spostaHome(-1);
$('mese-dopo').onclick = () => spostaHome(1);
$('c-mese').onclick = () => { vistaHome = vistaHome === 'mesi' ? 'giorni' : 'mesi'; disegnaCalendario(); };
$('c-anno').onclick = () => { vistaHome = vistaHome === 'anni' ? 'giorni' : 'anni'; disegnaCalendario(); };
document.querySelectorAll('.barra button[data-vista]').forEach(b => {   // Parla (al centro) non cambia schermata
  b.onclick = () => {
    document.querySelectorAll('.barra button[data-vista]').forEach(x => x.classList.toggle('attiva', x === b));
    $('vista-calendario').hidden = b.dataset.vista !== 'calendario';
    $('vista-clienti').hidden = b.dataset.vista !== 'clienti';
    $('vista-conti').hidden = b.dataset.vista !== 'conti';
    $('vista-preventivi').hidden = b.dataset.vista !== 'preventivi';
    $('vista-impostazioni').hidden = true;
    $('vista-profilo').hidden = true;
    if (b.dataset.vista === 'conti') disegnaConti();
    if (b.dataset.vista === 'clienti') disegnaClienti();
    if (b.dataset.vista === 'preventivi') disegnaPreventivi();
    window.scrollTo(0, 0);
  };
});

// ===== (24/12 notte, il titolare) "Dimmelo" si scrive SEMPRE col puntino arancione =====
// In qualunque punto dell'app compaia il nome (titoli, righe, fogli, guida), la sua "i" prende il puntino arancione del logo.
// Non si tocca nessun testo a mano: questo pezzo guarda quello che compare a schermo e sistema la "i" da solo.
// Lo stile è .marchio-i in 04-schermate-dicembre.css (.tit = dentro un titolo, dove il carattere è un altro).
(function () {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function' || !document.createTreeWalker || !document.body) return;
  const FUORI = 'script, style, textarea, title, svg, [contenteditable], .marchio-i';
  function segnaMarchio(radice) {
    if (!radice || !(radice.textContent || '').includes('Dimmelo')) return;
    const cerca = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT), nodi = [];
    if (radice.nodeType === 3) nodi.push(radice);
    for (let n = cerca.nextNode(); n; n = cerca.nextNode()) nodi.push(n);
    for (const n of nodi) {
      const dove = n.parentElement;
      if (!n.nodeValue.includes('Dimmelo') || !dove || dove.closest(FUORI)) continue;
      const titolo = /bricolage/i.test(getComputedStyle(dove).fontFamily.split(',')[0]);
      const pezzi = n.nodeValue.split('Dimmelo'), nuovo = document.createDocumentFragment();
      pezzi.forEach((p, i) => {
        if (i) {
          const punto = document.createElement('span');
          punto.className = 'marchio-i' + (titolo ? ' tit' : ''); punto.textContent = 'i';
          nuovo.append('D', punto, 'mmelo');
        }
        if (p) nuovo.append(p);
      });
      n.replaceWith(nuovo);
    }
  }
  try {
    segnaMarchio(document.body);
    new MutationObserver(cambi => { for (const c of cambi) { if (c.type === 'characterData') segnaMarchio(c.target); else c.addedNodes.forEach(segnaMarchio); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  } catch (e) { /* il puntino è una finezza: non deve mai rompere niente */ }
})();
