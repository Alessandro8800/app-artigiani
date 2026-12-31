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
// (18/12, prova prove/profilo-nuovo approvata) In cima la carta della tua attività (apre una pagina sua), poi quattro
// gruppi di righe "nome · valore ›". Toccando una riga si apre A TENDINA sotto di lei (rigaApertaProfilo = la voce aperta),
// una sola alla volta, e la riga sale in cima allo schermo. Si salva da solo. Una voce con una pagina dentro la sua
// (una persona in Chi lavora con te: sottoPagina) mostra quella pagina, con "‹ Chi lavora con te" per tornare.
// nascosta() = la riga non c'è (es. "Da quanto hai la partita IVA" solo nel forfettario).
const GRUPPI_PROFILO = [
  ['Come lavori', '', ['giorni', 'giornata', 'zona', 'persone', 'cronometro']],
  // (19/12 sera, il titolare) tolto il gruppo Tasse e contributi: il regime sta in La tua attività, INPS e INAIL non ci sono più
  ['Clienti e pagamenti', '', ['solleciti', 'conto-fatto', 'tipi']],
  // (1/1, controllo generale) la frase sulla stella solo a chi le stelle le ha (Pro): in prova le scelte a vista sono 3 e le stelle non ci sono
  ['Lavori e spese', () => 'Le parole che l’app ti propone.' + (pianoGratis() ? ` Ne vedi ${limitiGratis().comuni} subito a vista.` : ' Con la stella ne tieni 5 subito a vista.'), ['comuni', 'tipispesa', 'spesalavori', 'catfissi']],
];
const TITOLI_PAGINA_PROFILO = { 'dati-attivita': 'La tua attività' };
const NOMI_PROFILO = { tipispesa: 'Spese dell’attività' };   // nel Profilo il nome corto (19/12 sera: accanto a Spese dei lavori)
const FRECCIA_RIGA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="pr-frecc" width="18" height="18" aria-hidden="true">' + ICONE['avanti'] + '</svg>';
function vociDelProfilo() {
  return [...VOCI_PROFILO, ...GRUPPI_IMP.filter(([t]) => GRUPPI_NEL_PROFILO.includes(t)).flatMap(g => g[1])]
    .filter((v, i, tutte) => v && tutte.findIndex(x => x && x.id === v.id) === i);
}
function inizialiAttivita(nome) {
  return (nome || '').split(/\s+/).filter(p => /[a-zà-ü0-9]/i.test(p)).slice(0, 2).map(p => p[0].toUpperCase()).join('');
}
let _scrollListaProfilo = 0;
const sottoPaginaDi = id => { const r = vociDelProfilo().find(x => x.id === id); return r && r.sottoPagina ? r.sottoPagina() : null; };
// (18/12) Quando una tendina si chiude (se ne apre un'altra, o esci dal Profilo) la voce può fare ordine (chiudi())
function lasciaRigaProfilo() { const v = vociDelProfilo().find(x => x.id === rigaApertaProfilo); if (v && v.chiudi) v.chiudi(); }
const eUnaPagina = id => id === 'dati-attivita' || !!sottoPaginaDi(id);
// Porta la riga aperta in cima allo schermo (sotto la barra in alto, se c'è)
function rigaInCima(id, radice = '#profilo-gruppi') {
  const r = document.querySelector(`${radice} .pr-riga[data-id="${id}"]`); if (!r) return;
  const y = r.getBoundingClientRect().top + window.scrollY - 28;   // un po' di spazio sopra: si vede la linea luminosa
  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  setTimeout(() => { if (Math.abs(window.scrollY - y) > 40) window.scrollTo(0, Math.max(0, y)); }, 450);   // dove lo scorrimento dolce non va, ci si salta
}
// Apre una voce: la carta dell'attività come pagina, le altre a tendina (da fuori: apriPaginaProfilo('zona'), ('fisco'))
function apriPaginaProfilo(id) {
  sottoPaginaDi(id)?.chiudi();   // si riparte sempre dalla voce, non da una sua pagina interna
  if (rigaApertaProfilo !== id) lasciaRigaProfilo();
  if (id === 'dati-attivita') { _scrollListaProfilo = window.scrollY; rigaApertaProfilo = id; disegnaProfilo(); window.scrollTo(0, 0); return; }
  rigaApertaProfilo = id; disegnaProfilo(); rigaInCima(id);
}
function toccaRigaProfilo(id) {
  if (rigaApertaProfilo === id) { lasciaRigaProfilo(); rigaApertaProfilo = null; disegnaProfilo(); return; }   // ritocco: si chiude
  apriPaginaProfilo(id);
}
function chiudiPaginaProfilo() {
  const sotto = sottoPaginaDi(rigaApertaProfilo);
  if (sotto) { const id = rigaApertaProfilo; sotto.chiudi(); disegnaProfilo(); window.scrollTo(0, _scrollListaProfilo); rigaInCima(id); return; }
  rigaApertaProfilo = null; disegnaProfilo(); window.scrollTo(0, _scrollListaProfilo);
}
function disegnaProfilo() { ridisegnaTenendo([$('profilo-lista'), $('profilo-pagina')], _disegnaProfilo); }
function _disegnaProfilo() {
  const tutte = vociDelProfilo();
  const r = tutte.find(x => x.id === rigaApertaProfilo);
  const pagina = !!r && eUnaPagina(r.id);
  if (pagina && $('profilo-pagina').hidden) _scrollListaProfilo = window.scrollY;   // si entra nella pagina di una persona
  $('profilo-lista').hidden = pagina;
  $('profilo-pagina').hidden = !pagina;
  if (pagina) {
    // (18/12) L'elenco dietro si svuota: la tendina aperta ha lo stesso id (prc-…) e la pagina finiva disegnata lì, nascosta
    $('profilo-gruppi').innerHTML = ''; $('profilo-elenco').innerHTML = '';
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
      ${datiAttivita.logo ? `<span class="pr-iniziali pr-logo" aria-hidden="true"><img src="${sicuro(datiAttivita.logo)}" alt=""></span>` : `<span class="pr-iniziali" aria-hidden="true">${iniz ? sicuro(iniz) : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="24" height="24">' + ICONE['persona'] + '</svg>'}</span>`}
      <span class="pr-att"><b>${n ? sicuro(n) : 'La tua attività'}</b><span class="${n ? '' : 'manca'}">${n ? (sicuro(sotto) || 'Telefono, indirizzo, P.IVA') : 'Da compilare'}</span></span>
      ${FRECCIA_RIGA}
    </button>`;
  // I gruppi di righe (una voce non messa in nessun gruppo finisce nell'ultimo, per non perderla)
  const messe = new Set(['dati-attivita', ...GRUPPI_PROFILO.flatMap(g => g[2])]);
  const avanzate = tutte.filter(v => !messe.has(v.id)).map(v => v.id);
  const gruppi = GRUPPI_PROFILO.map(([t, spiega, ids], i) => [t, typeof spiega === 'function' ? spiega() : spiega, [...ids, ...(i === GRUPPI_PROFILO.length - 1 ? avanzate : [])]
    .map(id => tutte.find(v => v.id === id)).filter(v => v && !(v.nascosta && v.nascosta()))]);
  $('profilo-gruppi').innerHTML = gruppi.filter(g => g[2].length).map(([titolo, spiega, righe]) => `
    <div class="pr-gruppo">
      <h2>${titolo}</h2>${spiega ? `<p class="pr-spiega">${spiega}</p>` : ''}
      ${righe.map(v => { const manca = v.done && !v.done(), aperta = v.id === rigaApertaProfilo; return `
      <div class="pr-voce${aperta ? ' aperta' : ''}"><button type="button" class="pr-riga" data-id="${v.id}" aria-expanded="${aperta}"><span class="pr-nome">${NOMI_PROFILO[v.id] || v.nome}</span><span class="pr-valore${manca ? ' manca' : ''}">${sicuro(v.valore())}</span>${FRECCIA_RIGA}</button>${aperta ? `<div class="pr-tendina imp-corpo" id="prc-${v.id}"></div>` : ''}</div>`; }).join('')}
    </div>`).join('');
  $('vista-profilo').querySelectorAll('#profilo-elenco [data-id]').forEach(b => { b.onclick = () => apriPaginaProfilo(b.dataset.id); });
  $('vista-profilo').querySelectorAll('#profilo-gruppi .pr-riga[data-id]').forEach(b => { b.onclick = () => toccaRigaProfilo(b.dataset.id); });
  const aperta = r && $('prc-' + r.id);
  if (aperta) r.corpo(aperta);
}

function _nascondiTutti() {
  if ($('vista-profilo') && !$('vista-profilo').hidden) lasciaRigaProfilo();   // uscendo dal Profilo
  ['calendario','clienti','conti','preventivi','impostazioni','profilo'].forEach(v => {
    const el = $('vista-' + v); if (el) el.hidden = true;
  });
  document.querySelectorAll('.barra button').forEach(x => x.classList.remove('attiva'));
}

function apriProfilo() {
  chiudiCercaVoci();
  lasciaRigaProfilo();
  rigaApertaProfilo = null;
  _nascondiTutti();
  $('vista-profilo').hidden = false;
  disegnaProfilo();
  window.scrollTo(0, 0);
}

function apriImpostazioni(tornare) {
  chiudiCercaVoci();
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
// (18/12, prova prove/impostazioni-tendine approvata) Come il Profilo: righe "nome · valore ›" che si aprono A TENDINA
// sotto di sé (rigaAperta = la voce aperta), una alla volta, e salgono in cima. Una voce con azione() porta in un'altra
// schermata (freccia in diagonale ↗, niente tendina); una con interr() ha l'interruttore sulla riga (Vibrazione).
// nascosta() = la riga non c'è (es. app già installata). La versione dell'app è una scritta piccola in fondo.
const GRUPPI_IMPOSTAZIONI = [
  ['Come appare', ['tema', 'accento', 'testo', 'calendario-vista']],
  ['Avvisi', ['notifiche', 'meteo', 'vibrazione']],   // (1/1) tolto il nome di una voce che non c'è più ("voce-risposte")
  ['I tuoi dati', ['account', 'abbonamento', 'copia', 'chiave-ai', 'inizio']],
  ['Aiuto', ['manuale', 'tutorial', 'home', 'contatti', 'privacy']],
];
const IMP_FUORI = ['info'];   // la versione sta in fondo, non tra le righe
const IMP_ROSSE = ['cancella'];
const IMP_IN_FONDO = ['cancella'];   // (25/12, il titolare) "Ricomincia da zero" sta in fondo a tutto, da sola, subito sopra "Cerca aggiornamenti"
const FRECCIA_FUORI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="pr-frecc" width="18" height="18" aria-hidden="true">' + ICONE['fuori'] + '</svg>';
let _scrollListaImp = 0;
const tutteVociImp = () => GRUPPI_IMP.filter(([t]) => !GRUPPI_NEL_PROFILO.includes(t)).flatMap(g => g[1]);
function vociImpostazioni() {
  const tutte = tutteVociImp(), messe = new Set([...GRUPPI_IMPOSTAZIONI.flatMap(g => g[1]), ...IMP_FUORI, ...IMP_IN_FONDO]);
  const avanzate = tutte.filter(v => !messe.has(v.id)).map(v => v.id);   // una voce nuova non messa in un gruppo finisce in Aiuto
  return [...GRUPPI_IMPOSTAZIONI, ['', IMP_IN_FONDO]].map(([t, ids], i) => [t, [...ids, ...(i === GRUPPI_IMPOSTAZIONI.length - 1 ? avanzate : [])]
    .map(id => tutte.find(v => v.id === id)).filter(v => v && !(v.nascosta && v.nascosta()))]).filter(g => g[1].length);
}
function apriPaginaImp(id) {
  const r = tutteVociImp().find(x => x.id === id);
  if (!r) return;
  if (r.azione) return r.azione();
  rigaAperta = id; _calVisto = null; disegnaImpostazioni(); rigaInCima(id, '#i-elenco');
}
function toccaRigaImp(id) {
  if (rigaAperta === id) { rigaAperta = null; _calVisto = null; disegnaImpostazioni(); return; }
  apriPaginaImp(id);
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
  const gruppi = vociImpostazioni(), tutte = gruppi.flatMap(g => g[1]);
  const r = tutte.find(x => x.id === rigaAperta && x.corpo);
  if (!r) rigaAperta = null;
  $('imp-lista').hidden = false;
  $('i-pagina').hidden = true; $('i-pagina').innerHTML = '';
  const ver = typeof versioneApp === 'function' ? versioneApp() : '';
  $('i-elenco').innerHTML = gruppi.map(([titolo, righe]) => `
    <div class="pr-gruppo">
      ${titolo ? `<h2>${titolo}</h2>` : ''}
      ${righe.map(v => {
        if (v.interr) return `<div class="pr-riga imp-interr"><span class="pr-due"><span class="pr-nome">${v.nome}</span><small>${v.sotto || ''}</small></span>${pInterr(v.id, v.interr(), v.nome)}</div>`;
        const val = sicuro(v.valore ? v.valore() : ''), manca = v.done && !v.done() ? ' manca' : '', rossa = IMP_ROSSE.includes(v.id) ? ' rossa' : '';
        if (v.azione) return `<div class="pr-voce"><button type="button" class="pr-riga${rossa}" data-id="${v.id}"><span class="pr-nome">${v.nome}</span><span class="pr-valore${manca}">${val}</span>${FRECCIA_FUORI}</button></div>`;
        const aperta = v.id === rigaAperta;
        return `<div class="pr-voce${aperta ? ' aperta' : ''}"><button type="button" class="pr-riga${rossa}" data-id="${v.id}" aria-expanded="${aperta}"><span class="pr-nome">${v.nome}</span><span class="pr-valore${manca}">${val}</span>${FRECCIA_RIGA}</button>${aperta ? `<div class="pr-tendina imp-corpo" id="ic-${v.id}"></div>` : ''}</div>`;
      }).join('')}
    </div>`).join('')
    + `<p class="imp-versione">${ver ? 'Versione ' + sicuro(ver) + ' · ' : ''}<button type="button" class="p-link" id="i-aggiorna-piede">Cerca aggiornamenti</button></p>`;
  $('i-elenco').querySelectorAll('.pr-riga[data-id]').forEach(b => { b.onclick = () => toccaRigaImp(b.dataset.id); });
  $('i-elenco').querySelectorAll('[data-p-interr]').forEach(b => { b.onclick = () => tutte.find(x => x.id === b.dataset.pInterr).cambia(); });
  $('i-aggiorna-piede').onclick = () => aggiornaApp();
  if (r) r.corpo($('ic-' + r.id));
}

// ======== CERCA NEL PROFILO E NELLE IMPOSTAZIONI (24/12) ========
// La lente in alto a destra apre la casella. Cerca in tutte e due le schermate insieme: nel nome della voce, nel suo valore
// e nelle parole che ci stanno dentro (PAROLE_CERCA). Toccando un risultato si apre quella voce, dovunque sia.
const PAROLE_CERCA = {
  'dati-attivita': 'nome attività ditta partita iva telefono indirizzo email logo regime forfettario ordinario iva bollo tasse preventivi iban',
  tema: 'scuro chiaro notte giorno', accento: 'colore arancio foglia mare lavanda grafite verde blu viola',
  testo: 'grande piccolo carattere scritte leggere', 'calendario-vista': 'mensile settimanale mese settimana',
  meteo: 'pioggia tempo previsioni', zona: 'paese città comune navigatore vie meteo',
  giorni: 'riposo sabato domenica festivi', persone: 'collaboratori dipendenti aiutante operaio stipendio costo ora paga',
  tipi: 'privato condominio azienda colori', solleciti: 'solleciti messaggi firma ritardo giorni whatsapp telefonata ultimo avviso pagamento soldi',
  'conto-fatto': 'conto fine lavoro fatto whatsapp messaggio testo totale manda mai sempre chiedo',
  comuni: 'taglio prato siepe potatura parole stella', spesalavori: 'terra concime materiali costi',
  tipispesa: 'carburante benzina attrezzi categorie', catfissi: 'assicurazione affitto rate abbonamenti',
  giornata: 'ore orario inizio fine durata', cronometro: 'arrotonda ore minuti tempo',
  notifiche: 'promemoria avvisi ferie pausa domattina', vibrazione: 'vibra',
  abbonamento: 'piano pro prova gratis prezzo pagare pagamenti disdire disdetta rinnovo scadenza carta',
  'chiave-ai': 'parla microfono voce frasi', account: 'account google esci entra elimina email copia online telefono nuovo', copia: 'salva ripristina file drive telefono nuovo torna',
  inizio: 'esempio prova', cancella: 'elimina tutto azzera', manuale: 'aiuto istruzioni frasi', home: 'installa icona',
  contatti: 'errore scrivici', info: 'aggiorna aggiornamenti',
};
// Tutte le voci che si vedono, con dove stanno
function vociCercabili() {
  const prof = vociDelProfilo().filter(v => !(v.nascosta && v.nascosta())).map(v => ({ v, dove: 'Profilo', nome: v.id === 'dati-attivita' ? 'La tua attività' : NOMI_PROFILO[v.id] || v.nome }));
  const imp = vociImpostazioni().flatMap(g => g[1]).map(v => ({ v, dove: 'Impostazioni', nome: v.nome }));
  // (1/1, controllo generale) "Cerca aggiornamenti" sta in fondo alle Impostazioni, fuori dalle righe: la lente non lo trovava
  const info = tutteVociImp().find(v => v.id === 'info');
  return [...prof, ...imp.filter(i => !prof.some(p => p.v.id === i.v.id)), ...(info ? [{ v: info, dove: 'Impostazioni', nome: 'Cerca aggiornamenti' }] : [])];
}
function cercaNelleVoci(testo) {
  const parole = normalizza(testo || '').split(/\s+/).filter(Boolean);
  if (!parole.length) return [];
  const valore = v => { try { return v.valore ? String(v.valore() || '') : ''; } catch (e) { return ''; } };
  return vociCercabili().map(x => {
    const nome = normalizza(x.nome), resto = normalizza([x.v.nome, x.v.sotto || '', valore(x.v), PAROLE_CERCA[x.v.id] || '', x.dove].join(' '));
    if (!parole.every(p => nome.includes(p) || resto.includes(p))) return null;
    return { ...x, peso: parole.every(p => nome.includes(p)) ? 0 : 1 };   // prima quelle col nome giusto
  }).filter(Boolean).sort((a, b) => a.peso - b.peso);
}
const _vp = x => ({ lente: $(x + '-lente'), cerca: $(x + '-cerca'), testo: $(x + '-cerca-testo'), ris: $(x + '-cerca-ris'),
  liste: (x === 'profilo' ? ['profilo-elenco', 'profilo-gruppi'] : ['i-elenco']).map(id => $(id)) });
function toccaLenteVoci(x) {
  const e = _vp(x); if (!e.cerca) return;
  if (!e.cerca.hidden) return chiudiCercaVoci();
  e.cerca.hidden = false; e.lente.classList.add('on'); e.lente.setAttribute('aria-expanded', 'true');
  e.testo.value = ''; e.testo.focus();
}
function chiudiCercaVoci() {
  for (const x of ['profilo', 'imp']) {
    const e = _vp(x); if (!e.cerca) continue;
    e.cerca.hidden = true; e.testo.value = ''; e.ris.hidden = true; e.ris.innerHTML = '';
    e.lente.classList.remove('on'); e.lente.setAttribute('aria-expanded', 'false');
    e.liste.forEach(l => { if (l) l.hidden = false; });
  }
}
function disegnaCercaVoci(x) {
  const e = _vp(x), q = e.testo.value.trim(), trovate = cercaNelleVoci(q);
  e.liste.forEach(l => { if (l) l.hidden = !!q; });
  e.ris.hidden = !q;
  e.ris.innerHTML = !q ? '' : !trovate.length ? `<p class="vp-ris-vuoto">Niente con «${sicuro(q)}». Prova con un’altra parola.</p>`
    : `<div class="pr-gruppo">${trovate.map(t => `<div class="pr-voce"><button type="button" class="pr-riga" data-vp="${t.v.id}"><span class="pr-nome">${t.nome}</span><span class="pr-valore">${t.dove}</span>${FRECCIA_RIGA}</button></div>`).join('')}</div>`;
  e.ris.querySelectorAll('[data-vp]').forEach(b => { b.onclick = () => apriVoceTrovata(b.dataset.vp); });
}
// Apre la voce dov'è. Le voci che fanno subito qualcosa (un tasto, un interruttore) non partono da sole: ti ci porto e basta.
function apriVoceTrovata(id) {
  const t = vociCercabili().find(x => x.v.id === id); if (!t) return;
  if (t.dove === 'Profilo') { apriProfilo(); apriPaginaProfilo(id); return; }
  apriImpostazioni();
  if (id === 'info') { const piede = $('i-aggiorna-piede'); if (piede) piede.scrollIntoView({ block: 'center' }); return; }   // (1/1) in fondo alla pagina: ti ci porto
  if (t.v.corpo && !t.v.azione && !t.v.interr) return apriPaginaImp(id);
  const r = document.querySelector(`#i-elenco [data-id="${id}"], #i-elenco [data-p-interr="${id}"]`);
  if (r) r.scrollIntoView({ block: 'center' });
}
