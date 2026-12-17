// 10b-profilo-e-impostazioni.js — Le pagine Profilo e Impostazioni.

const VOCI_PROFILO = [
  VOCE_DATI_ATT,
  GRUPPI_IMP.flatMap(g => g[1]).find(v => v.id === 'zona'),
];

function disegnaCorrente() {
  if ($('vista-profilo') && !$('vista-profilo').hidden) disegnaProfilo();
  else disegnaImpostazioni();
}

let rigaApertaProfilo = null;
// (13/12) Dopo un tocco Profilo e Impostazioni si ridisegnano: la riga che era già aperta non rifà l'animazione
// d'apertura (sembrava che l'app si ricaricasse a ogni tasto) e la casella in cui si stava scrivendo resta pronta
function ridisegnaTenendo(radici, fai) {
  radici = radici.filter(Boolean);
  const aperte = radici.flatMap(r => [...r.querySelectorAll('.imp-corpo[id]')].map(c => c.id));
  const a = document.activeElement;
  const fuoco = a && a.id && radici.some(r => r.contains(a)) ? { id: a.id, da: a.selectionStart, a: a.selectionEnd } : null;
  fai();
  aperte.forEach(id => document.getElementById(id)?.classList.add('gia-aperta'));
  const n = fuoco && document.getElementById(fuoco.id);
  if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); try { if (fuoco.da != null) n.setSelectionRange(fuoco.da, fuoco.a); } catch (e) {} }
}
// ======== PROFILO ========
// (16/12, scelta del titolare da prove/profilo-prima-dopo) A righe: in cima la carta della tua attività, poi due gruppi
// di righe "nome · valore ›". Toccando una riga si apre la sua pagina (rigaApertaProfilo = la voce aperta),
// con "‹ Profilo" per tornare. Dentro la pagina c'è lo stesso contenuto di prima (r.corpo).
// In arancione solo il valore di quello che manca davvero (voci con done() falso).
const GRUPPI_PROFILO = [
  ['Il lavoro', ['giorni', 'solleciti', 'fisco', 'zona']],
  ['Altro', ['persone', 'tipi', 'comuni', 'costirapidi', 'tipispesa', 'giornata', 'cronometro']],
];
const TITOLI_PAGINA_PROFILO = { 'dati-attivita': 'La tua attività' };
const FRECCIA_RIGA = '<svg class="pr-frecc" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function vociDelProfilo() {
  return [...VOCI_PROFILO, ...GRUPPI_IMP.filter(([t]) => GRUPPI_NEL_PROFILO.includes(t)).flatMap(g => g[1])]
    .filter((v, i, tutte) => v && tutte.findIndex(x => x && x.id === v.id) === i);
}
function inizialiAttivita(nome) {
  return (nome || '').split(/\s+/).filter(p => /[a-zà-ü0-9]/i.test(p)).slice(0, 2).map(p => p[0].toUpperCase()).join('');
}
let _scrollListaProfilo = 0;
// (17/12 sera) Una voce può avere una pagina dentro la sua (es. una persona in Chi lavora con te): sottoPagina() dice
// dove torna e il titolo; l'indietro (anche quello del telefono) chiude prima quella
const sottoPaginaDi = id => { const r = vociDelProfilo().find(x => x.id === id); return r && r.sottoPagina ? r.sottoPagina() : null; };
function apriPaginaProfilo(id) {
  _scrollListaProfilo = window.scrollY;
  sottoPaginaDi(id)?.chiudi();   // si riparte sempre dalla pagina della voce
  rigaApertaProfilo = id; disegnaProfilo(); window.scrollTo(0, 0);
}
function chiudiPaginaProfilo() {
  const sotto = sottoPaginaDi(rigaApertaProfilo);
  if (sotto) { sotto.chiudi(); disegnaProfilo(); window.scrollTo(0, 0); return; }
  rigaApertaProfilo = null; disegnaProfilo(); window.scrollTo(0, _scrollListaProfilo);
}
function disegnaProfilo() { ridisegnaTenendo([$('profilo-lista'), $('profilo-pagina')], _disegnaProfilo); }
function _disegnaProfilo() {
  const tutte = vociDelProfilo();
  const r = tutte.find(x => x.id === rigaApertaProfilo);
  $('profilo-lista').hidden = !!r;
  $('profilo-pagina').hidden = !r;
  if (r) {
    // (17/12) La testa è il pezzo fisso "‹ Profilo" + titolo (01b-pezzi.js)
    const sotto = r.sottoPagina ? r.sottoPagina() : null;
    $('profilo-pagina').innerHTML = (sotto ? pTesta(sotto.torna, sotto.titolo, 'pr-torna') : pTesta('Profilo', TITOLI_PAGINA_PROFILO[r.id] || r.nome, 'pr-torna'))
      + `<div class="imp-r aperta pr-pagina"><div class="imp-corpo" id="prc-${r.id}"></div></div>`;
    $('pr-torna').onclick = chiudiPaginaProfilo;
    r.corpo($('prc-' + r.id));
    return;
  }
  $('profilo-pagina').innerHTML = '';
  // La carta della tua attività
  const n = datiAttivita.nome, iniz = inizialiAttivita(n);
  const sotto = [datiAttivita.telefono, datiAttivita.indirizzo].filter(Boolean).join(' · ');
  $('profilo-elenco').innerHTML = `
    <button type="button" class="pr-attivita" data-id="dati-attivita">
      <span class="pr-iniziali" aria-hidden="true">${iniz ? sicuro(iniz) : '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'}</span>
      <span class="pr-att"><b>${n ? sicuro(n) : 'La tua attività'}</b><span class="${n ? '' : 'manca'}">${n ? (sicuro(sotto) || 'Telefono, indirizzo, P.IVA') : 'Da compilare'}</span></span>
      ${FRECCIA_RIGA}
    </button>`;
  // I gruppi di righe (una voce non messa in nessun gruppo finisce in "Altro", per non perderla)
  const messe = new Set(['dati-attivita', ...GRUPPI_PROFILO.flatMap(g => g[1])]);
  const avanzate = tutte.filter(v => !messe.has(v.id)).map(v => v.id);
  const gruppi = GRUPPI_PROFILO.map(([t, ids], i) => [t, [...ids, ...(i === GRUPPI_PROFILO.length - 1 ? avanzate : [])]
    .map(id => tutte.find(v => v.id === id)).filter(Boolean)]);
  $('profilo-gruppi').innerHTML = gruppi.filter(g => g[1].length).map(([titolo, righe]) => `
    <div class="pr-gruppo">
      <h2>${titolo}</h2>
      ${righe.map(v => { const manca = v.done && !v.done(); return `
      <button type="button" class="pr-riga" data-id="${v.id}"><span class="pr-nome">${v.nome}</span><span class="pr-valore${manca ? ' manca' : ''}">${sicuro(v.valore())}</span>${FRECCIA_RIGA}</button>`; }).join('')}
    </div>`).join('');
  $('vista-profilo').querySelectorAll('#profilo-lista [data-id]').forEach(b => { b.onclick = () => apriPaginaProfilo(b.dataset.id); });
}

function _nascondiTutti() {
  ['calendario','clienti','conti','preventivi','impostazioni','profilo'].forEach(v => {
    const el = $('vista-' + v); if (el) el.hidden = true;
  });
  document.querySelectorAll('.barra button').forEach(x => x.classList.remove('attiva'));
}

function apriProfilo() {
  rigaApertaProfilo = null;
  _nascondiTutti();
  $('vista-profilo').hidden = false;
  disegnaProfilo();
  window.scrollTo(0, 0);
}

function apriImpostazioni(tornare) {
  rigaAperta = null;
  _nascondiTutti();
  $('vista-impostazioni').hidden = false;
  const btn = $('imp-torna-btn');
  btn.hidden = false;
  btn.onclick = typeof tornare === 'function' ? tornare : tornaAlCalendario;
  const label = $('imp-torna-label');
  if (label) label.textContent = 'Indietro';   // (24/11) solo "Indietro", senza dire dove
  disegnaImpostazioni();
  window.scrollTo(0, 0);
}

function tornaAlCalendario() {
  _nascondiTutti();
  $('vista-calendario').hidden = false;
  const primo = document.querySelector('.barra button[data-vista="calendario"]');
  if (primo) primo.classList.add('attiva');
  window.scrollTo(0, 0);
}

// (24/11) Questi gruppi stanno nel Profilo (te e il tuo lavoro); nelle Impostazioni resta solo l'app
const GRUPPI_NEL_PROFILO = ['Il lavoro', 'Personalizza'];

// ======== IMPOSTAZIONI ========
// (17/12 sera, prova prove/impostazioni-tutto) Come il Profilo: un elenco di righe "nome · valore ›"; ogni riga apre una
// pagina sua (rigaAperta = la voce aperta) con "‹ Impostazioni". Una voce con azione() fa subito la cosa (niente pagina);
// una voce con interr() ha l'interruttore sulla riga (Vibrazione). nascosta() = la riga non c'è (es. app già installata).
let _scrollListaImp = 0;
const vociImpostazioni = () => GRUPPI_IMP.filter(([t]) => !GRUPPI_NEL_PROFILO.includes(t))
  .map(([t, righe]) => [t, righe.filter(r => !(r.nascosta && r.nascosta()))]).filter(g => g[1].length);
function apriPaginaImp(id) {
  const r = vociImpostazioni().flatMap(g => g[1]).find(x => x.id === id);
  if (!r) return;
  if (r.azione) return r.azione();
  if (!rigaAperta) _scrollListaImp = window.scrollY;
  rigaAperta = id; _calVisto = null; disegnaImpostazioni(); window.scrollTo(0, 0);
}
function chiudiPaginaImp() {
  rigaAperta = null; _calVisto = null; disegnaImpostazioni(); window.scrollTo(0, _scrollListaImp);
}
function disegnaImpostazioni() {
  dbSalva();   // ogni modifica alle Impostazioni passa di qui: salvo subito sul telefono
  // Molte voci, dopo una modifica, ridisegnano "le impostazioni": se sono aperte nel Profilo, ridisegno quello
  if ($('vista-profilo') && !$('vista-profilo').hidden) return disegnaProfilo();
  ridisegnaTenendo([$('i-elenco'), $('i-pagina')], _disegnaImpostazioni);
}
function _disegnaImpostazioni() {
  const gruppi = vociImpostazioni(), r = gruppi.flatMap(g => g[1]).find(x => x.id === rigaAperta && x.corpo);
  $('imp-lista').hidden = !!r;
  $('i-pagina').hidden = !r;
  if (r) {
    $('i-pagina').innerHTML = pTesta('Impostazioni', r.nome, 'it-torna') + `<div class="imp-r aperta pr-pagina"><div class="imp-corpo" id="ic-${r.id}"></div></div>`;
    $('it-torna').onclick = chiudiPaginaImp;
    r.corpo($('ic-' + r.id));
    return;
  }
  rigaAperta = null;
  $('i-pagina').innerHTML = '';
  $('i-elenco').innerHTML = gruppi.map(([titolo, righe]) => `
    <div class="pr-gruppo">
      <h2>${titolo}</h2>
      ${righe.map(v => v.interr
        ? `<div class="pr-riga imp-interr"><span class="pr-due"><span class="pr-nome">${v.nome}</span><small>${v.sotto || ''}</small></span>${pInterr(v.id, v.interr(), v.nome)}</div>`
        : `<button type="button" class="pr-riga" data-id="${v.id}"><span class="pr-nome">${v.nome}</span><span class="pr-valore${v.done && !v.done() ? ' manca' : ''}">${sicuro(v.valore ? v.valore() : '')}</span>${FRECCIA_RIGA}</button>`).join('')}
    </div>`).join('');
  $('i-elenco').querySelectorAll('[data-id]').forEach(b => { b.onclick = () => apriPaginaImp(b.dataset.id); });
  $('i-elenco').querySelectorAll('[data-p-interr]').forEach(b => { b.onclick = () => gruppi.flatMap(g => g[1]).find(x => x.id === b.dataset.pInterr).cambia(); });
}
