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
function disegnaProfilo() { ridisegnaTenendo([$('profilo-elenco'), $('profilo-gruppi')], _disegnaProfilo); }
function _disegnaProfilo() {
  const conDone = VOCI_PROFILO.filter(v => v.done).length;
  const completati = VOCI_PROFILO.filter(v => v.done && v.done()).length;
  const progEl = $('profilo-progresso');
  if (progEl) progEl.innerHTML = `${completati} di ${conDone} completati`;
  const freccina = '<svg class="freccina" width="20" height="20" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $('profilo-elenco').innerHTML = VOCI_PROFILO.map(r => `
    <div class="imp-r${r.id === rigaApertaProfilo ? ' aperta' : ''}">
      <button type="button" class="imp-testa" data-id="${r.id}" aria-expanded="${r.id === rigaApertaProfilo}">
        <span><strong>${r.nome}</strong><small>${sicuro(r.valore())}</small></span>${freccina}
      </button>
      ${r.id === rigaApertaProfilo ? `<div class="imp-corpo" id="prc-${r.id}"></div>` : ''}
    </div>`).join('');
  $('profilo-elenco').querySelectorAll('.imp-testa').forEach(b => {
    b.onclick = () => { rigaApertaProfilo = rigaApertaProfilo === b.dataset.id ? null : b.dataset.id; disegnaProfilo(); if (rigaApertaProfilo) setTimeout(() => { const c = document.getElementById('prc-' + rigaApertaProfilo); if (c) c.closest('.imp-r')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); };
  });
  // Sotto: "Il lavoro" e "Personalizza" (senza ripetere le voci già in "Per l'assistente")
  const giaSopra = VOCI_PROFILO.map(v => v.id);
  const gruppi = GRUPPI_IMP.filter(([t]) => GRUPPI_NEL_PROFILO.includes(t))
    .map(([t, righe]) => [t, righe.filter(r => !giaSopra.includes(r.id))]);
  $('profilo-gruppi').innerHTML = htmlGruppiImp(gruppi, rigaApertaProfilo, 'prc-');
  $('profilo-gruppi').querySelectorAll('.imp-testa').forEach(b => {
    b.onclick = () => { rigaApertaProfilo = rigaApertaProfilo === b.dataset.id ? null : b.dataset.id; disegnaProfilo(); if (rigaApertaProfilo) setTimeout(() => { const c = document.getElementById('prc-' + rigaApertaProfilo); if (c) c.closest('.imp-r')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); };
  });
  const r = [...VOCI_PROFILO, ...gruppi.flatMap(g => g[1])].find(x => x.id === rigaApertaProfilo);
  if (r) r.corpo($('prc-' + r.id));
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

// I gruppi a righe che si aprono (stesso disegno in Impostazioni e Profilo)
function htmlGruppiImp(gruppi, aperta, prefisso) {
  const freccina = '<svg class="freccina" width="20" height="20" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const chkSvg = ok => ok
    ? '<svg class="imp-h-chk" width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--foglia)" stroke-width="2.5"/><path d="M8 12l3 3 5-5" fill="none" stroke="var(--foglia)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg class="imp-h-chk imp-h-chk-no" width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--linea)" stroke-width="1.8" stroke-dasharray="4 3"/></svg>';
  return gruppi.map(([titolo, righe]) => {
    const haCheck = righe.some(r => r.done);
    const tuttiOk = haCheck && righe.filter(r => r.done).every(r => r.done());
    return `<div class="imp-gruppo righe">
      <h2 class="${haCheck ? 'imp-h2-chk' : ''}">${titolo}${haCheck ? chkSvg(tuttiOk) : ''}</h2>
      ${righe.map(r => `
      <div class="imp-r${r.id === aperta ? ' aperta' : ''}">
        <button type="button" class="imp-testa" data-id="${r.id}" aria-expanded="${r.id === aperta}"><span><strong>${r.nome}</strong><small>${sicuro(r.valore())}</small></span>${freccina}</button>
        ${r.id === aperta ? `<div class="imp-corpo" id="${prefisso}${r.id}"></div>` : ''}
      </div>`).join('')}
    </div>`;
  }).join('');
}

// ======== IMPOSTAZIONI ========
function disegnaImpostazioni() {
  dbSalva();   // ogni modifica alle Impostazioni passa di qui: salvo subito sul telefono
  // Molte voci, dopo una modifica, ridisegnano "le impostazioni": se sono aperte nel Profilo, ridisegno quello
  if ($('vista-profilo') && !$('vista-profilo').hidden) return disegnaProfilo();
  ridisegnaTenendo([$('i-elenco')], _disegnaImpostazioni);
}
function _disegnaImpostazioni() {
  const solaApp = GRUPPI_IMP.filter(([t]) => !GRUPPI_NEL_PROFILO.includes(t));
  $('i-elenco').innerHTML = htmlGruppiImp(solaApp, rigaAperta, 'ic-');
  $('i-elenco').querySelectorAll('.imp-testa').forEach(b => { b.onclick = () => { rigaAperta = rigaAperta === b.dataset.id ? null : b.dataset.id; disegnaImpostazioni(); if (rigaAperta) setTimeout(() => { const c = document.getElementById('ic-' + rigaAperta); if (c) c.closest('.imp-r')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); }; });
  const r = solaApp.flatMap(g => g[1]).find(x => x.id === rigaAperta);
  if (r) r.corpo($('ic-' + r.id));
}
