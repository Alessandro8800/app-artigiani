// Parte 05 di 11: salvataggio e note rapide
// Qui dentro: salvataggio e caricamento dei dati (il database sta in dati/00-archivio.js) e note rapide.

// ===== SALVATAGGIO E CARICAMENTO (il database è in dati/00-archivio.js) =====
let inizioChiuso = false; // l'utente ha chiuso con la X il banner "Inizia da qui" (resta in Impostazioni → Per iniziare)
// Cronometro del lavoro in corso (uno alla volta): { lavoroId, nome, cosa, inizio, pause:[{da,a}], ultimoAccesso, chiedi }
let cronometro = null;

async function dbCarica() {
  if (!ARCHIVIO.aperto()) return;
  try {
    const r = await ARCHIVIO.leggi(['lavori','pagamenti','extra','noteRapide','_nrId','prevDati','inizioChiuso','inbox','storico','spese','daSistemare','zona','cronometro','lavoriStelle','speseStelle','speseRicorrenti','datiAttivita','preventivi','prevContatore','sollecito', 'impostazioniLavoro']);
    if (r[12] && r[12].valore) cronometro = JSON.parse(r[12].valore);
    if (r[6]) inizioChiuso = !!r[6].valore;
    if (r[11] && r[11].valore) { const z = JSON.parse(r[11].valore); zonaMeteo = { nome: z.nome, lat: +z.lat, lon: +z.lon, dettaglio: z.dettaglio || '' }; zonaScelta = true; }
    if (r[13] && r[13].valore) LAVORI_STELLE.splice(0, Infinity, ...JSON.parse(r[13].valore));
    if (r[14] && r[14].valore) SPESE_STELLE.splice(0, Infinity, ...JSON.parse(r[14].valore));
    if (r[15] && r[15].valore) speseRicorrenti.splice(0, Infinity, ...JSON.parse(r[15].valore));
    if (r[16] && r[16].valore) Object.assign(datiAttivita, JSON.parse(r[16].valore));
    if (!Array.isArray(datiAttivita.iva)) datiAttivita.iva = [+(datiAttivita.iva) || 0]; // migrazione da stringa a array
    if (typeof datiAttivita.tasse === 'number') tasse = datiAttivita.tasse;   // (24/11) le tasse ora si salvano con i dati dell'attività
    if (r[19] && r[19].valore) {
      const s = JSON.parse(r[19].valore);
      if (s.firma !== undefined) firma = s.firma;
      if (Array.isArray(s.messaggi)) messaggi.splice(0, 2, ...s.messaggi.slice(0, 2).map((m, i) => ({ nome: MESSAGGI_DEFAULT[i].nome, testo: m.testo || MESSAGGI_DEFAULT[i].testo })));
      else if (s.modelloSollecito) messaggi[0].testo = s.modelloSollecito;  // migrazione dai vecchi dati
      if (typeof s.messaggioAttivoIdx === 'number') messaggioAttivoIdx = s.messaggioAttivoIdx === 1 ? 1 : 0;
    }
    if (!firma && datiAttivita.nome) firma = datiAttivita.nome;   // pre-compila firma dal nome se non è mai stata impostata
    if (r[17] && r[17].valore) preventivi.splice(0, Infinity, ...JSON.parse(r[17].valore));
    if (r[18] && r[18].valore) _prevContatore = r[18].valore;
    // Inbox da confermare, storico, spese e note da sistemare: restano anche chiudendo l'app
    if (r[7]) { const ib = JSON.parse(r[7].valore); for (const k of Object.keys(INBOX_ESEMPI)) INBOX_ESEMPI[k].voci.splice(0, Infinity, ...(ib[k] || [])); }
    if (r[8]) { const st = JSON.parse(r[8].valore); for (const k of Object.keys(STORICO_ESEMPI)) STORICO_ESEMPI[k].splice(0, Infinity, ...(st[k] || [])); }
    if (r[9]) spese.splice(0, Infinity, ...JSON.parse(r[9].valore));
    if (r[10]) daSistemare.splice(0, Infinity, ...JSON.parse(r[10].valore));
    // Durate, ore della giornata, costi rapidi e costo all'ora (impostati in Impostazioni)
    if (r[20] && r[20].valore) {
      const s = JSON.parse(r[20].valore);
      if (Array.isArray(s.DURATE)) DURATE.splice(0, Infinity, ...s.DURATE);
      if (typeof s.durataSolita === 'number') durataSolita = s.durataSolita;
      if (typeof s.oreGiornata === 'number') oreGiornata = s.oreGiornata;
      if (Array.isArray(s.COSTI_RAPIDI)) { const nomi = s.COSTI_RAPIDI.filter(t => typeof t === 'string' && t.trim() && isNaN(+t)); if (nomi.length) COSTI_RAPIDI.splice(0, Infinity, ...nomi); }   // (9/12) importi vecchi (50, 100…) non sono nomi di costi: restano quelli di base
      if (typeof s.costoOrario === 'number') costoOrario = s.costoOrario;
      if (Array.isArray(s.TIPI) && s.TIPI.length) TIPI.splice(0, Infinity, ...s.TIPI);
      if (Array.isArray(s.TIPI_SPESA) && s.TIPI_SPESA.length) TIPI_SPESA.splice(0, Infinity, ...s.TIPI_SPESA);
      if (Array.isArray(s.LAVORI_COMUNI)) LAVORI_COMUNI.splice(0, Infinity, ...s.LAVORI_COMUNI);
      if (Array.isArray(s.giorniLavoro) && s.giorniLavoro.length === 7) s.giorniLavoro.forEach((v, i) => (giorniLavoro[i] = !!v));
      if (s.soglie) Object.assign(soglie, s.soglie);
      if (Array.isArray(s.coloriMiei)) coloriMiei.splice(0, Infinity, ...s.coloriMiei);
      // (4/12) Notifiche e ultima copia dei dati (prima la copia si dimenticava a ogni riapertura)
      if (typeof s.ultimaCopia === 'string') ultimaCopia = s.ultimaCopia;
      // (5/12) guida, vista del calendario e meteo (prima si dimenticavano a ogni riapertura)
      if (s.guida) Object.assign(GUIDA, s.guida);
      if (s.avvisiNascosti && typeof s.avvisiNascosti === 'object') Object.assign(AVVISI_NASCOSTI, s.avvisiNascosti);
      if (TEMPLATE_CAL[s.vistaCalendario] && s.vistaCalendario !== 'anno') templateCalendario = s.vistaCalendario;
      if (typeof s.meteoAcceso === 'boolean') meteoAcceso = s.meteoAcceso;
      if (s.notifiche) { if (typeof caricaNotifiche === 'function') caricaNotifiche(s.notifiche); else window._notificheSalvate = s.notifiche; }
    }
    if (!r[0]) return; // prima volta: array già vuoti, niente da caricare
    if (r[0]) lavori.splice(0, Infinity, ...JSON.parse(r[0].valore));
    if (r[1]) pagamenti.splice(0, Infinity, ...JSON.parse(r[1].valore));
    if (r[2]) { Object.keys(extra).forEach(k => delete extra[k]); Object.assign(extra, JSON.parse(r[2].valore)); }
    if (r[3]) noteRapide.splice(0, Infinity, ...JSON.parse(r[3].valore));
    if (r[4]) _nrId = r[4].valore;
    // (9/12) Le vecchie "note da sistemare" (r[10], lette sopra) non si vedevano più da nessuna parte: passano nelle Note
    for (const n of daSistemare.splice(0)) noteRapide.push({ id: ++_nrId, titolo: generaTitoloAuto(n.testo), testo: n.testo, fatta: false });
    if (r[5] && r[5].valore != null) prevDati = r[5].valore;
  } catch (e) { console.warn('DB carica:', e); }
}

// "Ricomincia da zero": cancella il database del telefono, la memoria dell'app (cache e service worker)
// e i dati del browser, poi ricarica. Resta solo la chiave dell'assistente vocale.
async function ricominciaDaZero() {
  try { await ARCHIVIO.cancellaTutto(); } catch (e) { console.warn('DB cancella:', e); } // da qui niente più salvataggi
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
  try {
    const chiave = localStorage.getItem('anthropic_key');
    localStorage.clear(); sessionStorage.clear();
    if (chiave) localStorage.setItem('anthropic_key', chiave);
  } catch (e) {}
  location.reload();
}

// SALVATAGGIO DIVISO PER ARGOMENTO. Ogni funzione salva solo il suo gruppo di dati.
// dbSalva() le chiama tutte, come faceva prima. Le chiavi nel database non cambiano.

// Lavori: lavori, dati dei clienti (extra), lavori stellati, cose da sistemare, cronometro
function dbSalvaLavori() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'lavori',       valore: JSON.stringify(lavori) },
    { chiave: 'extra',        valore: JSON.stringify(extra) },
    { chiave: 'lavoriStelle', valore: JSON.stringify(LAVORI_STELLE) },
    { chiave: 'daSistemare',  valore: JSON.stringify(daSistemare) },
    { chiave: 'cronometro',   valore: cronometro ? JSON.stringify(cronometro) : '' },
  ]);
}

// Soldi: pagamenti, spese, spese stellate, spese ricorrenti
function dbSalvaSoldi() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'pagamenti',       valore: JSON.stringify(pagamenti) },
    { chiave: 'spese',           valore: JSON.stringify(spese) },
    { chiave: 'speseStelle',     valore: JSON.stringify(SPESE_STELLE) },
    { chiave: 'speseRicorrenti', valore: JSON.stringify(speseRicorrenti) },
  ]);
}

// Note rapide
function dbSalvaNote() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'noteRapide', valore: JSON.stringify(noteRapide) },
    { chiave: '_nrId',      valore: _nrId },
  ]);
}

// Inbox da confermare e storico
function dbSalvaInbox() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'inbox',  valore: JSON.stringify(Object.fromEntries(Object.entries(INBOX_ESEMPI).map(([k, c]) => [k, c.voci]))) },
    { chiave: 'storico', valore: JSON.stringify(STORICO_ESEMPI) },
  ]);
}

// Preventivi e dati del preventivo
function dbSalvaPreventivi() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'preventivi',    valore: JSON.stringify(preventivi) },
    { chiave: 'prevContatore', valore: _prevContatore },
    { chiave: 'prevDati',      valore: prevDati },
  ]);
}

// Impostazioni: dati dell'attività, zona meteo, messaggi di sollecito, durate e costi, banner iniziale
function dbSalvaImpostazioni() {
  if (!ARCHIVIO.pronto()) return;
  ARCHIVIO.scrivi([
    { chiave: 'inizioChiuso',      valore: inizioChiuso },
    { chiave: 'zona',              valore: zonaScelta ? JSON.stringify(zonaMeteo) : '' },
    { chiave: 'datiAttivita',      valore: JSON.stringify(datiAttivita) },
    { chiave: 'sollecito',         valore: JSON.stringify({ firma, messaggi, messaggioAttivoIdx }) },
    // (4/12) anche tipi di cliente, tipi di spesa, lavori più comuni, giorni di lavoro, ritardi e colori: prima si perdevano a ogni apertura
    { chiave: 'impostazioniLavoro', valore: JSON.stringify({ DURATE, durataSolita, oreGiornata, COSTI_RAPIDI, costoOrario, TIPI, TIPI_SPESA, LAVORI_COMUNI, giorniLavoro, soglie, coloriMiei, notifiche: NOTIFICHE, ultimaCopia, guida: GUIDA, avvisiNascosti: AVVISI_NASCOSTI, vistaCalendario: templateCalendario === 'anno' ? 'mensile' : templateCalendario, meteoAcceso }) },
  ]);
}

// Salva tutto: chiamata da tutto il resto dell'app
function dbSalva() {
  dbSalvaLavori();
  dbSalvaSoldi();
  dbSalvaNote();
  dbSalvaInbox();
  dbSalvaPreventivi();
  dbSalvaImpostazioni();
}

function aggiornaBadgeNote() {
  const n = noteRapide.filter(x => !x.fatta).length;
  const b = $('nr-badge');
  if (b) { b.textContent = n; b.hidden = n === 0; }
  $('nr-btn')?.classList.toggle('ci-sono', n > 0);
  dbSalva();
}

function generaTitoloAuto(testo) {
  if (!testo) return '';
  const mappe = [
    [/(acquist|compr)/i,'Acquisto'],[/(preventiv)/i,'Preventivo'],[/(chiama|telefonar)/i,'Chiamata'],
    [/(verific|control)/i,'Verifica'],[/(ripar|sistem)/i,'Riparazione'],[/(pagamento|pagar)/i,'Pagamento'],
    [/(appuntament)/i,'Appuntamento'],[/(ordine|ordin)/i,'Ordine'],[/(sopralluog)/i,'Sopralluogo'],
    [/(incontro|riunion)/i,'Incontro'],[/(consegn)/i,'Consegna'],[/(scont|offert)/i,'Offerta'],
    [/(ricordami|ricorda)/i,'Promemoria'],[/(prenota)/i,'Prenotazione']
  ];
  for (const [re,t] of mappe) if (re.test(testo)) return t;
  const stop = new Set(['devo','devi','ho','hai','che','il','la','lo','le','gli','i','e','o','a','di','da','in','con','su','per','tra','fra','non','si','ci','un','una','uno','dei','delle','degli','del','della','dello']);
  const parole = testo.toLowerCase().split(/\s+/).filter(p => p.length > 2 && !stop.has(p));
  if (parole.length) return parole[0].charAt(0).toUpperCase() + parole[0].slice(1);
  return testo.split(/\s+/).slice(0,2).join(' ');
}

// ======== NOTE RAPIDE ========
function disegnaNoteRapide() {
  if (!noteRapide.length) {
    $('nr-lista').innerHTML = '<div class="vuoto">Nessuna nota. Scrivi qui le cose da ricordare: materiale da comprare, telefonate da fare.</div>';
    return;
  }
  $('nr-lista').innerHTML = noteRapide.map(n =>
    `<div class="nr-nota${n.fatta ? ' fatta' : ''}" id="nr-${n.id}">
      <button class="nr-nota-tick" onclick="toggleNota(${n.id})" aria-label="${n.fatta ? 'Riattiva' : 'Segna fatta'}">${n.fatta ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>' : ''}</button>
      <div class="nr-nota-corpo">
        ${n.titolo ? `<div class="nr-nota-titolo">${sicuro(n.titolo)}</div>` : ''}
        <div class="nr-nota-testo">${sicuro(n.testo)}</div>
      </div>
      <button class="nr-nota-del" onclick="eliminaNota(${n.id})" aria-label="Elimina nota">×</button>
    </div>`
  ).join('');
}

function apriNoteRapide() {
  disegnaNoteRapide();
  $('note-rapide').hidden = false;
  document.body.classList.add('bloccato');
}
function chiudiNoteRapide() {
  $('note-rapide').hidden = true;
  document.body.classList.remove('bloccato');
  aggiornaBadgeNote();
}

function toggleNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote();
  avvisa(copia.fatta ? 'Nota riattivata' : 'Nota fatta', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); } });
}
function eliminaNota(id) {
  const idx = noteRapide.findIndex(x => x.id === id);
  if (idx === -1) return;
  const copia = { ...noteRapide[idx] };
  noteRapide.splice(idx, 1);
  disegnaNoteRapide(); aggiornaBadgeNote();
  avvisa('Nota eliminata', { etichetta: 'Annulla', fai: () => { noteRapide.splice(idx, 0, copia); disegnaNoteRapide(); aggiornaBadgeNote(); } });
}
// Badge iniziale al caricamento
document.addEventListener('DOMContentLoaded', aggiornaBadgeNote);
$('ai-inbox-chiudi').onclick = chiudiInbox;
$('ai-inbox').addEventListener('click', e => { if (e.target === $('ai-inbox')) chiudiInbox(); });
$('ai-inbox-edit').onclick = () => {
  const lista = $('ai-inbox-lista');
  lista.classList.toggle('edit-mode');
  $('ai-inbox-edit').classList.toggle('attivo', lista.classList.contains('edit-mode'));
};
// Mic dentro l'inbox: stesso percorso AI degli altri (prima saltava l'AI)

aggiornaBadge();

// Auto-resize textarea ovunque nell'app
document.addEventListener('input', e => {
  if (e.target.tagName === 'TEXTAREA') {
    e.target.style.height = 'auto';
    e.target.style.height = e.target.scrollHeight + 'px';
  }
});

// Una sola campanella: apre l'inbox con tutte le voci da confermare (dentro ci sono le schede per categoria)
$('ai-tutto').onclick = () => apriInbox('tutto');

// ---- AI vocale: chiave API e classificazione con Claude Haiku ----
let ANTHROPIC_KEY = '';
try { ANTHROPIC_KEY = localStorage.getItem('anthropic_key') || ''; } catch(e){}

// (10/12) Il piccolo server dell'assistente (cartella server/): ogni persona ha un CODICE (es. PANDA42) invece della chiave.
// La chiave Anthropic sta solo sul server; il server conta l'uso (mai frasi o nomi) per la paginetta del titolare.
// Finché SERVER_ASSISTENTE è vuoto (server non ancora pubblicato) si usa solo la chiave, come prima.
// Per le prove sul computer: localStorage 'server-assistente' = 'http://127.0.0.7:8787'.
const SERVER_ASSISTENTE_PUBBLICATO = '';   // da mettere dopo la pubblicazione su Cloudflare (es. https://dettalo-assistente.xxx.workers.dev)
const serverAssistente = () => { try { return localStorage.getItem('server-assistente') || SERVER_ASSISTENTE_PUBBLICATO; } catch (e) { return SERVER_ASSISTENTE_PUBBLICATO; } };
let ASSISTENTE_CODICE = '';
try { ASSISTENTE_CODICE = localStorage.getItem('assistente-codice') || ''; } catch(e){}
// Un numero a caso che dice "questo telefono" (un codice funziona su un telefono alla volta)
function dispositivoAssistente() {
  try {
    let d = localStorage.getItem('dispositivo');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem('dispositivo', d); }
    return d;
  } catch (e) { return 'senza-memoria'; }
}
const conCodice = () => !!(ASSISTENTE_CODICE && serverAssistente());
// L'assistente può lavorare: c'è il codice (con il server) o la chiave
const assistenteAttivo = () => conCodice() || !!ANTHROPIC_KEY;
function togliCodice() { ASSISTENTE_CODICE = ''; try { localStorage.removeItem('assistente-codice'); } catch (e) { /* niente */ } }
// Codice scritto come capita ("panda 42") → PANDA42
const pulisciCodiceAssistente = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
// Annulla e "Da confermare" li sa solo il telefono: li manda al server (solo numeri), senza aspettare
function contaAssistente(campi) {
  if (!conCodice()) return;
  try {
    fetch(serverAssistente() + '/conta', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codice: ASSISTENTE_CODICE, dispositivo: dispositivoAssistente(), ...campi }) }).catch(() => {});
  } catch (e) { /* niente */ }
}

// Popup della chiave: si apre prima di ascoltare se la chiave manca, o dopo un errore "chiave non valida".
// Dopo "Salva e parla" il microfono riparte subito dalla stessa sorgente.
let _chiaveSorgente = null;
function apriChiaveAI(sorgente, motivo) {
  _chiaveSorgente = sorgente || 'globale';
  // (10/12) Con il server: si scrive il codice (la chiave si può ancora incollare nella stessa casella)
  const codice = !!serverAssistente();
  $('chiave-titolo').textContent = codice ? 'Attiva l\'assistente' : 'Chiave dell\'assistente vocale';
  $('chiave-spiega').innerHTML = codice ? 'Metti qui il <b>codice</b> per attivare l\'assistente (te lo dà chi ti ha dato l\'app).'
    : 'Incolla la chiave Anthropic (inizia con <b>sk-ant-</b>). Resta salvata solo su questo telefono.';
  $('chiave-input').placeholder = codice ? 'es. PANDA42' : 'sk-ant-…';
  $('chiave-input').autocapitalize = codice ? 'characters' : 'off';
  $('chiave-salva').textContent = _chiaveSorgente === 'impostazioni' ? 'Salva' : 'Salva e parla';
  $('chiave-motivo').textContent = motivo || '';
  $('chiave-motivo').hidden = !motivo;
  $('chiave-errore').hidden = true;
  $('chiave-input').value = '';
  $('chiave-pop').hidden = false;
  setTimeout(() => $('chiave-input').focus(), 50);
}
function chiudiChiaveAI() { $('chiave-pop').hidden = true; _chiaveSorgente = null; }
$('chiave-chiudi').onclick = chiudiChiaveAI;
$('chiave-pop').addEventListener('click', e => { if (e.target === $('chiave-pop')) chiudiChiaveAI(); });
$('chiave-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('chiave-salva').click(); });
// (7/12) Incolla: la chiave arriva su WhatsApp e si incolla con un tocco (il telefono può chiedere il permesso)
$('chiave-incolla').onclick = async () => {
  try { const t = await navigator.clipboard.readText(); if (t) { $('chiave-input').value = t.trim(); $('chiave-errore').hidden = true; return; } } catch (e) { /* permesso negato */ }
  $('chiave-input').focus(); avvisa('Tieni premuto nella casella e scegli Incolla');
};
$('chiave-salva').onclick = async () => {
  const k = $('chiave-input').value.replace(/\s+/g, ''); // toglie spazi e a capo incollati per sbaglio
  if (serverAssistente() && !k.startsWith('sk-ant-')) return salvaCodiceAssistente(k);
  if (!k.startsWith('sk-ant-') || k.length < 30) {
    $('chiave-errore').textContent = 'Non sembra una chiave giusta: deve iniziare con sk-ant-';
    $('chiave-errore').hidden = false;
    return;
  }
  ANTHROPIC_KEY = k;
  try { localStorage.setItem('anthropic_key', k); } catch(e){}
  const sorgente = _chiaveSorgente;
  chiudiChiaveAI();
  if (sorgente === 'impostazioni') { avvisa('Chiave salvata'); disegnaImpostazioni(); return; }
  avviaMicrofono(sorgente); // si parla subito (il tocco su "Salva" permette di accendere il microfono)
};
// (10/12) Il codice si controlla subito col server: se è giusto resta su questo telefono
async function salvaCodiceAssistente(scritto) {
  const errore = t => { $('chiave-errore').textContent = t; $('chiave-errore').hidden = false; };
  const codice = pulisciCodiceAssistente(scritto);
  if (codice.length < 4) return errore('Scrivi il codice che ti hanno dato (es. PANDA42)');
  const tasto = $('chiave-salva'), testo = tasto.textContent;
  tasto.disabled = true; tasto.textContent = 'Controllo…';
  let r, dati = {};
  try {
    r = await fetch(serverAssistente() + '/attiva', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codice, dispositivo: dispositivoAssistente() }) });
    dati = await r.json().catch(() => ({}));
  } catch (e) { r = null; }
  finally { tasto.disabled = false; tasto.textContent = testo; }
  if (!r) return errore('Niente internet: riprova tra poco');
  if (!r.ok) return errore(dati.motivo === 'spento' ? 'Questo codice è stato spento: chiedi a chi ti ha dato l\'app'
    : dati.motivo === 'troppi_tentativi' ? 'Troppi codici sbagliati: riprova tra un\'ora' : 'Codice sbagliato: controlla le lettere e i numeri');
  ASSISTENTE_CODICE = codice;
  try { localStorage.setItem('assistente-codice', codice); } catch (e) { /* niente */ }
  const sorgente = _chiaveSorgente;
  chiudiChiaveAI();
  if (sorgente === 'impostazioni') { avvisa('Assistente attivo'); disegnaImpostazioni(); return; }
  avvisa('Assistente attivo');
  avviaMicrofono(sorgente);
}

// Spiega in parole semplici perché l'AI non ha risposto
// (10/12) I no del server dell'assistente, detti chiari
const MOTIVI_SERVER = { codice_sbagliato: 'il codice non è valido', altro_telefono: 'il codice è stato attivato su un altro telefono',
  spento: 'l’assistente è stato spento da chi ti ha dato l’app', limite_giorno: 'per oggi basta assistente: domani si riparte',
  limite_preventivi: 'i preventivi di questo mese sono finiti', tetto: 'l’assistente di questo mese è finito', troppi_tentativi: 'troppi codici sbagliati, riprova tra un’ora' };
function motivoErroreAI(e) {
  if (e && e.motivo && MOTIVI_SERVER[e.motivo]) return MOTIVI_SERVER[e.motivo];
  if (e && e.name === 'AbortError') return 'ci ha messo troppo';
  const s = e && e.stato;
  if (s === 401 || s === 403) return 'la chiave non è valida';
  if (s === 400 && /credit|balance/i.test(e.dettaglio || '')) return 'credito Anthropic finito';
  if (s === 429) return 'troppe richieste, riprova tra poco';
  if (s >= 500) return 'il servizio AI ha un problema';
  if (s) return 'errore ' + s;
  return 'niente internet';
}

// ======== UNA SOLA STRADA PER L'ASSISTENTE (7/12) ========
// Tutte le chiamate (Parla, preventivi, voci del preventivo a voce) passano da qui: così si conta quante
// volte l'assistente lavora nel mese, e se qualcosa non va (credito finito, chiave sbagliata) lo si dice chiaro.
const MODELLO_AI = 'claude-haiku-5-5';
const MODELLO_PREVENTIVI = 'claude-sonnet-5-5';   // (7/12) solo per fare i preventivi: più bravo con i prezzi
// Prezzi in dollari per milione di token (entrata, uscita), per sapere quanto costa l'assistente nel mese
const PREZZI_AI = { 'claude-haiku-5-5': [0.10, 0.50], 'claude-sonnet-5-5': [2, 10] };
const USO_AI_CHIAVE = 'uso-ai';
const errCredito = e => e && e.stato === 400 && /credit|balance|usage limit|spend/i.test(e.dettaglio || '');
function usoAI() {
  const mese = tra(0).slice(0, 7);
  try { const u = JSON.parse(localStorage.getItem(USO_AI_CHIAVE) || 'null'); if (u && u.mese === mese) return u; } catch (e) { /* niente */ }
  return { mese, richieste: 0, entrata: 0, uscita: 0 };
}
function contaUsoAI(usage, modello = MODELLO_AI) {
  const u = usoAI();
  const ent = ((usage && +usage.input_tokens) || 0) + ((usage && +usage.cache_creation_input_tokens) || 0) + ((usage && +usage.cache_read_input_tokens) || 0);
  const usc = (usage && +usage.output_tokens) || 0;
  u.richieste++; u.entrata += ent; u.uscita += usc;
  // (7/12) quanto è costato nel mese, in dollari (per i limiti di spesa e per sapere se l'app ci sta dentro)
  const [pe, pu] = PREZZI_AI[modello] || PREZZI_AI[MODELLO_AI];
  u.dollari = Math.round(((u.dollari || 0) + (ent * pe + usc * pu) / 1e6) * 1e5) / 1e5;
  try { localStorage.setItem(USO_AI_CHIAVE, JSON.stringify(u)); } catch (e) { /* niente */ }
}
let _creditoAvvisato = false;
let _limiteAvvisato = '';
function problemaAI(err) {
  if (err.motivo) {   // (10/12) un no del server: il codice si toglie solo se non vale più su questo telefono
    if (err.motivo === 'codice_sbagliato' || err.motivo === 'altro_telefono') togliCodice();
    if (typeof registraErrore === 'function') registraErrore({ messaggio: `Assistente: ${motivoErroreAI(err)}`, tipo: 'ai' });
    if (_limiteAvvisato !== err.motivo && /^(limite_giorno|limite_preventivi|tetto|spento|altro_telefono)$/.test(err.motivo)) {
      _limiteAvvisato = err.motivo;
      const t = motivoErroreAI(err);
      setTimeout(() => avvisa(t.charAt(0).toUpperCase() + t.slice(1) + '. I tasti funzionano come sempre.'), 400);
    }
    return;
  }
  if (err.stato === 401 || err.stato === 403) { ANTHROPIC_KEY = ''; try { localStorage.removeItem('anthropic_key'); } catch (_) { /* niente */ } }
  if (typeof registraErrore === 'function') registraErrore({ messaggio: `Assistente: ${motivoErroreAI(err)}${err.dettaglio ? ' (' + String(err.dettaglio).slice(0, 80) + ')' : ''}`, tipo: 'ai' });
  // Credito finito o limite di spesa raggiunto: lo deve sapere chi ha dato l'app, una volta per apertura
  if (errCredito(err) && !_creditoAvvisato) {
    _creditoAvvisato = true;
    setTimeout(() => avvisa('L’assistente ha finito il credito del mese: avvisa chi ti ha dato l’app', { etichetta: 'Segnala', fai: () => apriSegnala() }), 400);
  }
}
// Manda una richiesta all'assistente e restituisce il testo della risposta (senza i blocchi di "ragionamento")
async function chiamaClaude({ system, testo, max_tokens = 1200, attesa = 30000, modello, effort, tipo }) {
  const json = await chiamaClaudeMessaggi({ system, messages: [{ role: 'user', content: testo }], max_tokens, attesa, tipo, ...(modello ? { modello } : {}), ...(effort ? { effort } : {}) });
  return (Array.isArray(json.content) ? json.content : []).filter(b => b && b.type === 'text').map(b => b.text || '').join('').trim();
}
// (7/12) La chiamata completa: più messaggi e, se servono, gli attrezzi (tools). Restituisce la risposta intera
// (content, stop_reason, usage). La usano chiamaClaude (testo semplice) e l'assistente con gli attrezzi (23).
// cache: l'elenco degli attrezzi e le istruzioni restano in memoria da una frase all'altra (costano molto meno).
// tipo (per i conteggi del server): 'frase' = una frase nuova detta a Parla, 'giro' = la stessa frase che continua, 'altro'
async function chiamaClaudeMessaggi({ system, messages, tools, max_tokens = 1200, attesa = 30000, modello = MODELLO_AI, thinking, effort, tipo = 'altro' }) {
  const codice = conCodice();
  if (!codice && !ANTHROPIC_KEY) { const e = new Error('senza chiave'); e.stato = 401; throw e; }
  const ctrl = new AbortController(), scadenza = setTimeout(() => ctrl.abort(), attesa);
  const corpo = { model: modello, max_tokens, system, messages };
  if (thinking) corpo.thinking = thinking;   // { type: 'disabled' } = risponde senza ragionare prima (più veloce)
  if (effort) corpo.output_config = { effort };   // 'low' = ragiona poco
  if (tools && tools.length) { corpo.tools = tools; corpo.cache_control = { type: 'ephemeral' }; }
  let resp;
  try {
    // (10/12) Con il codice la richiesta va al piccolo server, che ha la chiave; altrimenti dritta ad Anthropic con la chiave
    resp = codice
      ? await fetch(serverAssistente() + '/v1/messages', {
        signal: ctrl.signal, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Codice': ASSISTENTE_CODICE, 'X-Dispositivo': dispositivoAssistente(), 'X-Tipo': tipo },
        body: JSON.stringify(corpo) })
      : await fetch('https://api.anthropic.com/v1/messages', {
        signal: ctrl.signal, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(corpo)
      });
  } finally { clearTimeout(scadenza); }
  if (!resp.ok) {
    const err = new Error('API ' + resp.status); err.stato = resp.status;
    try { const j = await resp.json(); err.dettaglio = j?.error?.message || ''; if (codice && j?.motivo) err.motivo = j.motivo; } catch (_) { /* niente */ }
    problemaAI(err);
    throw err;
  }
  const json = await resp.json();
  contaUsoAI(json.usage, modello);
  return json;
}

// STEP 6 — Contesto per l'AI: nomi dei clienti e prossimi lavori, così capisce
// "Rossi" → "Mario Rossi" e "sposta quello di giovedì". Corto apposta (al massimo 60 nomi e 10 lavori).

// ======== "Salvato": le modifiche si salvano da sole ========
// Regola: le cose nuove hanno il tasto Salva; modificare una cosa che c'è già si salva da solo.
// Quando una modifica si salva compare per un attimo "Salvato" nella testa del foglio (o della zona).
function segnaSalvato(dentro) {
  if (!dentro) return;
  const testa = dentro.querySelector('.f-testa, .q-pop-testa, .testata') || dentro;
  let s = testa.querySelector(':scope > .salvato-spia');
  if (!s) { s = document.createElement('span'); s.className = 'salvato-spia'; s.setAttribute('role', 'status'); s.innerHTML = iconaLinea('ok') + 'Salvato'; testa.appendChild(s); }
  s.classList.remove('vista'); void s.offsetWidth; s.classList.add('vista');
  clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('vista'), 1500);
}
// Zone con data-autosalva (dettaglio lavoro, impostazioni, profilo): ogni campo cambiato o scelta toccata mostra "Salvato"
document.addEventListener('change', e => {
  const z = e.target.closest('[data-autosalva]');
  if (z && !e.target.closest('input[type=file]')) segnaSalvato(z);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-autosalva] .chip, [data-autosalva] .interruttore, [data-autosalva] .segmenti > button, [data-autosalva] .accenti button, [data-autosalva] .contatore button, [data-autosalva] .contatore-mini button:not(.num)');
  if (b) { const z = b.closest('[data-autosalva]'); setTimeout(() => segnaSalvato(z), 0); }
}, true);   // in cattura: il tasto viene letto prima che la schermata lo ridisegni
