// Parte 11 di 11: gesti animazioni preventivi
// Qui dentro: Gesti con il dito, animazioni, preventivi e adattamento alla tastiera.

// ===== GESTI (23/11) =====
// 1. "Indietro" del telefono (gesto dal bordo dello schermo o tasto indietro):
//    chiude il foglio o la finestra aperta in cima; se non ce ne sono, torna al Calendario;
//    se si è già sul Calendario, il telefono esce dall'app come sempre.
//    Come funziona: per ogni cosa aperta l'app aggiunge un passo alla "cronologia" del browser;
//    l'indietro del telefono toglie un passo e qui chiudiamo la cosa in cima.
const SEL_SOPRA = '.foglio-sfondo:not([hidden]), .q-pop:not([hidden]), #mic-box:not([hidden])';
const sopraAperti = () => [...document.querySelectorAll(SEL_SOPRA)];
function livelliAperti() {
  const altraVista = ['clienti', 'conti', 'preventivi', 'impostazioni', 'profilo'].some(v => { const el = document.getElementById('vista-' + v); return el && !el.hidden; });
  return sopraAperti().length + (altraVista ? 1 : 0);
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
let passiStoria = 0, ignoraIndietro = 0, _sincStoria = null;
history.replaceState({ app: 0 }, '');
function sincronizzaStoria() {
  const n = livelliAperti();
  if (n > passiStoria) { for (let i = passiStoria; i < n; i++) history.pushState({ app: i + 1 }, ''); passiStoria = n; }
  else if (n < passiStoria) { const togli = passiStoria - n; passiStoria = n; ignoraIndietro++; history.go(-togli); }   // chiuso con un tasto: tolgo i passi in più
}
new MutationObserver(() => { clearTimeout(_sincStoria); _sincStoria = setTimeout(sincronizzaStoria, 0); })
  .observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
window.addEventListener('popstate', () => {
  if (ignoraIndietro) { ignoraIndietro--; return; }
  if (passiStoria === 0) return;
  passiStoria--;
  const cima = cimaAperta();
  if (cima) chiudiSopra(cima); else tornaAlCalendario();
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
(() => {
  let sx = null, sy = null;
  const agenda = $('agenda');
  agenda.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  agenda.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    spostaAgendaGiorno(dx < 0 ? 1 : -1);
  });
})();
(() => {
  const agenda = $('agenda');
  let premi = null, ingoiaClick = false;
  const lascia = () => { if (premi) { clearTimeout(premi.timer); premi.c.classList.remove('in-pressione'); premi = null; } };
  agenda.addEventListener('touchstart', e => {
    const c = e.target.closest('.lavoro');
    if (!c || e.target.closest('.ca-fatto, .ca-maps, .ca-play')) return;
    const t = e.touches[0];
    c.classList.add('in-pressione');
    premi = { c, x: t.clientX, y: t.clientY, timer: setTimeout(() => {
      c.classList.remove('in-pressione'); premi = null; ingoiaClick = true;
      vibra();
      apriMenuLavoro(c);
    }, 500) };
  }, { passive: true });
  agenda.addEventListener('touchmove', e => { if (premi && Math.hypot(e.touches[0].clientX - premi.x, e.touches[0].clientY - premi.y) > 10) lascia(); }, { passive: true });
  agenda.addEventListener('touchend', lascia);
  agenda.addEventListener('touchcancel', lascia);
  agenda.addEventListener('contextmenu', e => { if (e.target.closest('.lavoro')) e.preventDefault(); });
  // dopo la pressione lunga il dito si alza: quel "tocco" non deve aprire anche il lavoro
  agenda.addEventListener('click', e => { if (ingoiaClick) { ingoiaClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
})();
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
function apriMenuLavoro(carta) {
  const l = lavoroDaId(carta.dataset.id);
  if (!l) return;
  const cifre = String(datiCliente(l.nome).tel || '').replace(/\D/g, '');
  let m = $('menu-lavoro');
  if (!m) {
    m = document.createElement('div'); m.className = 'q-pop menu-lavoro'; m.id = 'menu-lavoro'; m.hidden = true;
    m.onclick = e => { if (e.target === m) m.hidden = true; };
    document.body.appendChild(m);
  }
  m.innerHTML = `<div class="q-pop-box ml-box" role="dialog" aria-label="Azioni per ${sicuro(l.nome)}">
    <div class="ml-testa"><strong>${sicuro(l.nome)}</strong><small>${sicuro(l.cosa || 'Lavoro')}${l.prezzo ? ' · ' + euro(l.prezzo) : ''}</small></div>
    ${l.fatto ? '' : '<button type="button" class="ml-fatto" data-a="fatto">' + iconaLinea('ok') + 'Segna come fatto</button>'}
    <button type="button" data-a="sposta">${iconaLinea('calendario')}Sposta a un altro giorno</button>
    ${cifre ? `<a href="tel:${cifre}">Chiama ${sicuro(l.nome)}</a>` : ''}
    ${l.dove ? `<a href="https://maps.google.com/?q=${encodeURIComponent(indirizzoCompleto(l.dove))}" target="_blank" rel="noopener">Apri la mappa</a>` : ''}
    <button type="button" data-a="apri">Apri il lavoro</button>
    <button type="button" class="ml-annulla" data-a="chiudi">Annulla</button>
  </div>`;
  m.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => {
    const a = b.dataset.a; m.hidden = true;
    if (a === 'fatto') segnaFatto(carta);
    else if (a === 'sposta') apriCalSposta(l.id);
    else if (a === 'apri') apriLavoro(l.id);
  }; });
  m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { m.hidden = true; }));
  m.hidden = false;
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

// ======== PREVENTIVI ========

let prevDati = null;
let _prevSkipped = false;
try { _prevSkipped = localStorage.getItem('prev-skipped') === '1'; } catch(e) {}

function saltaPrevIntro() {
  _prevSkipped = true;
  try { localStorage.setItem('prev-skipped', '1'); } catch(e) {}
  disegnaPreventivi();
}

const PREV_FORM = [
  {
    sezione: 'La tua tariffa base',
    domande: [
      { id: 'tariffa-ora', label: "Quanto prendi all'ora?", tipo: 'slider', min: 20, max: 120, step: 5, unita: '€/ora', media: 40,
        info: { titolo: "Tariffa oraria", testo: "La media per un giardiniere in nord Italia è 35–50 €/ora. Usala come punto di partenza: se hai molta esperienza o lavori su zone costose, puoi andare più alto." } },
      { id: 'minimo', label: "Prezzo minimo per un lavoro", tipo: 'slider', min: 30, max: 300, step: 10, unita: '€', media: 80,
        info: { titolo: "Lavoro minimo", testo: "Il minimo copre il tempo di spostamento e preparazione anche per lavori brevi. La maggior parte dei giardinieri usa 60–100 €. Sotto quella cifra spesso non conviene uscire." } },
    ]
  },
  {
    sezione: 'Taglio erba (per 100 m²)',
    domande: [
      { id: 'erba-ok', label: "Prato facile", tipo: 'slider', min: 15, max: 120, step: 5, unita: '€', media: 35,
        info: { titolo: "Taglio erba semplice", testo: "Prato di 100 m², erba bassa (5–15 cm), nessun ostacolo, non porti via l'erba. È il caso migliore: vai, tagli, finisci in fretta." } },
      { id: 'erba-no', label: "Prato difficile", tipo: 'slider', min: 30, max: 200, step: 5, unita: '€', media: 80,
        info: { titolo: "Taglio erba difficile", testo: "Stesso prato di 100 m², ma erba alta (30–50 cm), pietre o alberi intorno, e devi smaltire il materiale tagliato. Ci vuole il doppio del tempo." } },
    ]
  },
  {
    sezione: 'Potatura siepi (per metro lineare)',
    domande: [
      { id: 'siepe-ok', label: "Siepe semplice (dritta, accessibile)", tipo: 'slider', min: 1, max: 20, step: 0.5, unita: '€/m', media: 5,
        info: { titolo: "Siepe semplice", testo: "Siepe dritta, buon accesso su entrambi i lati, altezza normale (1–1.5 m). Puoi andare spedito con il canneto o le cesoie." } },
      { id: 'siepe-no', label: "Siepe difficile (tortuosa, alta, scarso accesso)", tipo: 'slider', min: 3, max: 40, step: 0.5, unita: '€/m', media: 12,
        info: { titolo: "Siepe difficile", testo: "Siepe irregolare, alta (2+ m), accessibile solo da un lato, con rami duri o pianta spinosa. Spesso serve scala e più passate." } },
      { id: 'siepe-smalto', label: "Extra per portare via i rami", tipo: 'slider', min: 0, max: 150, step: 5, unita: '€', media: 30,
        info: { titolo: "Smaltimento rami siepe", testo: "Caricare e portare al centro di raccolta ha un costo fisso: il viaggio, il tempo, il gasolio. In media 20–40 € per un carico standard di furgone. Metti 0 se il cliente li smaltisce da solo." } },
    ]
  },
  {
    sezione: 'Potatura piante e alberi',
    domande: [
      { id: 'pot-ok', label: "Pianta semplice (cespuglio, arbusto libero)", tipo: 'slider', min: 20, max: 150, step: 5, unita: '€', media: 40,
        info: { titolo: "Potatura semplice", testo: "Rose, lavanda, arbusti ornamentali: pianta libera, facile accesso, non ci sono ostacoli sopra. Lavoro da 20–40 minuti." } },
      { id: 'pot-no', label: "Albero complicato (vicino a strutture, scala necessaria)", tipo: 'slider', min: 80, max: 800, step: 20, unita: '€', media: 250,
        info: { titolo: "Potatura complicata", testo: "Albero grande o vicino a muri, cavi, tetti. Serve la scala, ci vuole attenzione, i rami devono essere abbassati piano. Comprende un albero medio (5–10 m) in condizioni difficili." } },
      { id: 'pot-smalto', label: "Extra per portare via i rami", tipo: 'slider', min: 0, max: 200, step: 10, unita: '€', media: 40,
        info: { titolo: "Smaltimento rami potatura", testo: "Portare via i rami è un lavoro a sé: caricare, legare, trasportare. Per una pianta media aspettati 30–50 €. Per un albero grande anche 80–150 €. Metti 0 se il cliente li gestisce." } },
    ]
  },
  {
    sezione: 'Abbattimento alberi',
    domande: [
      { id: 'abb-ok', label: "Albero in campo aperto (fino a 10 m)", tipo: 'slider', min: 150, max: 1200, step: 50, unita: '€', media: 400,
        info: { titolo: "Abbattimento semplice", testo: "Albero in spazio aperto, puoi farlo cadere senza problemi, nessun ostacolo vicino. Include lo smontaggio in pezzi e l'accatastamento sul posto." } },
      { id: 'abb-no', label: "Albero vicino a strutture o molto grande (10–20 m)", tipo: 'slider', min: 400, max: 4000, step: 100, unita: '€', media: 1200,
        info: { titolo: "Abbattimento difficile", testo: "Albero grande o vicino a casa, recinzioni, cavi. Serve smontare ramo per ramo dall'alto, spesso con fune. Lavoro da mezza giornata intera." } },
      { id: 'abb-smalto', label: "Extra per portare via il legname e i rami", tipo: 'slider', min: 0, max: 500, step: 25, unita: '€', media: 100,
        info: { titolo: "Smaltimento dopo abbattimento", testo: "Dopo un abbattimento il materiale è tanto: legna grossa, rami, ramaglie. Un carico di furgone o rimorchio al centro di raccolta vale in media 80–150 €. Per alberi grandi ci vogliono più viaggi." } },
    ]
  },
  {
    sezione: 'Piantumazione — manodopera per pianta',
    domande: [
      { id: 'piant-pianta-eco', label: "Pianta economica (lavanda, rosa, graminacea…)", dot: '#f59e0b', tipo: 'slider', min: 5, max: 60, step: 5, unita: '€/pianta', media: 15,
        info: { titolo: "🟠 Pianta economica", testo: "Piccola o leggera: lavanda, rosa cespuglio, graminacea ornamentale, piantine stagionali. Scavo piccolo, pochi minuti a pianta. Solo manodopera, la pianta è a parte." } },
      { id: 'piant-pianta-cara', label: "Pianta costosa (bambù, oleandro grande, fotinia…)", dot: '#8b5cf6', tipo: 'slider', min: 15, max: 120, step: 5, unita: '€/pianta', media: 40,
        info: { titolo: "🟣 Pianta costosa", testo: "Grande o pesante: bambù, oleandro alto, pittosporo, fotinia a cespuglio. Scavo più fondo, peso da gestire, spesso serve sistemare il terreno. Solo manodopera." } },
      { id: 'piant-albero-eco', label: "Albero giovane (cipresso, ulivo piccolo, acero…)", dot: '#22c55e', tipo: 'slider', min: 20, max: 150, step: 10, unita: '€/albero', media: 50,
        info: { titolo: "🟢 Albero giovane", testo: "Alberello da vivaio fino a 1.5–2 m: cipresso, ulivo giovane, acero ornamentale. Palo tutore, annaffiatura abbondante. Mezz'ora di lavoro. Solo manodopera." } },
      { id: 'piant-albero-caro', label: "Albero grande / semimaturo (oltre 5 m, zolla pesante)", dot: '#ef4444', tipo: 'slider', min: 80, max: 500, step: 20, unita: '€/albero', media: 150,
        info: { titolo: "🔴 Albero grande", testo: "Semimaturo con zolla grossa: platano, quercia, olivo adulto, albero da frutto in vaso grande. Ci vuole la macchina o il cavalletto per sollevarlo, scavo profondo, tutori robusti." } },
    ]
  },
  {
    sezione: 'Installazione irrigazione',
    domande: [
      { id: 'irrigaz-piccolo', label: "Impianto piccolo (100 m², 4 zone, terreno facile)", tipo: 'slider', min: 300, max: 1500, step: 50, unita: '€', media: 650,
        info: { titolo: "Irrigazione piccola", testo: "Giardino di casa, 4 zone (prato + arbusti), tubazioni base, nessuno scavo difficile, terreno normale. Include manodopera e materiale base. Media di mercato: 500–800 €." } },
      { id: 'irrigaz-grande', label: "Impianto grande (oltre 500 m², 12 zone, con scavi)", tipo: 'slider', min: 1500, max: 8000, step: 200, unita: '€', media: 3500,
        info: { titolo: "Irrigazione grande", testo: "Parco o giardino ampio, molte zone, tubazioni interrate con scavi, controller programmabile, testine premium anti-vandalo. Lavoro da più giorni. Media: 2500–5000 €, ma dipende moltissimo dai materiali." } },
    ]
  },
  {
    sezione: 'Noleggio attrezzi (quanto lo fai pagare al cliente)',
    domande: [
      { id: 'noleg-piccolo', label: "Piccoli attrezzi (fresa, soffiatore, trinciatutto)", tipo: 'slider', min: 20, max: 150, step: 10, unita: '€/giorno', media: 60,
        info: { titolo: "Noleggio attrezzatura piccola", testo: "Fresa del terreno, soffiatore professionale, trinciatutto a scoppio. Noleggio di mercato: 40–80 €/giorno. Se è tua la aggiungi come usura, non come noleggio." } },
      { id: 'noleg-medio', label: "Trattorino, motocarriola, miniescavatore 1 t", tipo: 'slider', min: 80, max: 400, step: 20, unita: '€/giorno', media: 160,
        info: { titolo: "Noleggio medio", testo: "Trattorino rasaerba da parco, motocarriola cingolata, miniescavatore 1 tonnellata. Noleggio: 100–250 €/giorno. Utile per grandi spazi o movimenti terra leggeri." } },
      { id: 'noleg-grande', label: "Piattaforma aerea (cestello)", tipo: 'slider', min: 200, max: 1000, step: 50, unita: '€/giorno', media: 450,
        info: { titolo: "Noleggio piattaforma aerea", testo: "Cestello semovente fino a 10–14 m: fondamentale per potature alte in sicurezza. Noleggio: 300–600 €/giorno. Considera anche il trasporto se non la guidi tu." } },
      { id: 'noleg-pesante', label: "Escavatore / mezzo pesante (oltre 3 t)", tipo: 'slider', min: 400, max: 2000, step: 100, unita: '€/giorno', media: 850,
        info: { titolo: "Noleggio mezzo pesante", testo: "Escavatore da 3–8 tonnellate, carro gru, autocaricante. Noleggio: 600–1200 €/giorno, spesso con trasporto su bilico a parte (150–300 €). Usato per impianti grandi, sbancamenti, abbattimenti complessi." } },
    ]
  },
  {
    sezione: 'Spese di trasferta e usura',
    domande: [
      { id: 'spese-fisse', label: "Aggiungo al preventivo per coprire le spese fisse", tipo: 'slider', min: 0, max: 120, step: 5, unita: '€ per mezza giornata', media: 25,
        info: { titolo: "Spese fisse", testo: "In media un giardiniere aggiunge 20–35 € per mezza giornata per coprire: carburante (8–12 €), usura attrezzatura (5–10 €), assicurazione e telefono (5–8 €). L'AI scala automaticamente in base alla durata del lavoro e alla distanza." } },
      { id: 'materiali', label: "Materiali (terra, pali, legacci…): come li fai pagare?", tipo: 'chips',
        opzioni: ['Al costo esatto', 'Inclusi nel preventivo', '+15% di ricarico', '+30% di ricarico', 'Un altro ricarico (scrivilo nelle note)'], default: 0 },
    ]
  },
  {
    sezione: 'Personale',
    domande: [
      { id: 'collaboratori', label: "Lavori con altre persone?", tipo: 'chips',
        opzioni: ['No, lavoro sempre da solo', 'A volte, per lavori grandi'], default: 0 },
      { id: 'costo-collab', label: "Costo orario di un collaboratore", tipo: 'slider', min: 8, max: 35, step: 1, unita: '€/ora', media: 14,
        info: { titolo: "Costo collaboratore", testo: "Se paghi in nero: 10–15 €/h. Con regolare contratto: 14–20 €/h lordi. L'AI lo aggiunge al preventivo solo quando serve un secondo paio di mani." } },
    ]
  },
  {
    sezione: "Altro che l'assistente deve sapere",
    domande: [
      { id: 'extra', label: "Note libere", tipo: 'textarea',
        placeholder: "Es. lavoro solo entro 30 km, non salgo su scale oltre 4 m, ho un trincia rami professionale, non faccio siepi di cipresso, rincaro materiali personalizzato: XX%..." },
    ]
  },
];

// Cifre dei prezzi: 5 e non 5.0; i mezzi con la virgola (5,5)
function fmtNumeroPrezzo(v) { v = parseFloat(v); return Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","); }
function sliderLabel(d, val) {
  return `${fmtNumeroPrezzo(val)} ${d.unita}`;
}

function marcaMedia(d) {
  if (d.media == null) return '';
  const pct = ((d.media - d.min) / (d.max - d.min)) * 100;
  return `<div class="prev-media-mark" style="left:${pct}%"></div>`;
}

function infoBtn(d) {
  if (!d.info) return '';
  return `<button type="button" class="prev-info-btn" data-titolo="${sicuro(d.info.titolo)}" data-testo="${sicuro(d.info.testo)}" onclick="apriPrevInfo(this.dataset.titolo,this.dataset.testo)" aria-label="Informazioni">i</button>`;
}

function disegnaSezioneForm(s) {
  const domande = s.domande.map(d => {
    if (d.tipo === 'slider') {
      const val = prevDati?.[d.id] ?? d.default ?? d.media ?? d.min;
      return `<div class="prev-domanda">
        <div class="prev-label-riga">${d.dot ? `<span class="prev-dot" style="background:${d.dot}"></span>` : ''}<label>${d.label}</label>${infoBtn(d)}</div>
        <div class="prev-slider-wrap">
          <div class="prev-slider-valore" id="sv-${d.id}">${sliderLabel(d, val)}</div>
          <div class="prev-slider-track">
            <div class="prev-slider-bg"></div>
            ${marcaMedia(d)}
            <input type="range" class="prev-slider" id="sl-${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${val}"
              oninput="const v=parseFloat(this.value);document.getElementById('sv-${d.id}').textContent=fmtNumeroPrezzo(v)+' ${d.unita}'">
          </div>
        </div>
      </div>`;
    }
    if (d.tipo === 'chips') {
      const sel = prevDati?.[d.id] ?? d.default ?? 0;
      const chips = d.opzioni.map((o, i) =>
        `<button type="button" class="prev-chip${sel === i ? ' sel' : ''}" onclick="prevChipSel(this,'${d.id}')">${o}</button>`
      ).join('');
      return `<div class="prev-domanda">
        <div class="prev-label-riga"><label>${d.label}</label>${infoBtn(d)}</div>
        <div class="prev-chips" id="chips-${d.id}">${chips}</div>
      </div>`;
    }
    if (d.tipo === 'textarea') {
      const val = prevDati?.[d.id] ?? '';
      return `<div class="prev-domanda">
        <div class="prev-label-riga"><label>${d.label}</label></div>
        <textarea class="prev-nota" id="ta-${d.id}" placeholder="${d.placeholder || ''}" rows="4">${val}</textarea>
      </div>`;
    }
    return '';
  }).join('');
  return `<div class="prev-sezione"><h3>${s.sezione}</h3>${domande}</div>`;
}

function prevChipSel(btn, id) {
  btn.closest('.prev-chips').querySelectorAll('.prev-chip').forEach(c => c.classList.remove('sel'));
  btn.classList.add('sel');
}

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

function apriPrevForm() {
  $('prev-form-corpo').innerHTML = PREV_FORM.map(disegnaSezioneForm).join('');
  $('prev-form').hidden = false;
  document.body.classList.add('bloccato');
  $('prev-form-corpo').scrollTop = 0;
}

function chiudiPrevForm() {
  chiudiPrevInfo();
  $('prev-form').hidden = true;
  document.body.classList.remove('bloccato');
}

function salvaPrevForm() {
  const dati = {};
  PREV_FORM.forEach(s => s.domande.forEach(d => {
    if (d.tipo === 'slider') {
      const el = $(`sl-${d.id}`);
      dati[d.id] = el ? parseFloat(el.value) : (d.media ?? d.min);
    } else if (d.tipo === 'chips') {
      const chips = document.querySelectorAll(`#chips-${d.id} .prev-chip`);
      chips.forEach((c, i) => { if (c.classList.contains('sel')) dati[d.id] = i; });
      if (dati[d.id] === undefined) dati[d.id] = d.default ?? 0;
    } else if (d.tipo === 'textarea') {
      const el = $(`ta-${d.id}`);
      dati[d.id] = el ? el.value.trim() : '';
    }
  }));
  prevDati = dati;
  dbSalva();
  chiudiPrevForm();
  disegnaPreventivi();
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
// Calcola imponibile e IVA per aliquota: [{perc, imponibile, iva}]
function ivaBreakdown(voci, ivaSrc) {
  const att = ivaArray(ivaSrc);
  const def = att[0] ?? 0;
  if (!def) return []; // forfettario
  const gruppi = {};
  voci.forEach(v => {
    const p = v.iva !== undefined ? +v.iva : def;
    gruppi[p] = (gruppi[p] || 0) + (parseFloat(v.importo) || 0);
  });
  return Object.entries(gruppi).filter(([,i]) => i > 0)
    .map(([p, imp]) => ({ perc: +p, imponibile: imp, iva: arrotonda(imp * +p / 100) }));
}
async function generaPreventivo(descrizione) {
  if (!ANTHROPIC_KEY) { apriChiaveAI('preventivi'); return null; }
  const campioni = lavori
    .filter(l => l.fatto && !l.iniziale && l.prezzo > 0)
    .slice(-20)
    .map(l => `- ${l.cosa || 'lavoro'} → ${euro(l.prezzo)}${costiDi(l) ? ` (costi ${euro(costiDi(l))})` : ''}`);
  const contestoPrezzi = campioni.length ? `Lavori recenti con prezzi:\n${campioni.join('\n')}` : 'Nessun lavoro precedente registrato.';
  const contestoQ = prevDati && typeof prevDati === 'object' && Object.keys(prevDati).length > 0 ? `Tariffe artigiano: ${JSON.stringify(prevDati)}` : '';
  const system = `Sei un assistente che genera preventivi per artigiani italiani.
Rispondi SOLO con un oggetto JSON valido, nessun testo fuori:
{"voci":[{"descrizione":"...","importo":100}],"note":""}
Voci dettagliate ma concise. Importi in euro, numeri interi. Nota vuota se non serve.
${contestoPrezzi}
${contestoQ}`;
  const ctrl = new AbortController();
  const scadenza = setTimeout(() => ctrl.abort(), 20000);
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      signal: ctrl.signal, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 800, system, messages: [{ role: 'user', content: descrizione }] })
    }).finally(() => clearTimeout(scadenza));
    if (!resp.ok) {
      const err = new Error('API ' + resp.status); err.stato = resp.status;
      try { err.dettaglio = (await resp.json())?.error?.message || ''; } catch (_) {}
      throw err;
    }
    const json = await resp.json();
    const raw = (Array.isArray(json.content) ? json.content : []).filter(b => b?.type === 'text').map(b => b.text || '').join('').trim();
    const match = raw.match(/\{[\s\S]*\}/);
    const dati = JSON.parse(match ? match[0] : raw);
    return { voci: (dati.voci || []).map(v => ({ descrizione: v.descrizione || '', importo: +(v.importo) || 0 })), note: dati.note || '' };
  } catch (e) {
    if (e.stato === 401) { ANTHROPIC_KEY = ''; try { localStorage.removeItem('anthropic_key'); } catch(_){} }
    return null;
  }
}

async function avviaGeneraPreventivo() {
  const txt = $('prev-bar-txt'); if (!txt) return;
  const desc = txt.value.trim();
  if (!desc) { avvisa('Descrivi prima il lavoro da fare'); return; }
  const invia = $('prev-bar-invia');
  if (invia) { invia.disabled = true; invia.innerHTML = '<span class="mic-box-elabora"><span></span><span></span><span></span></span>'; }
  const ris = await generaPreventivo(desc);
  if (invia) { invia.disabled = false; invia.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>'; }
  if (!ris) { avvisa('Il preventivo non si è preparato. Riprova tra poco.'); return; }
  txt.value = ''; txt.style.height = 'auto'; cambiaModoAI('prev', false);   // preventivo fatto: torna "Parla"
  const _defIva = ivaArray()[0] ?? 0;
  _prevBozzaVoci = ris.voci.map(v => ({ ...v, iva: v.iva ?? _defIva })); _prevBozzaNote = ris.note; _prevBozzaInput = desc; _prevEditId = null;
  _prevVista = 'anteprima'; disegnaPreventivi();
}

function avviaMicPrevBar() {
  const btn = $('prev-bar-mic'); if (!btn) return;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { avvisa('Qui il microfono non funziona: scrivi invece di parlare.'); return; }
  if (btn.classList.contains('ascolta')) return;
  btn.classList.add('ascolta'); btn.innerHTML = SVG_MIC + ' In ascolto…'; $('ai-mic')?.classList.add('ascolta');
  const sr = new SpeechRecognition();
  sr.lang = 'it-IT'; sr.interimResults = false; sr.continuous = false;
  sr.onresult = e => {
    const testo = e.results[0]?.[0]?.transcript || '';
    btn.classList.remove('ascolta'); btn.innerHTML = SVG_MIC + ' Parla'; $('ai-mic')?.classList.remove('ascolta');
    const txt = $('prev-bar-txt');
    if (txt && testo) { txt.value = testo; cambiaModoAI('prev', true); }   // il testo detto compare nella casella, con la freccia per generare
  };
  sr.onerror = sr.onend = () => { $('ai-mic')?.classList.remove('ascolta'); if (btn.classList.contains('ascolta')) { btn.classList.remove('ascolta'); btn.innerHTML = SVG_MIC + ' Parla'; } };
  sr.start();
}

function disegnaPrevVoci() {
  const el = $('prev-ant-voci'); if (!el) return;
  const att = ivaArray(); const mostraIva = att.length > 1 || (att.length === 1 && att[0] > 0 && false); // selettore solo se >1 aliquota
  const mostraSel = att.filter(r => r > 0).length > 1;
  el.innerHTML = _prevBozzaVoci.map((v, i) => {
    const vIva = v.iva !== undefined ? +v.iva : (att[0] ?? 0);
    return `
    <div class="prev-voce">
      <textarea class="prev-voce-desc" placeholder="Descrizione" data-i="${i}" rows="1">${sicuro(v.descrizione)}</textarea>
      <div class="prev-voce-fondo">
        <input class="prev-voce-imp" value="${v.importo || ''}" placeholder="€ importo" data-i="${i}" inputmode="decimal">
        <button class="prev-voce-togli" data-i="${i}" aria-label="Rimuovi">✕</button>
      </div>
      ${mostraSel ? `<div class="prev-voce-iva">${att.filter(r=>r>0).map(r=>`<button type="button" class="prev-iva-btn${vIva===r?' attivo':''}" data-i="${i}" data-iva="${r}">${r}%</button>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
  el.querySelectorAll('.prev-voce-desc').forEach(ta => {
    const resize = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    resize();
    ta.oninput = e => { _prevBozzaVoci[+e.target.dataset.i].descrizione = e.target.value; resize(); aggiornaTotalePrev(); };
  });
  el.querySelectorAll('.prev-voce-imp').forEach(inp => { inp.oninput = e => { _prevBozzaVoci[+e.target.dataset.i].importo = parseFloat(e.target.value.replace(',', '.')) || 0; aggiornaTotalePrev(); }; });
  el.querySelectorAll('.prev-voce-togli').forEach(btn => { btn.onclick = e => { _prevBozzaVoci.splice(+e.currentTarget.dataset.i, 1); disegnaPrevVoci(); aggiornaTotalePrev(); }; });
  el.querySelectorAll('.prev-iva-btn').forEach(btn => { btn.onclick = () => { _prevBozzaVoci[+btn.dataset.i].iva = +btn.dataset.iva; disegnaPrevVoci(); aggiornaTotalePrev(); }; });
}

function aggiornaTotalePrev() {
  const bd = ivaBreakdown(_prevBozzaVoci, datiAttivita.iva);
  const totFinale = prevTotale(_prevBozzaVoci) + bd.reduce((s,r) => s + r.iva, 0);
  const totRow = $('prev-corpo')?.querySelector('.prev-tot-riga b');
  if (totRow) totRow.textContent = euro(totFinale);
  const totLabel = $('prev-corpo')?.querySelector('.prev-tot-riga span');
  if (totLabel) totLabel.textContent = !bd.length ? 'Totale' : bd.length === 1 ? `Totale + IVA ${bd[0].perc}%` : 'Totale IVA inclusa';
}

function prevAggiungiVoce() { const att = ivaArray(); _prevBozzaVoci.push({ descrizione: '', importo: 0, iva: att[0] ?? 0 }); disegnaPrevVoci(); aggiornaTotalePrev(); }

function salvaPrevBozza(stato = 'bozza', mostraAvviso = true) {
  const anno = new Date().getFullYear();
  const p = {
    id: Date.now(),
    numero: `${anno}/${String(_prevContatore).padStart(3, '0')}`,
    data: tra(0), clienteNome: _prevBozzaCliente, clienteIndirizzo: _prevBozzaIndirizzo,
    validita: _prevBozzaValidita, condPagamento: _prevBozzaCondPag, inizioLavori: _prevBozzaInizio,
    voci: _prevBozzaVoci.map(v => ({ ...v })),
    note: _prevBozzaNote,
    totale: prevTotale(_prevBozzaVoci),
    iva: datiAttivita.iva, stato,
  };
  if (_prevEditId !== null) {
    const idx = preventivi.findIndex(x => x.id === _prevEditId);
    if (idx >= 0) { p.id = preventivi[idx].id; p.numero = preventivi[idx].numero; preventivi[idx] = p; }
  } else { preventivi.push(p); _prevContatore++; }
  _prevBozzaVoci = []; _prevBozzaNote = ''; _prevEditId = null; _prevBozzaCliente = ''; _prevBozzaIndirizzo = ''; _prevBozzaValidita = 30; _prevBozzaCondPag = null; _prevBozzaInizio = null; _prevVista = 'lista';
  dbSalva(); disegnaPreventivi(); if (mostraAvviso) avvisa('Preventivo salvato');
}

function scartaPrev() {
  _prevBozzaVoci = []; _prevBozzaNote = ''; _prevEditId = null;
  _prevBozzaCliente = ''; _prevBozzaIndirizzo = ''; _prevBozzaValidita = 30;
  _prevBozzaCondPag = null; _prevBozzaInizio = null;
  _prevBozzaStatoOrig = 'bozza'; _prevBozzaSnapOrig = null;
  _prevVista = 'lista';
  disegnaPreventivi();
}
function tornaIndietroConBozza() {
  if (_prevBozzaVoci.length > 0) {
    const snapNow = JSON.stringify({ voci: _prevBozzaVoci, note: _prevBozzaNote, cliente: _prevBozzaCliente, indirizzo: _prevBozzaIndirizzo, validita: _prevBozzaValidita, condPag: _prevBozzaCondPag, inizio: _prevBozzaInizio });
    const cambiato = !_prevBozzaSnapOrig || snapNow !== _prevBozzaSnapOrig;
    const stato = cambiato ? 'bozza' : _prevBozzaStatoOrig;
    salvaPrevBozza(stato, false);
  } else { scartaPrev(); }
}
function salvaPrevESaltiAPDF() {
  salvaPrevBozza('inviato'); // salva e torna alla lista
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
  dbSalva(); disegnaPreventivi();
  avvisa('Preventivo eliminato', { etichetta: 'Annulla', fai: () => { preventivi.splice(idx, 0, copia); dbSalva(); disegnaPreventivi(); } });
}

function condividiPrevWhatsApp(id) {
  const p = preventivi.find(x => x.id === id); if (!p) return;
  if (!p.clienteNome) { avvisa('Aggiungi il nome del cliente prima di inviare'); return; }
  const bd = ivaBreakdown(p.voci, p.iva);
  const ivaWa = bd.reduce((s,r) => s + r.iva, 0);
  const totale = p.totale + ivaWa;
  const righe = [
    datiAttivita.nome ? `*${datiAttivita.nome}*` : '',
    `Preventivo N° ${p.numero} — ${new Date(p.data + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    `Cliente: ${p.clienteNome}`,
    '',
    ...p.voci.map(v => `• ${maiuscola(v.descrizione)}: ${euro(v.importo)}`),
    '',
    ...(bd.length ? [`Imponibile: ${euro(p.totale)}`, ...bd.map(r => `IVA ${r.perc}%: ${euro(r.iva)}`)] : []),
    `*Totale: ${euro(totale)}*`,
    p.note ? `\n_${p.note}_` : '',
  ].filter(r => r !== '');
  const tel = String(extra[p.clienteNome]?.tel || '').replace(/\s+/g, '');
  const testo = encodeURIComponent(righe.join('\n'));
  window.open(tel ? `https://wa.me/${tel}?text=${testo}` : `https://wa.me/?text=${testo}`);
}

function cercaClientePrev(input) {
  const q = normalizza(input.value);
  const lista = $('prev-cli-lista'); if (!lista) return;
  const nomi = nomiClienti().filter(n => !q || normalizza(n).includes(q));
  const aggiungi = q && !nomi.some(n => normalizza(n) === q);
  if (!nomi.length && !aggiungi) { lista.hidden = true; return; }
  lista.innerHTML = nomi.slice(0, 8).map(n => `<button type="button" class="nn-cli" data-nome="${sicuro(n)}"><span>${sicuro(n)}</span></button>`).join('')
    + (aggiungi ? `<button type="button" class="nn-cli prev-cli-nuovo" data-nome="${sicuro(input.value.trim())}"><span>+ Aggiungi "<b>${sicuro(input.value.trim())}</b>"</span><small>nuovo cliente</small></button>` : '');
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
      // Aggiungi come nuovo cliente in extra se non c'è
      if (b.classList.contains('prev-cli-nuovo') && !extra[nome]) { extra[nome] = { tel: '', colore: '', ripeti: false, note: '', mesiSemestrale: [] }; dbSalva(); }
    };
  });
  lista.hidden = false;
}

async function avviaMicPrev() {
  const btn = $('prev-mic-btn'); if (!btn) return;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { avvisa('Qui il microfono non funziona: scrivi invece di parlare.'); return; }
  if (!ANTHROPIC_KEY) { apriChiaveAI('prev'); return; }
  if (btn.classList.contains('ascolta')) return;
  btn.classList.add('ascolta');
  btn.innerHTML = '<span class="mic-box-elabora"><span></span><span></span><span></span></span>';
  const sr = new SpeechRecognition();
  sr.lang = 'it-IT'; sr.interimResults = false; sr.continuous = false; sr.maxAlternatives = 1;
  sr.onresult = async (e) => {
    const testo = e.results[0]?.[0]?.transcript || '';
    if (!testo) { btn.classList.remove('ascolta'); btn.innerHTML = SVG_MIC; return; }
    try {
      const vociJson = JSON.stringify(_prevBozzaVoci.map(v => ({ descrizione: v.descrizione, importo: v.importo })));
      const risposta = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({
          model: 'claude-haiku-5-5', max_tokens: 600,
          system: 'Sei un assistente per preventivi di artigiani. Rispondi SOLO con JSON valido, nient\'altro.',
          messages: [{ role: 'user', content: `Voci preventivo attuali: ${vociJson}\n\nL\'artigiano ha detto: "${testo}"\n\nAggiorna le voci di conseguenza (modifica, aggiungi o togli voci). Rispondi SOLO con JSON: {"voci":[{"descrizione":"...","importo":0}]}` }]
        })
      });
      const dati = await risposta.json();
      const ris = JSON.parse(dati.content?.find(b => b?.type === 'text')?.text || 'null');
      if (ris?.voci?.length) { _prevBozzaVoci = ris.voci; disegnaPrevVoci(); aggiornaTotalePrev(); avvisa('Voci aggiornate'); }
    } catch (err) { avvisa('Non è andato a buon fine. Riprova tra poco.'); }
    btn.classList.remove('ascolta'); btn.innerHTML = SVG_MIC;
  };
  sr.onerror = () => { btn.classList.remove('ascolta'); btn.innerHTML = SVG_MIC; };
  sr.onend = () => { if (btn.classList.contains('ascolta')) { btn.classList.remove('ascolta'); btn.innerHTML = SVG_MIC; } };
  sr.start();
}

function disegnaPreventivi() {
  const corpo = $('prev-corpo');
  const bar = $('prev-bar');
  // Barra input: visibile solo nella lista; nascosta in anteprima/completo
  if (bar) {
    bar.hidden = _prevVista !== 'lista' || (prevDati === null && !_prevSkipped);
    if (!bar.hidden) {
      const mic = $('prev-bar-mic'); if (mic && !mic.innerHTML.trim()) mic.innerHTML = SVG_MIC + ' Parla';
      aggiornaCaselleAI();
    }
  }
  // Pill "Tariffe": visibile solo nella lista quando l'utente ha saltato ma non ancora compilato
  const hp = $('prev-hint-pill');
  if (hp) hp.hidden = !(_prevVista === 'lista' && prevDati === null && _prevSkipped);

  corpo.style.paddingBottom = '';

  if (_prevVista === 'completo') {
    const p = preventivi.find(x => x.id === _prevCompletoId);
    if (!p) { _prevVista = 'lista'; disegnaPreventivi(); return; }
    const bd = ivaBreakdown(p.voci, p.iva);
    const ivaImporto = bd.reduce((s,r) => s + r.iva, 0);
    const totaleFinale = p.totale + ivaImporto;
    const forfettario = !ivaArray(p.iva).some(r => r > 0);
    const datiOk = datiAttivita.nome && datiAttivita.piva;
    corpo.innerHTML = `
      <button class="prev-torna" onclick="_prevVista='lista';disegnaPreventivi()">${iconaLinea('indietro')}Tutti i preventivi</button>
      ${!datiOk ? `<div class="prev-doc-warn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17v.5"/></svg><span>Aggiungi nome e P.IVA in Impostazioni → La tua attività per completare il documento.</span></div>` : ''}
      <div class="prev-doc">
        <div class="prev-doc-header">
          <div class="prev-doc-azienda">${sicuro(datiAttivita.nome || 'La tua attività')}</div>
          <div class="prev-doc-info">${[datiAttivita.piva ? `P.IVA ${sicuro(datiAttivita.piva)}` : '', datiAttivita.telefono ? sicuro(datiAttivita.telefono) : '', datiAttivita.email ? sicuro(datiAttivita.email) : ''].filter(Boolean).join(' · ')}</div>
          ${datiAttivita.indirizzo ? `<div class="prev-doc-info">${sicuro(datiAttivita.indirizzo)}</div>` : ''}
        </div>
        <div class="prev-doc-titolo">PREVENTIVO N° ${sicuro(p.numero)}</div>
        <div class="prev-doc-data">${new Date(p.data + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}${p.validita ? ` · Valido per ${p.validita} giorni` : ''}</div>
        <div class="prev-doc-cliente">
          <div>Cliente: <input id="prev-cliente-input" value="${sicuro(p.clienteNome || '')}" placeholder="Nome cliente"></div>
          ${p.clienteIndirizzo ? `<div class="prev-doc-indirizzo">${sicuro(p.clienteIndirizzo)}</div>` : ''}
        </div>
        <table class="prev-doc-voci">
          <thead><tr><th>Descrizione</th><th>Importo</th></tr></thead>
          <tbody>${p.voci.map(v => `<tr><td>${sicuro(maiuscola(v.descrizione))}</td><td>${euro(v.importo)}</td></tr>`).join('')}</tbody>
        </table>
        ${bd.length ? `<div class="prev-doc-tot-riga"><span>Imponibile</span><span>${euro(p.totale)}</span></div>
        ${bd.map(r => `<div class="prev-doc-tot-riga"><span>IVA ${r.perc}%${bd.length>1?` (su ${euro(r.imponibile)})`:''}  </span><span>${euro(r.iva)}</span></div>`).join('')}` : ''}
        <div class="prev-doc-tot-riga prev-doc-tot-finale"><span>Totale</span><span>${euro(totaleFinale)}</span></div>
        ${forfettario ? `<div class="prev-doc-forfettario">Operazione in regime forfettario ai sensi dell'art. 1, cc. 54-89, L. 190/2014 – esente IVA</div>` : ''}
        ${(p.note || p.condPagamento || p.inizioLavori) ? `<div class="prev-doc-note">${[
          p.note ? `Note: ${sicuro(p.note)}` : '',
          p.condPagamento ? `Pagamento: ${sicuro(p.condPagamento)}` : '',
          p.inizioLavori ? `Tempi: ${sicuro(p.inizioLavori)}` : '',
        ].filter(Boolean).join('<br>')}</div>` : ''}
      </div>
      <div class="prev-azioni-pdf">
        <button class="prev-stampa" onclick="window.print()">Stampa / Salva PDF</button>
        <button class="prev-wa" onclick="condividiPrevWhatsApp(${p.id})">Manda su WhatsApp</button>
      </div>`;
    $('prev-cliente-input').onchange = e => {
      const idx = preventivi.findIndex(x => x.id === _prevCompletoId);
      if (idx >= 0) { preventivi[idx].clienteNome = e.target.value.trim(); dbSalva(); }
    };
    return;
  }

  if (_prevVista === 'nuovo') { _prevVista = 'lista'; } // non esiste più, vai alla lista

  if (_prevVista === 'anteprima') {
    const tot = prevTotale(_prevBozzaVoci);
    const _bd0 = ivaBreakdown(_prevBozzaVoci, datiAttivita.iva);
    const ivaImporto = _bd0.reduce((s,r)=>s+r.iva,0);
    corpo.innerHTML = `
      <button class="prev-torna" onclick="tornaIndietroConBozza()">${iconaLinea('indietro')}Indietro</button>
      <div class="k-blocco">
        <div class="k-titolo"><h2>Cliente</h2></div>
        <div class="prev-cerca-cliente inbox-cerca-cliente">
          <input id="prev-cli-input" class="imp-input" value="${sicuro(_prevBozzaCliente)}" placeholder="Nome cliente (cerca o aggiungi)" autocomplete="off"
            oninput="cercaClientePrev(this)" onfocus="cercaClientePrev(this)">
          <div class="inbox-cerca-risultati" id="prev-cli-lista" hidden></div>
        </div>
        <input id="prev-ind-input" class="imp-input" style="margin-top:8px" value="${sicuro(_prevBozzaIndirizzo)}" placeholder="Indirizzo / Via (facoltativo)"
          oninput="_prevBozzaIndirizzo=this.value.trim()">
      </div>
      <div class="k-blocco">
        <div class="k-titolo"><h2>Anteprima preventivo</h2></div>
        <p style="font-size:var(--t-s);color:var(--testo-2);margin:0 0 12px">Modifica le voci se vuoi, poi salva o scarta.</p>
        <div class="prev-ant-voci" id="prev-ant-voci"></div>
        <div class="prev-ant-azioni">
          <button class="prev-aggiungi" onclick="prevAggiungiVoce()">+ Aggiungi voce</button>
          <button class="prev-mic-btn" id="prev-mic-btn" onclick="avviaMicPrev()" title="Modifica con il microfono">${SVG_MIC}</button>
        </div>
        <div class="prev-tot-riga">
          <span>${!_bd0.length ? 'Totale' : _bd0.length===1 ? `Totale + IVA ${_bd0[0].perc}%` : 'Totale IVA inclusa'}</span>
          <b>${euro(tot + ivaImporto)}</b>
        </div>
        ${_prevBozzaNote ? `<p style="font-size:var(--t-m);color:var(--testo-2);margin:8px 0 0;font-style:italic">${sicuro(_prevBozzaNote)}</p>` : ''}
        <div class="prev-validita-riga">
          <span>Offerta valida per</span>
          <input id="prev-validita-input" class="prev-validita-num" type="number" min="1" max="365" value="${_prevBozzaValidita}" inputmode="numeric">
          <span>giorni</span>
        </div>
        <div class="prev-extra-riga">
          <label class="prev-extra-toggle">
            <input type="checkbox" id="prev-condpag-check" ${_prevBozzaCondPag !== null ? 'checked' : ''}>
            <span>Pagamento</span>
          </label>
          <label class="prev-extra-toggle">
            <input type="checkbox" id="prev-inizio-check" ${_prevBozzaInizio !== null ? 'checked' : ''}>
            <span>Tempi lavori</span>
          </label>
        </div>
        ${_prevBozzaCondPag !== null ? `<input id="prev-condpag-txt" class="imp-input" style="margin:4px 0 4px" value="${sicuro(_prevBozzaCondPag)}" placeholder="Es. contanti, bonifico, 30% acconto…">` : ''}
        ${_prevBozzaInizio !== null ? `<input id="prev-inizio-txt" class="imp-input" style="margin:4px 0 2px" value="${sicuro(_prevBozzaInizio)}" placeholder="Es. inizio entro 7 giorni, durata 2 giorni">` : ''}
      </div>
      <div class="prev-azioni-ant">
        <button class="prev-stampa" onclick="salvaPrevESaltiAPDF()">Salva e genera PDF</button>
        <button class="prev-annulla" onclick="scartaPrev()">Annulla</button>
      </div>`;
    disegnaPrevVoci();
    $('prev-cli-input')?.addEventListener('blur', () => { setTimeout(() => { const r = $('prev-cli-lista'); if (r) r.hidden = true; }, 200); });
    $('prev-validita-input')?.addEventListener('input', e => { _prevBozzaValidita = Math.max(1, parseInt(e.target.value) || 30); });
    $('prev-condpag-check')?.addEventListener('change', e => {
      _prevBozzaCondPag = e.target.checked ? '' : null;
      disegnaPreventivi();
    });
    $('prev-condpag-txt')?.addEventListener('input', e => { _prevBozzaCondPag = e.target.value; });
    $('prev-inizio-check')?.addEventListener('change', e => {
      _prevBozzaInizio = e.target.checked ? '' : null;
      disegnaPreventivi();
    });
    $('prev-inizio-txt')?.addEventListener('input', e => { _prevBozzaInizio = e.target.value; });
    return;
  }

  // Prima volta: schermata benvenuto (questionario mai visto e non saltato)
  if (prevDati === null && !_prevSkipped) {
    corpo.innerHTML = `
      <div class="prev-intro">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
        <h2>Quanto chiedi per ogni lavoro?</h2>
        <p>Dimmi le tue tariffe tipo: l'assistente le usa per fare preventivi precisi, su misura per come lavori tu.</p>
        <button class="salva" style="width:auto;padding:0 32px" onclick="apriPrevForm()">Imposta ora</button>
        <button class="prev-salta" onclick="saltaPrevIntro()">Faccio dopo</button>
      </div>`;
    return;
  }

  // Vista lista
  if (!preventivi.length) {
    corpo.innerHTML = `
      <div class="vuoto-dire prev-vuoto"><b>Nessun preventivo</b>${esempioDaDire('Preventivo per Bianchi: potatura di 20 metri di siepe', 'prev-bar-mic')}</div>`;
    return;
  }

  corpo.innerHTML = `
    <div class="prev-lista-header">
      <h2>${preventivi.length} preventiv${preventivi.length === 1 ? 'o' : 'i'}</h2>
    </div>
    ${preventivi.slice().reverse().map(p => `
      <div class="prev-card${p.stato === 'bozza' ? ' prev-card--bozza' : ''}">
        <div class="prev-card-testa">
          <div>
            <div class="prev-card-num">N° ${sicuro(p.numero)} · ${dataBreve(p.data)}${p.stato === 'bozza' ? '<span class="prev-bozza-badge">Bozza</span>' : ''}</div>
            ${p.clienteNome ? `<div style="font-size:var(--t-m);font-weight:700;margin-top:2px">${sicuro(p.clienteNome)}</div>` : ''}
          </div>
          <div class="prev-card-tot">${euro(p.totale)}</div>
        </div>
        <div class="prev-card-voci">${p.voci.slice(0, 3).map(v => sicuro(maiuscola(v.descrizione))).join(' · ')}${p.voci.length > 3 ? ` · +${p.voci.length - 3}` : ''}</div>
        <div class="prev-card-btn">
          <button class="prev-modifica" onclick="modificaPrev(${p.id})">Modifica</button>
          <button class="prev-wa-card" onclick="condividiPrevWhatsApp(${p.id})">WhatsApp</button>
          <button class="prev-elimina" onclick="eliminaPrev(${p.id})">Elimina</button>
        </div>
      </div>`).join('')}`;
}

(async () => {
  await ARCHIVIO.apri();
  await dbCarica();
  if (aggiornaCondominiSemestrali() | aggiornaTipoAzienda()) await dbSalva();   // | e non ||: tutti e due gli aggiornamenti devono girare
  ARCHIVIO.segnaPronto();
  tutto();
  // Auto-resize textarea barra preventivi
  const barTxt = $('prev-bar-txt');
  if (barTxt) barTxt.addEventListener('input', () => { barTxt.style.height = 'auto'; barTxt.style.height = barTxt.scrollHeight + 'px'; });
  aggiornaBadge(); aggiornaBadgeNote(); // numeri dell'inbox e delle note ricaricati dal telefono
  if (zonaScelta) caricaMeteo();        // previsioni della tua zona (all'avvio erano partite con quella di prova)
  controllaCronometro(); disegnaAvvisiHome(); segnaAccesso();   // cronometro dimenticato acceso? prima controllo, poi segno l'accesso
})();

// PROVA "Salva sopra la tastiera" (solo foglio Nuovo cliente).
// Quando la tastiera si apre, la parte visibile dello schermo (visualViewport) si accorcia:
// il foglio prende esattamente quell'altezza, e il suo piede con "Salva" finisce subito sopra la tastiera.
// ======== ADATTAMENTO ALLA TASTIERA ========
function adattaFoglioTastiera() {
  const vv = window.visualViewport, f = $('foglio');
  if (!vv || !f) return;
  const tastiera = window.innerHeight - vv.height - vv.offsetTop;   // quanto spazio occupa la tastiera
  if (!f.hidden && tastiera > 80) {
    f.classList.add('con-tastiera');
    f.style.top = vv.offsetTop + 'px'; f.style.height = vv.height + 'px'; f.style.bottom = 'auto';
  } else if (f.classList.contains('con-tastiera')) {
    f.classList.remove('con-tastiera');
    f.style.top = f.style.height = f.style.bottom = '';
  }
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', adattaFoglioTastiera);
  visualViewport.addEventListener('scroll', adattaFoglioTastiera);
}

// Data della versione in uso (quando è stata pubblicata): serve a capire se il telefono ha l'ultima
try {
  const v = new Date(document.lastModified);
  if (!isNaN(v)) $('versione-app').textContent = 'Versione del ' + v.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
} catch (e) {}